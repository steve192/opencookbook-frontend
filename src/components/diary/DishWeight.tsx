import {TFunction} from 'i18next';
import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Text} from 'react-native-paper';
import {DishRef, useSaveDishMutation} from '../../api/endpoints/diary';
import {Dish, WeightSource} from '../../api/types/diary';
import {dishChange, needsWeight, potName} from '../../helper/diary/dishes';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useTracksCooking} from '../../helper/diary/useTracksCooking';
import {typedAmount} from '../../helper/typedNumber';
import {useSending} from '../../helper/useSending';
import {useAppTheme} from '../../styles/CentralStyles';
import {ChoiceChips} from '../ChoiceChips';
import {PotField} from '../cooking/PotField';
import {Popup, PopupButton} from '../Popup';
import {HintText, QuestionSection} from '../QuestionSection';
import {AmountField} from './AmountField';
import {DishPots} from './DishPots';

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
  const pots = dish.pots.map((pot, index) => ({pot, name: dish.pots.length > 1 ? potName(dish, index) : t('diary.dish.whole')}));
  const weighable = pots.filter(({pot}) => needsWeight(pot));
  return (weighable.length > 0 ? weighable : pots).map(({pot, name}) => {
    const weight = pot.grams === null || pot.source === null ?
      t('diary.dish.unknown') :
      t(SOURCE_TEXTS[pot.source], {weight: pot.source === 'WEIGHED' ? texts.grams(pot.grams) : texts.roughGrams(pot.grams)});
    return `${name}: ${weight}`;
  }).join('\n');
};

type Way = 'pot' | 'food' | 'left';

const WAYS: Way[] = ['pot', 'food', 'left'];

const WAY_TEXTS = {
  food: {label: 'diary.dish.justFood', hint: 'diary.dish.justFoodHint'},
  pot: {label: 'diary.dish.withPot', hint: 'diary.dish.potHint'},
  left: {label: 'diary.dish.whatIsLeft', hint: 'diary.dish.leftHint'},
} as const;

interface Typed {
  way: Way;
  food: string;
  full: string;
  empty: string;
  plates: string;
  left: string;
}

// Null where nothing was weighed, undefined where the numbers can't be right.
const weightOf = ({way, food, full, empty, plates, left}: Typed): number | null | undefined => {
  const onScale = {food, pot: full, left: plates + left}[way];
  if (onScale.trim() === '') {
    return null;
  }
  const typed = {food: [food], pot: [full, empty], left: [plates, left]}[way];
  // Somebody without leftovers leaves that field empty; a pot can't be left out like that.
  const [first, second] = typed.map((text) => typedAmount(way === 'left' && text === '' ? '0' : text) ?? Number.NaN);
  const grams = {food: first, pot: first - second, left: first + second}[way];
  return grams > 0 ? grams : undefined;
};

interface Props {
  dishRef: DishRef;
  dish: Dish;
  /** Grams on everybody's plates per pot, as far as they were typed. */
  plates?: number[];
  onSaved: () => void;
  /** Left out where it was not opened from another popup. */
  onBack?: () => void;
  onDismiss: () => void;
}

// Asks how heavy the finished dish is, for each pot that can't be told without a scale.
export const DishWeight = ({dishRef, dish, plates = [], onSaved, onBack, onDismiss}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const tracksCooking = useTracksCooking();
  const texts = useDiaryTexts();
  const [saveDish] = useSaveDishMutation();
  const {busy: saving, failure, send} = useSending();
  const [dividing, setDividing] = useState(false);
  const [typed, setTyped] = useState<Typed[]>(() => dish.pots.map((pot, index) => ({
    way: pot.source === 'WEIGHED' ? 'food' : 'pot',
    food: pot.source === 'WEIGHED' ? String(pot.grams) : '', full: '', empty: '', left: '',
    plates: plates[index] ? String(plates[index]) : '',
  })));

  // Of the others somebody types what they weigh empty.
  const isPotChosen = (index: number) => index === 0 && dish.dishId !== null && tracksCooking;
  const weighed = dish.pots.map((pot, index) => !needsWeight(pot) ? null :
    weightOf({...typed[index], ...(isPotChosen(index) && {empty: String(dish.emptyPot ?? '')})}));

  const save = () => send(() => saveDish({dish: dishRef,
    change: dishChange(dish, {weighed: weighed.map((grams) => grams ?? null)})}).unwrap(), onSaved);

  // Inside, so what was typed is still there on coming back.
  if (dividing) {
    return <DishPots dishRef={dishRef} dish={dish} onDismiss={onDismiss} onBack={() => setDividing(false)} />;
  }

  return (
    <Popup testID='dish-weight' title={t('diary.dish.title')} busy={saving} onBack={onBack} onDismiss={onDismiss}
      actions={
        <PopupButton testID='dish-weight-done' mode="contained" loading={saving} onPress={save}
          disabled={saving || weighed.includes(undefined)}>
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
                <ChoiceChips compact values={WAYS} isChosen={(each) => each === way} label={(each) => t(WAY_TEXTS[each].label)}
                  onToggle={(each) => change({way: each})} />
                {way === 'food' && <View style={styles.fields}>{field('food', t('diary.dish.foodWeight'))}</View>}
                {way === 'pot' &&
                  <View style={styles.fields}>
                    {field('full', t('diary.dish.potWithFood'))}
                    {isPotChosen(index) ? <PotField dishId={dish.dishId!} style={styles.pot} /> : field('empty', t('diary.dish.emptyPot'))}
                  </View>}
                {way === 'left' &&
                  <View style={styles.fields}>
                    {field('plates', t('diary.dish.onAllPlates'))}
                    {field('left', t('diary.dish.leftOver'))}
                  </View>}
                <HintText>
                  {grams && way !== 'food' ? t('diary.dish.foodIn', {weight: texts.grams(grams)}) : t(WAY_TEXTS[way].hint)}
                </HintText>
              </>}
          </QuestionSection>
        );
      })}
      {(dish.pots.length > 1 || dish.pots[0].ingredients.length > 1) &&
        <Button compact testID='several-pots' style={styles.pots} onPress={() => setDividing(true)}>
          {t(dish.pots.length > 1 ? 'diary.dish.changePots' : 'diary.dish.severalPots')}
        </Button>}
      {failure && <Text style={{color: colors.error}}>{failure}</Text>}
    </Popup>
  );
};

const styles = StyleSheet.create({
  fields: {flexDirection: 'row', flexWrap: 'wrap', gap: 12},
  pot: {flexBasis: '100%'},
  pots: {alignSelf: 'flex-start'},
});
