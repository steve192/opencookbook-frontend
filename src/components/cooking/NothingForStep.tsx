import React from 'react';
import {useTranslation} from 'react-i18next';
import {Text} from 'react-native-paper';
import {useAppTheme} from '../../styles/CentralStyles';

export const NothingForStep = () => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  return <Text style={{color: colors.onSurfaceVariant}}>{t('screens.guidedCooking.noIngredientsForStep')}</Text>;
};
