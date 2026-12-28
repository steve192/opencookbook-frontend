import {TFunction} from 'i18next';
import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Text} from 'react-native-paper';
import {useSaveDishMutation} from '../../api/endpoints/diary';
import {Dish, WeightSource} from '../../api/types/diary';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {dishChange, needsWeight, potName} from '../../helper/diary/dishes';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {typedAmount} from '../../helper/typedNumber';
import {useAppTheme} from '../../styles/CentralStyles';
import {ChoiceChips} from '../ChoiceChips';
import {Popup, PopupButton} from '../Popup';
import {HintText, QuestionSection} from '../QuestionSection';
import {AmountField} from './AmountField';

const SOURCE_TEXTS = {
  WEIGHED: 'diary.dish.weighed',
  PLAIN_FOOD: 'diary.dish.plainFood',
  LIKE_LAST_TIME: 'diary.dish.likeLastTime',
  ESTIMATED: 'diary.dish.estimated',
} as const satisfies Record<WeightSource, string>;

/**
 * @param {TFunction} t the translation function
 * @param {object} texts how the diary writes its amounts
 * @param {Dish} dish the dish
 * @return {string} how heavy it is and how that is known, a line for each pot that needs a weight
 */
export const dishWeightText = (t: TFunction, texts: ReturnType<typeof useDiaryTexts>, dish: Dish): string => {
  const pots = dish.pots.map((pot, index) => ({pot, name: potName(dish, index)}));
  const weighable = pots.filter(({pot}) => needsWeight(pot));
  return (weighable.length > 0 ? weighable : pots).map(({pot, name}) => {
    const weight = pot.grams === null || pot.source === null ?
      t('diary.dish.unknown') :
      t(SOURCE_TEXTS[pot.source], {weight: texts.grams(pot.grams)});
    return dish.pots.length > 1 ? `${name}: ${weight}` : weight;
  }).join('\n');
};

type Way = 'pot' | 'left' | 'none';

const WAYS: Way[] = ['pot', 'left', 'none'];

const WAY_TEXTS = {pot: 'diary.dish.weighPot', left: 'diary.dish.whatIsLeft', none: 'diary.dish.notWeighed'} as const;

interface Typed {
  way: Way;
  full: string;
  empty: string;
  plates: string;
  left: string;
}

// Undefined where the numbers can't be right.
const weightOf = ({way, full, empty, plates, left}: Typed): number | null | undefined => {
  if (way === 'none') {
    return null;
  }
  const numbers = way === 'pot' ? [typedAmount(full), -(typedAmount(empty || '0') ?? NaN)] : [typedAmount(plates || '0'), typedAmount(left || '0')];
  const grams = numbers.reduce<number>((sum, value) => sum + (value ?? NaN), 0);
  return grams > 0 ? grams : undefined;
};

interface Props {
  dish: Dish;
  /** Grams on everybody's plates per pot, as far as they were typed. */
  plates: number[];
  onBack: () => void;
  onDismiss: () => void;
  onPotsPress: () => void;
}

// Asks how heavy the finished dish is, for each pot that can't be told without a scale.
export const DishWeight = ({dish, plates, onBack, onDismiss, onPotsPress}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const [saveDish, {isLoading: saving}] = useSaveDishMutation();
  const [failure, setFailure] = useState<string>();
  const [typed, setTyped] = useState<Typed[]>(() => dish.pots.map((pot, index) => ({
    way: 'pot', full: pot.source === 'WEIGHED' ? String(pot.grams) : '', empty: '', left: '',
    plates: plates[index] ? String(plates[index]) : '',
  })));

  const weighed = dish.pots.map((pot, index) => needsWeight(pot) ? weightOf(typed[index]) : null);

  const save = () => {
    setFailure(undefined);
    saveDish({dish: {recipeId: dish.recipeId, cookedOn: dish.cookedOn},
      change: dishChange(dish, {weighed: weighed.map((grams) => grams ?? null)})}).unwrap()
        .then(onBack, (error) => setFailure(t(errorMessageKey(error))));
  };

  return (
    <Popup testID='dish-weight' title={t('diary.dish.title')} busy={saving} onBack={onBack} onDismiss={onDismiss}
      actions={
        <PopupButton testID='dish-weight-done' mode="contained" loading={saving} onPress={save}
          disabled={saving || weighed.some((grams) => grams === undefined)}>
          {t('common.done')}
        </PopupButton>}>
      <HintText>{t('diary.dish.hint')}</HintText>
      {dish.pots.map((pot, index) => {
        const {way, ...values} = typed[index];
        const change = (changed: Partial<Typed>) =>
          setTyped(typed.map((each, other) => other === index ? {...each, ...changed} : each));
        const field = (key: keyof typeof values, label: string) => (
          <AmountField key={key} wide={way === 'left'} testID={`dish-${key}-${index}`} label={label} unit="g" value={values[key]}
            onChange={(text) => change({[key]: text})} />
        );
        const grams = weighed[index];
        return (
          <QuestionSection key={index} title={potName(dish, index)}>
            {!needsWeight(pot) ?
              <HintText>{t('diary.dish.needsNoWeight')}</HintText> :
              <>
                <ChoiceChips compact values={WAYS} isChosen={(each) => each === way} label={(each) => t(WAY_TEXTS[each])}
                  onToggle={(each) => change({way: each})} />
                {way === 'pot' &&
                  <View style={styles.fields}>
                    {field('full', t('diary.dish.potWithFood'))}
                    {field('empty', t('diary.dish.emptyPot'))}
                  </View>}
                {way === 'left' &&
                  <View style={styles.fields}>
                    {field('plates', t('diary.dish.onAllPlates'))}
                    {field('left', t('diary.dish.leftOver'))}
                  </View>}
                <HintText>
                  {way === 'none' ? t('diary.dish.withoutWeight') :
                    grams ? t('diary.dish.foodIn', {weight: texts.grams(grams)}) :
                      t(way === 'pot' ? 'diary.dish.potHint' : 'diary.dish.leftHint')}
                </HintText>
              </>}
          </QuestionSection>
        );
      })}
      {(dish.pots.length > 1 || dish.pots[0].ingredients.length > 1) &&
        <Button compact testID='several-pots' style={styles.pots} onPress={onPotsPress}>
          {t(dish.pots.length > 1 ? 'diary.dish.changePots' : 'diary.dish.severalPots')}
        </Button>}
      {failure && <Text style={{color: colors.error}}>{failure}</Text>}
    </Popup>
  );
};

const styles = StyleSheet.create({
  fields: {flexDirection: 'row', flexWrap: 'wrap', gap: 12},
  pots: {alignSelf: 'flex-start'},
});
