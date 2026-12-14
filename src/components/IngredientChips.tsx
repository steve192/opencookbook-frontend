import React, {useMemo, useState} from 'react';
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
  /** Which of the chosen ones were recognised in a photo. */
  photoIds?: number[];
  addLabel: string;
  onToggle: (ingredientId: number) => void;
  /** Further ways to add ingredients, beside picking them. */
  children?: React.ReactNode;
}

// Picked ingredients as removable chips, and one more chip to pick others.
export const IngredientChips = (props: Props) => {
  const [pickerOpen, setPickerOpen] = useState(false);

  const chosen = useMemo(
      () => props.ingredients.filter((ingredient) => props.chosenIds.includes(ingredient.id)),
      [props.ingredients, props.chosenIds],
  );
  const chips = chosen.map((ingredient) => (
    <RemovableChip key={ingredient.id} name={ingredient.name} onRemove={() => props.onToggle(ingredient.id)}
      icon={props.photoIds?.includes(ingredient.id) ? PhotoMark : undefined} />
  ));

  return (
    <View style={CentralStyles.chipRow}>
      {chips}
      <Chip icon="plus" onPress={() => setPickerOpen(true)}>{props.addLabel}</Chip>
      {props.children}
      {pickerOpen && <IngredientPicker
        ingredients={props.ingredients}
        chosenIds={props.chosenIds}
        chosenChips={<View style={CentralStyles.chipRow}>{chips}</View>}
        onToggle={props.onToggle}
        onClose={() => setPickerOpen(false)} />}
    </View>
  );
};
