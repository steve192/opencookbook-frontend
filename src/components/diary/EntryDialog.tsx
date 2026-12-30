import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {isSavable, NewDiaryEntry, withAmount, withValues} from '../../helper/diary/entries';
import {ChosenAmount, countedAmount} from '../../helper/diary/portionSizes';
import {useDiaryChanges} from '../../helper/diary/useDiary';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {formatAmount} from '../../helper/servings';
import {withPortal} from '../../helper/withPortal';
import {Popup, PopupButton} from '../Popup';
import {AmountChips} from './AmountChips';
import {AmountCounter} from './AmountCounter';
import {EnergyFields, energyFrom, TypedEnergy, typedEnergyOf} from './EnergyFields';
import {EnergyLine} from './EnergyLine';
import {MealChips} from './MealChips';
import {MealTargetBar} from './MealTargetBar';
import {ServingsChoice} from './ServingsChoice';

interface Props {
  /** Without an id, it is about to be added. */
  entry: NewDiaryEntry & {id?: string};
  onDismiss: () => void;
}

// Asks for the amount and meal of an entry; its values follow the amount, whatever became of the recipe or product.
export const EntryDialog = withPortal(function EntryDialog({entry, onDismiss}: Props) {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const {add, save, remove} = useDiaryChanges();
  const {id, ...values} = entry;
  const {amount, count, countedAs} = entry;
  // Whatever became of the product, a piece weighs what it did when it was eaten.
  const sizes = amount && count && countedAs ? [{kind: countedAs, amount: amount / count}] : [];
  const known: ChosenAmount = sizes.length > 0 ? {kind: countedAs!, typed: formatAmount(count!, texts.locale)} :
    {kind: null, typed: String(Math.round(amount ?? 0))};
  const [meal, setMeal] = useState(entry.meal);
  // Shown rounded, but kept as it is while only the meal is changed.
  const [typed, setTyped] = useState<ChosenAmount>();
  const [typedEnergy, setTypedEnergy] = useState<TypedEnergy>();
  const [servings, setServings] = useState(entry.amount ?? 1);

  const withTyped = (): NewDiaryEntry | undefined => {
    if (entry.unit === null) {
      const energy = typedEnergy ? energyFrom(typedEnergy) : entry.nutrients;
      return energy && withValues(values, energy);
    }
    if (entry.unit === 'SERVING') {
      return withAmount(values, {amount: servings});
    }
    const counted = typed && countedAmount(typed, sizes);
    return typed ? counted && withAmount(values, counted) : values;
  };
  const changed = withTyped();

  return (
    <Popup testID='diary-entry' title={entry.name} onDismiss={onDismiss}
      actions={<>
        {id !== undefined &&
          <PopupButton testID='diary-entry-remove' icon="delete-outline" onPress={() => {
            remove({...values, id});
            onDismiss();
          }}>
            {t('common.delete')}
          </PopupButton>}
        <PopupButton testID='diary-entry-save' mode="contained" disabled={!changed || !isSavable(changed)} onPress={() => {
          if (id === undefined) {
            add([{...changed!, meal}], 'told');
          } else {
            save({...changed!, meal, id});
          }
          onDismiss();
        }}>
          {id === undefined ? texts.addTo(meal) : t('common.save')}
        </PopupButton>
      </>}>
      {entry.unit === 'SERVING' && <ServingsChoice servings={servings} onChange={setServings} />}
      {entry.unit === null && <EnergyFields typed={typedEnergy ?? typedEnergyOf(entry.nutrients)} onChange={setTypedEnergy} />}
      {(entry.unit === 'GRAM' || entry.unit === 'MILLILITRE') &&
        <>
          <AmountCounter testID='diary-entry-amount' amount={typed ?? known} sizes={sizes} unit={entry.unit} onChange={setTyped} />
          <AmountChips amount={typed ?? known} sizes={sizes} unit={entry.unit} onChange={setTyped} />
        </>}
      {entry.unit !== null &&
        <EnergyLine nutrients={changed?.nutrients}>
          <MealTargetBar day={entry.day} meal={meal} energyKcal={changed?.nutrients.energyKcal ?? 0} changedId={entry.id} />
        </EnergyLine>}
      <MealChips meal={meal} onChange={setMeal} />
    </Popup>
  );
});
