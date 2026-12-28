import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Icon} from 'react-native-paper';
import {FoodPicture} from '../../api/types/diary';
import {useAppTheme} from '../../styles/CentralStyles';
import {FoodImage} from './FoodImage';

interface Props {
  recipeId?: number | null;
  picture?: FoodPicture | null;
  size?: number;
}

export const FoodThumbnail = ({recipeId, picture, size = 44}: Props) => {
  const {colors} = useAppTheme();
  return (
    <View style={[styles.frame, {width: size, height: size, backgroundColor: colors.surfaceVariant}]}>
      <FoodImage recipeId={recipeId} picture={picture} iconSize={size * 0.62}
        fallback={<Icon source="silverware-fork-knife" size={size * 0.5} color={colors.onSurfaceVariant} />} />
    </View>
  );
};

const styles = StyleSheet.create({
  frame: {borderRadius: 10, overflow: 'hidden', alignItems: 'center', justifyContent: 'center'},
});
