import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {useTranslation} from 'react-i18next';
import {LEGAL_DOCUMENTS} from '../../api/types/legal';
import {useOpenLegalDocument} from '../../components/LegalLinks';
import {ListGroup} from '../../components/ListGroup';
import {ListRow} from '../../components/ListRow';
import {PageFrame} from '../../components/PageFrame';
import {useFoodDiary} from '../../helper/diary/useFoodDiary';
import {useAppVersionLabel} from '../../helper/useAppVersionLabel';
import {useInstanceFeatures} from '../../helper/useInstanceFeatures';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {useAppSelector} from '../../redux/hooks';

type Props = NativeStackScreenProps<MainNavigationProps, 'AboutScreen'>;

export const AboutScreen = ({navigation}: Props) => {
  const {t} = useTranslation('translation');
  const backendUrl = useAppSelector((state) => state.settings.backendUrl);
  const openLegalDocument = useOpenLegalDocument();
  const {openFoodFacts} = useInstanceFeatures();
  const {on: keepsDiary} = useFoodDiary();
  const versionLabel = useAppVersionLabel();

  return (
    <PageFrame grouped>
      <ListGroup>
        <ListRow icon="tag-outline" title={versionLabel} />
        <ListRow icon="server" title={t('screens.settings.server')} description={backendUrl} />
      </ListGroup>
      <ListGroup title={t('screens.settings.legal')}>
        {LEGAL_DOCUMENTS.map((document) => (
          <ListRow key={document} opensPage icon="file-document-outline" title={t(`screens.legal.${document}`)}
            onPress={() => openLegalDocument(document)} />
        ))}
        <ListRow opensPage icon="scale-balance" title={t('screens.licenses.title')}
          description={t('screens.licenses.subtitle')}
          onPress={() => navigation.navigate('OpenSourceLicensesScreen')} />
        {openFoodFacts && keepsDiary &&
          <ListRow opensPage icon="barcode" title="Open Food Facts" description={t('screens.openFoodFacts.subtitle')}
            onPress={() => navigation.navigate('OpenFoodFactsScreen')} />}
      </ListGroup>
    </PageFrame>
  );
};
