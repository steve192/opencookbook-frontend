import React from 'react';
import {useTranslation} from 'react-i18next';
import {Linking} from 'react-native';
import {Text} from 'react-native-paper';
import XDate from 'xdate';
import {useGetInstanceInfoQuery} from '../../api/endpoints/account';
import {ListGroup} from '../../components/ListGroup';
import {ListRow} from '../../components/ListRow';
import {PageFrame} from '../../components/PageFrame';
import {QueryFallback} from '../../components/QueryFallback';
import {ODBL_URL, OPEN_FOOD_FACTS_URL} from '../../helper/diary/openFoodFacts';
import {shownLanguage} from '../../i18n/languages';

// What its licence asks for: where the data is from, and the same data for everybody to take.
export const OpenFoodFactsScreen = () => {
  const {t, i18n} = useTranslation('translation');
  const locale = shownLanguage(i18n);
  const {data: instance, error, refetch} = useGetInstanceInfoQuery();
  if (!instance) {
    return <QueryFallback error={error} onRetry={refetch} />;
  }
  const {openFoodFacts} = instance;
  return (
    <PageFrame grouped>
      <Text variant="bodyMedium">{t('screens.openFoodFacts.intro')}</Text>
      {openFoodFacts &&
        <ListGroup title={t('screens.openFoodFacts.onThisServer')} footer={t('screens.openFoodFacts.mayUse')}>
          <ListRow icon="database-outline"
            title={t('screens.openFoodFacts.products', {products: openFoodFacts.products.toLocaleString(locale)})}
            description={t('screens.openFoodFacts.exported', {date: new XDate(openFoodFacts.exported).toDate().toLocaleDateString(locale)})} />
          <ListRow icon="download" tone="accent" title={t('screens.openFoodFacts.download')}
            description={t('screens.openFoodFacts.downloadHint')} onPress={() => Linking.openURL(openFoodFacts.downloadUrl)} />
        </ListGroup>}
      <ListGroup title={t('screens.openFoodFacts.more')} footer={t('screens.openFoodFacts.yoursStaysApart')}>
        <ListRow opensPage icon="web" title="Open Food Facts" description="openfoodfacts.org" onPress={() => Linking.openURL(OPEN_FOOD_FACTS_URL)} />
        <ListRow opensPage icon="scale-balance" title="Open Database License (ODbL)" description={t('screens.openFoodFacts.licenceHint')}
          onPress={() => Linking.openURL(ODBL_URL)} />
      </ListGroup>
    </PageFrame>
  );
};
