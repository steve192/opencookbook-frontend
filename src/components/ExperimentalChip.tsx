import React from 'react';
import {useTranslation} from 'react-i18next';
import {Chip} from 'react-native-paper';

// Marks a feature that reads photographs, which gets things wrong in ways the rest of the app does not.
export const ExperimentalChip = () => {
  const {t} = useTranslation('translation');
  return <Chip compact icon="flask-outline">{t('common.experimental')}</Chip>;
};
