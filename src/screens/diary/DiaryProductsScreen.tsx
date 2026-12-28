import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {useTranslation} from 'react-i18next';
import {useGetMyDiaryFoodsQuery} from '../../api/endpoints/diary';
import {FoodRow} from '../../components/diary/FoodRow';
import {ListGroup} from '../../components/ListGroup';
import {ListRow} from '../../components/ListRow';
import {PageFrame} from '../../components/PageFrame';
import {QueryFallback} from '../../components/QueryFallback';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';

type Props = NativeStackScreenProps<MainNavigationProps, 'DiaryProductsScreen'>;

export const DiaryProductsScreen = ({navigation}: Props) => {
  const {t} = useTranslation('translation');
  const {data: foods, error, refetch} = useGetMyDiaryFoodsQuery();
  if (!foods) {
    return <QueryFallback error={error} onRetry={refetch} />;
  }
  return (
    <PageFrame grouped>
      <ListGroup footer={t('diary.products.hint')}>
        {foods.map((food) => (
          <FoodRow key={food.diaryFoodId} food={food} onPress={() => navigation.navigate('DiaryLabelScreen',
              food.barcode === null ? {foodId: food.diaryFoodId!} : {barcode: food.barcode})} />
        ))}
        <ListRow icon="plus" tone="accent" title={t('diary.products.add')} onPress={() => navigation.navigate('DiaryLabelScreen')} />
      </ListGroup>
    </PageFrame>
  );
};
