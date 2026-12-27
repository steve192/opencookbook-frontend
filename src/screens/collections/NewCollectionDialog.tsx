import React from 'react';
import {useTranslation} from 'react-i18next';
import {OptionCard} from '../../components/OptionCard';
import {withPortal} from '../../helper/withPortal';
import {Popup} from '../../components/Popup';

interface Props {
  onChoose: (automatic: boolean) => void;
  onDismiss: () => void;
}

// What kind a new collection is, which it stays.
export const NewCollectionDialog = withPortal(function NewCollectionDialog({onChoose, onDismiss}: Props) {
  const {t} = useTranslation('translation');
  return (
    <Popup title={t('screens.collections.newTitle')} onDismiss={onDismiss}>
      <OptionCard icon="hand-pointing-right" title={t('screens.collections.byHand')}
        description={t('screens.collections.byHandDescription')} onPress={() => onChoose(false)} />
      <OptionCard icon="auto-fix" title={t('screens.collections.automatic')}
        description={t('screens.collections.automaticDescription')} onPress={() => onChoose(true)} />
    </Popup>
  );
});
