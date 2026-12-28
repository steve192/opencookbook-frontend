import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet} from 'react-native';
import {Button, Text} from 'react-native-paper';
import {useSaveDishMutation} from '../../api/endpoints/diary';
import {Dish} from '../../api/types/diary';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {toggledIn} from '../../helper/choices';
import {dishChange, divisionKey, MOST_POTS, ownPotsOf} from '../../helper/diary/dishes';
import {useAppTheme} from '../../styles/CentralStyles';
import {ChoiceChips} from '../ChoiceChips';
import {Popup, PopupButton} from '../Popup';
import {HintText} from '../QuestionSection';

interface Props {
  dish: Dish;
  onBack: () => void;
  onDismiss: () => void;
}

// Asks what had a pot of its own. The dish remembers it for the next time it is cooked.
export const DishPots = ({dish, onBack, onDismiss}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const [saveDish, {isLoading: saving}] = useSaveDishMutation();
  const [failure, setFailure] = useState<string>();
  const [ownPots, setOwnPots] = useState<number[][]>(() =>
    dish.pots.length > 1 ? ownPotsOf(dish) : [[]]);
  const ingredients = dish.pots.flatMap((pot) => pot.ingredients);
  const inOwnPot = new Set(ownPots.flat());
  // Something has to be left for the first pot.
  const nothingLeft = ingredients.every(({id}) => inOwnPot.has(id));

  const save = (chosen: number[][]) => {
    const pots = chosen.filter((pot) => pot.length > 0);
    if (divisionKey(pots) === divisionKey(ownPotsOf(dish))) {
      onBack();
      return;
    }
    setFailure(undefined);
    saveDish({dish: {recipeId: dish.recipeId, cookedOn: dish.cookedOn},
      change: dishChange(dish, {ownPots: pots, weighed: []})}).unwrap()
        .then(onBack, (error) => setFailure(t(errorMessageKey(error))));
  };

  return (
    <Popup testID='dish-pots' title={t('diary.dish.whatHadItsOwn')} busy={saving} onBack={onBack} onDismiss={onDismiss}
      actions={<>
        <PopupButton disabled={saving} onPress={() => save([])}>{t('diary.dish.onePot')}</PopupButton>
        <PopupButton testID='dish-pots-done' mode="contained" loading={saving} disabled={saving || nothingLeft}
          onPress={() => save(ownPots)}>
          {t('common.done')}
        </PopupButton>
      </>}>
      <HintText>{t('diary.dish.potsHint')}</HintText>
      {ownPots.map((pot, index) => (
        <ChoiceChips key={index} compact title={ownPots.length > 1 ? t('diary.dish.potNumber', {number: index + 2}) : undefined}
          values={ingredients.map(({id}) => id).filter((id) => pot.includes(id) || !inOwnPot.has(id))}
          isChosen={(id) => pot.includes(id)}
          label={(id) => ingredients.find((ingredient) => ingredient.id === id)!.name}
          onToggle={(id) => setOwnPots(ownPots.map((each, other) => other === index ? toggledIn(each, id) : each))} />
      ))}
      {ownPots.length < MOST_POTS - 1 && ownPots.every((pot) => pot.length > 0) && !nothingLeft &&
        <Button compact icon="plus" style={styles.another} onPress={() => setOwnPots([...ownPots, []])}>
          {t('diary.dish.anotherPot')}
        </Button>}
      {failure && <Text style={{color: colors.error}}>{failure}</Text>}
    </Popup>
  );
};

const styles = StyleSheet.create({
  another: {alignSelf: 'flex-start'},
});
