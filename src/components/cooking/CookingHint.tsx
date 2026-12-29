import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Icon, IconButton, Text} from 'react-native-paper';
import {cookingHintClosed} from '../../redux/features/diarySlice';
import {useAppDispatch, useAppSelector} from '../../redux/hooks';
import {useAppTheme} from '../../styles/CentralStyles';

// Says that ingredients can be changed and scanned, until somebody closes it.
export const CookingHint = ({hasRecipe}: {hasRecipe: boolean}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const dispatch = useAppDispatch();
  const dismissed = useAppSelector((state) => state.diary.cookingHintDismissed);
  return !dismissed && (
    <View testID='cooking-hint' style={[styles.box, {backgroundColor: colors.elevation.level3}]}>
      <Icon source="lightbulb-on-outline" size={24} color={colors.primaryText} />
      <View style={styles.texts}>
        {hasRecipe && <Text variant="titleSmall" style={styles.title}>{t('diary.cooking.hintTitle')}</Text>}
        <Text variant="bodySmall">{t('diary.cooking.hint')}</Text>
      </View>
      <IconButton testID='close-cooking-hint' icon="close" size={20} style={styles.close} accessibilityLabel={t('common.close')}
        onPress={() => dispatch(cookingHintClosed())} />
    </View>
  );
};

const styles = StyleSheet.create({
  box: {flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 12, paddingLeft: 12, paddingVertical: 10, marginBottom: 8},
  texts: {flex: 1, gap: 2},
  title: {fontWeight: 'bold'},
  close: {margin: 0, alignSelf: 'flex-start'},
});
