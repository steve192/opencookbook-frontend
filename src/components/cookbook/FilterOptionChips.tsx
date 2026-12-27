import React from 'react';
import {View} from 'react-native';
import {Chip} from 'react-native-paper';
import {RecipeFilters} from '../../api/types/collections';
import {FilterOption} from '../../helper/recipeFilters';
import CentralStyles from '../../styles/CentralStyles';
import {FavouriteHeart} from '../FavouriteHeart';

export const iconOf = ({key, icon}: FilterOption) => key === 'favourite' ? FavouriteHeart : icon;

interface Props {
  options: FilterOption[];
  filters: RecipeFilters;
  onToggle: (option: FilterOption) => void;
  /** Whether an option would leave no recipe. */
  isPointless?: (option: FilterOption) => boolean;
}

// What can be filtered by, each to turn on and off.
export const FilterOptionChips = ({options, filters, onToggle, isPointless}: Props) => (
  <View style={CentralStyles.chipRow}>
    {options.map((option) => {
      const on = option.isOn(filters);
      return (
        <Chip key={option.key} compact mode={on ? 'flat' : 'outlined'} selected={on} showSelectedCheck
          icon={on ? undefined : iconOf(option)} disabled={!on && isPointless?.(option)} onPress={() => onToggle(option)}>
          {option.label}
        </Chip>
      );
    })}
  </View>
);
