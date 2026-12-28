import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Text, TextInput} from 'react-native-paper';
import {DiaryMeal} from '../../api/types/diary';
import {caloriesEntry, isSavable} from '../../helper/diary/entries';
import {NewDiaryEntry, useDiaryChanges} from '../../helper/diary/useDiary';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {withPortal} from '../../helper/withPortal';
import {useAppTheme} from '../../styles/CentralStyles';
import {Popup, PopupButton} from '../Popup';
import {HintText} from '../QuestionSection';
import {EnergyFields, energyFrom, typedEnergyOf} from './EnergyFields';
import {MealChips} from './MealChips';

/** What a meal is in the diary for: the planned one, or the recipe nobody can tell the calories of. */
export interface CaloriesFor {
  name: string;
  recipeId?: number | null;
  plannedMealId?: string | null;
}

interface Props {
  of?: CaloriesFor;
  /** Said first, where somebody expected not to have to type calories. */
  why?: string;
  day: string;
  meal: DiaryMeal;
  onClose: () => void;
}

/** The server's limit. */
const NAME_MAX_LENGTH = 255;

export const JustCaloriesDialog = withPortal(function JustCaloriesDialog(props: Props) {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const {add} = useDiaryChanges();
  const [name, setName] = useState(props.of?.name ?? '');
  const [typed, setTyped] = useState(typedEnergyOf(undefined));
  const [meal, setMeal] = useState(props.meal);
  const values = energyFrom(typed);
  const entry = values ? {...caloriesEntry(name.trim() || t('diary.calories.just'), values, props.day, meal),
    recipeId: props.of?.recipeId ?? null, plannedMealId: props.of?.plannedMealId ?? null} : undefined;

  const addIt = (added: NewDiaryEntry) => {
    add(added);
    props.onClose();
  };

  return (
    <Popup testID='just-calories' title={t('diary.calories.just')} onDismiss={props.onClose}
      actions={
        <PopupButton testID='just-calories-add' mode="contained" disabled={!entry || !isSavable(entry)} onPress={() => entry && addIt(entry)}>
          {texts.addTo(meal)}
        </PopupButton>}>
      {props.why && <Text variant="bodyMedium" style={{color: colors.onSurfaceVariant}}>{props.why}</Text>}
      <EnergyFields autoFocus typed={typed} onChange={setTyped} />
      <HintText>{t('diary.calories.optional')}</HintText>
      <TextInput testID='just-calories-name' mode="outlined" label={t('diary.calories.name')} value={name}
        maxLength={NAME_MAX_LENGTH} onChangeText={setName} />
      <MealChips meal={meal} onChange={setMeal} />
    </Popup>
  );
});
