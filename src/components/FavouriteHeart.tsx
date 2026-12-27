import React from 'react';
import {Icon} from 'react-native-paper';

/** Reads on photos, light and dark alike. */
export const FAVOURITE_RED = '#e5484d';

export const FavouriteHeart = ({size}: {size: number}) => <Icon source="heart" size={size} color={FAVOURITE_RED} />;
