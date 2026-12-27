import React, {useMemo, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {View} from 'react-native';
import {Chip, Icon} from 'react-native-paper';
import {OwnIngredient} from '../helper/ownIngredients';
import CentralStyles, {useAppTheme} from '../styles/CentralStyles';
import {IngredientPicker} from './IngredientPicker';
import {RemovableChip} from './RemovableChip';

// In the colour of the name: it says where the ingredient came from and offers nothing to tap.
const PhotoMark = ({size}: {size: number}) => {
  const theme = useAppTheme();
  return <Icon source="camera-outline" size={size} color={theme.colors.onSecondaryContainer} />;
};

interface Props {
  ingredients: OwnIngredient[];
  chosenIds: number[];
  /** How many may be chosen; without it, any number. */
  max?: number;
  /** Which of the chosen ones were recognised in a photo. */
  photoIds?: number[];
  addLabel: string;
  onToggle: (ingredientId: number) => void;
  /** Offers any typed word too, not only the ingredients. */
  onAddWord?: (word: string) => void;
  /** Further ways to add ingredients, beside picking them. */
  children?: React.ReactNode;
}

// Picked ingredients as removable chips, and one more chip to pick others.
export const IngredientChips = (props: Props) => {
  const {t} = useTranslation('translation');
  const [pickerOpen, setPickerOpen] = useState(false);

  const chosen = useMemo(
      () => props.ingredients.filter((ingredient) => props.chosenIds.includes(ingredient.id)),
      [props.ingredients, props.chosenIds],
  );
  const chips = chosen.map((ingredient) => {
    const fromPhoto = props.photoIds?.includes(ingredient.id);
    return (
      <RemovableChip key={ingredient.id} name={ingredient.name} onRemove={() => props.onToggle(ingredient.id)}
        icon={fromPhoto ? PhotoMark : undefined}
        accessibilityLabel={fromPhoto ? t('ingredientPicker.fromPhoto', {name: ingredient.name}) : undefined} />
    );
  });

  return (
    <View style={CentralStyles.chipRow}>
      {chips}
      <Chip icon="plus" onPress={() => setPickerOpen(true)}>{props.addLabel}</Chip>
      {props.children}
      {pickerOpen && <IngredientPicker
        ingredients={props.ingredients}
        chosenIds={props.chosenIds}
        max={props.max}
        chosenChips={<View style={CentralStyles.chipRow}>{chips}</View>}
        onToggle={props.onToggle}
        onAddWord={props.onAddWord}
        onClose={() => setPickerOpen(false)} />}
    </View>
  );
};
