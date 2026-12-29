import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {View} from 'react-native';
import {DiaryEntry} from '../../api/types/diary';
import {isSavable, withAmount, withValues} from '../../helper/diary/entries';
import {useDiaryChanges} from '../../helper/diary/useDiary';
import {unitSymbol} from '../../helper/diary/useDiaryTexts';
import {typedAmount} from '../../helper/typedNumber';
import {withPortal} from '../../helper/withPortal';
import {Popup, PopupButton} from '../Popup';
import {AmountField} from './AmountField';
import {EnergyFields, energyFrom, TypedEnergy, typedEnergyOf} from './EnergyFields';
import {EnergyLine} from './EnergyLine';
import {MealChips} from './MealChips';
import {MealTargetBar} from './MealTargetBar';
import {ServingsChoice} from './ServingsChoice';

interface Props {
  entry: DiaryEntry;
  onDismiss: () => void;
}

// Changes an entry's amount or meal; its values follow the amount, whatever became of the recipe or product.
export const EntryDialog = withPortal(function EntryDialog({entry, onDismiss}: Props) {
  const {t} = useTranslation('translation');
  const {save, remove} = useDiaryChanges();
  const [meal, setMeal] = useState(entry.meal);
  const known = entry.amount ?? 0;
  // Shown rounded, but kept as it is while only the meal is changed.
  const [typed, setTyped] = useState<string>();
  const [typedEnergy, setTypedEnergy] = useState<TypedEnergy>();
  const [servings, setServings] = useState(entry.amount ?? 1);

  const withTyped = (): DiaryEntry | undefined => {
    if (entry.unit === null) {
      const energy = typedEnergy ? energyFrom(typedEnergy) : entry.nutrients;
      return energy && withValues(entry, energy);
    }
    const typedOrKnown = typed === undefined ? known : typedAmount(typed);
    const amount = entry.unit === 'SERVING' ? servings : typedOrKnown;
    return amount ? withAmount(entry, amount) : undefined;
  };
  const changed = withTyped();

  return (
    <Popup testID='diary-entry' title={entry.name} onDismiss={onDismiss}
      actions={<>
        <PopupButton testID='diary-entry-remove' icon="delete-outline" onPress={() => {
          remove(entry);
          onDismiss();
        }}>
          {t('common.delete')}
        </PopupButton>
        <PopupButton testID='diary-entry-save' mode="contained" disabled={!changed || !isSavable(changed)} onPress={() => {
          save({...changed!, meal});
          onDismiss();
        }}>
          {t('common.save')}
        </PopupButton>
      </>}>
      {entry.unit === 'SERVING' && <ServingsChoice servings={servings} onChange={setServings} />}
      {entry.unit === null && <EnergyFields typed={typedEnergy ?? typedEnergyOf(entry.nutrients)} onChange={setTypedEnergy} />}
      {(entry.unit === 'GRAM' || entry.unit === 'MILLILITRE') &&
        <View style={{flexDirection: 'row'}}>
          <AmountField label={t('diary.portion.howMuch')} unit={unitSymbol(entry.unit)} value={typed ?? String(Math.round(known))}
            onChange={setTyped} />
        </View>}
      {entry.unit !== null &&
        <EnergyLine nutrients={changed?.nutrients}>
          <MealTargetBar day={entry.day} meal={meal} energyKcal={changed?.nutrients.energyKcal ?? 0} changedId={entry.id} />
        </EnergyLine>}
      <MealChips meal={meal} onChange={setMeal} />
    </Popup>
  );
});
