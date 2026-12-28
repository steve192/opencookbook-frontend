import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {useTranslation} from 'react-i18next';
import {DiaryQuestion} from '../../components/diary/DiaryQuestion';
import {EnergyWizard} from '../../components/diary/EnergyWizard';
import {useFoodDiary} from '../../helper/diary/useFoodDiary';
import {useSaveTarget} from '../../helper/diary/useSaveTarget';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';

type Props = NativeStackScreenProps<MainNavigationProps, 'DiarySetupScreen'>;

// Turning the diary on from the settings, or working out the target again.
export const DiarySetupScreen = ({navigation}: Props) => {
  const {t} = useTranslation('translation');
  const {on} = useFoodDiary();
  const {save, saving} = useSaveTarget(() => navigation.goBack());
  return on ?
    <EnergyWizard onDone={save} saving={saving} doneLabel={t('common.save')} /> :
    <DiaryQuestion onAnswered={(wanted) => !wanted && navigation.goBack()} />;
};
