import React from 'react';
import {useTranslation} from 'react-i18next';
import {PopupButton} from '../Popup';

/** What a popup asking for a portion can do for somebody who has just cooked. */
export interface AfterCooking {
  /** Cooking is over, but the meal comes later. */
  onNotEatingYet?: () => void;
  /** Before it closes. */
  onAdded?: () => void;
}

export const NotEatingYetButton = ({onPress, disabled}: {onPress: AfterCooking['onNotEatingYet'], disabled?: boolean}) => {
  const {t} = useTranslation('translation');
  return onPress && <PopupButton testID='not-eating-yet' disabled={disabled} onPress={onPress}>{t('diary.portion.notEatingYet')}</PopupButton>;
};
