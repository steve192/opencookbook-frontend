import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {useTranslation} from 'react-i18next';
import AppPersistence from '../../AppPersistence';
import {ListGroup} from '../../components/ListGroup';
import {ListRow, SwitchListRow} from '../../components/ListRow';
import {useDeleteScanTrainingDataMutation} from '../../api/endpoints/scan';
import {useIsOnline} from '../../offline/useIsOnline';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {PromptUtil} from '../../helper/Prompt';
import {useInstanceFeatures} from '../../helper/useInstanceFeatures';
import {usePersistedFlag} from '../../helper/usePersistedFlag';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {PageFrame} from '../../components/PageFrame';

type Props = NativeStackScreenProps<MainNavigationProps, 'ImportSettingsScreen'>;

export const ImportSettingsScreen = (_props: Props) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const {ocrImportEnabled} = useInstanceFeatures();
  // Turned off from the question itself after an import; turned back on here
  const [askPlanningDetails, setAskPlanningDetails] = usePersistedFlag(
      AppPersistence.getAskForPlanningDetails, AppPersistence.setAskForPlanningDetails, true);
  const [deleteScanTrainingData] = useDeleteScanTrainingDataMutation();
  // Recorded per submission, so switching this off stops future scans being kept but says
  // nothing about the ones already donated, which is what the deletion below is for.
  const [scanTrainingConsent, setScanTrainingConsent] = usePersistedFlag(
      AppPersistence.getScanTrainingConsent, AppPersistence.setScanTrainingConsent, false);

  const onDeleteScanDataPress = () => {
    PromptUtil.show({
      title: t('screens.settings.deleteScanData'),
      message: t('screens.settings.deleteScanDataQuestion'),
      destructive: true,
      confirm: t('common.delete'),
      onConfirm: () => {
        deleteScanTrainingData().unwrap()
            .then(() => SnackbarUtil.show({message: t('screens.settings.deleteScanDataDone')}))
            .catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
      },
      cancel: t('common.cancel'),
    });
  };

  return (
    <PageFrame grouped>
      <ListGroup title={t('screens.settings.afterImport')}>
        <SwitchListRow icon="calendar-question" title={t('screens.settings.askPlanningDetails')}
          description={t('screens.settings.askPlanningDetailsExplanation')}
          value={askPlanningDetails}
          onChange={setAskPlanningDetails} />
      </ListGroup>
      {ocrImportEnabled &&
        <ListGroup title={t('screens.settings.scanning')}
          footer={t('screens.settings.scanTrainingConsentExplanation')}>
          <SwitchListRow icon="line-scan" title={t('screens.settings.scanTrainingConsent')}
            value={scanTrainingConsent}
            onChange={setScanTrainingConsent} />
          <ListRow tone="destructive" icon="delete-outline" title={t('screens.settings.deleteScanData')}
            disabled={!online} onPress={onDeleteScanDataPress} />
        </ListGroup>}
    </PageFrame>
  );
};
