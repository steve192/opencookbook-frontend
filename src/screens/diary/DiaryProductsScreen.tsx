import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {useTranslation} from 'react-i18next';
import {useGetMyDiaryProductsQuery} from '../../api/endpoints/diary';
import {FoodRow} from '../../components/diary/FoodRow';
import {ListGroup} from '../../components/ListGroup';
import {ListRow} from '../../components/ListRow';
import {PageFrame} from '../../components/PageFrame';
import {QueryFallback} from '../../components/QueryFallback';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';

type Props = NativeStackScreenProps<MainNavigationProps, 'DiaryProductsScreen'>;

export const DiaryProductsScreen = ({navigation}: Props) => {
  const {t} = useTranslation('translation');
  const {data: products, error, refetch} = useGetMyDiaryProductsQuery();
  if (!products) {
    return <QueryFallback error={error} onRetry={refetch} />;
  }
  return (
    <PageFrame grouped>
      <ListGroup footer={t('diary.products.hint')}>
        {products.map((product) => (
          <FoodRow key={product.diaryFoodId} food={product} onPress={() => navigation.navigate('DiaryLabelScreen',
              product.barcode === null ? {productId: product.diaryFoodId!} : {barcode: product.barcode})} />
        ))}
        <ListRow icon="plus" tone="accent" title={t('diary.products.add')} onPress={() => navigation.navigate('DiaryLabelScreen')} />
      </ListGroup>
    </PageFrame>
  );
};
