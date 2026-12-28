import React from 'react';
import {Image, StyleSheet, View} from 'react-native';
import {DiaryEntry} from '../../api/types/diary';
import {useAppTheme} from '../../styles/CentralStyles';
import {DIARY_PICTURES} from './diaryPictures';
import {FoodImage} from './FoodImage';

const ICON_SHARE = 0.56;

interface Props {
  entry: DiaryEntry;
  size: number;
}

// Something in the diary, large and round.
export const EntryPicture = ({entry: {recipeId, picture}, size}: Props) => {
  const {colors} = useAppTheme();
  const iconSize = size * ICON_SHARE;
  return (
    <View style={[styles.disc, {width: size, height: size, borderRadius: size / 2, borderColor: colors.primary,
      backgroundColor: colors.primaryContainer}]}>
      <FoodImage recipeId={recipeId} picture={picture} iconSize={iconSize}
        fallback={<Image source={DIARY_PICTURES.fork_and_knife_with_plate} style={{width: iconSize, height: iconSize}} />} />
    </View>
  );
};

const styles = StyleSheet.create({
  disc: {overflow: 'hidden', borderWidth: 4, alignItems: 'center', justifyContent: 'center'},
});
