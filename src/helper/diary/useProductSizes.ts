import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useEffect, useState} from 'react';
import {useSetProductSizesMutation} from '../../api/endpoints/diary';
import {FoodOrProduct} from '../../api/types/diary';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {selectServerAtMost} from '../../redux/features/serverApiLevelSlice';
import {useAppSelector} from '../../redux/hooks';
import {newClientId} from '../clientId';

type Navigation = Pick<NativeStackNavigationProp<MainNavigationProps>, 'goBack' | 'replace'>;

const useServerWithoutSizes = () => useAppSelector(selectServerAtMost(10));

/**
 * The way to the sizes of a product. Those of Open Food Facts are not ours to change.
 *
 * @param {Function} onChanged gets the product with its new sizes, which may be another one: your own version
 * @return {Function | undefined} opens the page for a product; undefined where its sizes can't be changed
 */
export const useProductSizes = (onChanged?: (product: FoodOrProduct) => void) => {
  const navigation = useNavigation<NativeStackNavigationProp<MainNavigationProps>>();
  const serverWithoutSizes = useServerWithoutSizes();
  const [askedBy] = useState(newClientId);
  const [, {data, reset}] = useSetProductSizesMutation({fixedCacheKey: askedBy});
  useEffect(() => {
    if (data) {
      onChanged?.(data);
      reset();
    }
  }, [data]);
  return (productId: number | null | undefined): (() => void) | undefined => serverWithoutSizes || productId == null ? undefined :
    () => navigation.navigate('DiaryPortionSizeScreen', {productId, askedBy});
};

/**
 * @param {Navigation} navigation of the page a new product was entered on
 * @return {Function} goes on once it is saved: asks for its sizes, and then goes back to where it was entered from
 */
export const useNewProductSaved = (navigation: Navigation) => {
  const serverWithoutSizes = useServerWithoutSizes();
  return ({diaryFoodId}: FoodOrProduct) => {
    if (serverWithoutSizes || diaryFoodId === null) {
      navigation.goBack();
    } else {
      navigation.replace('DiaryPortionSizeScreen', {productId: diaryFoodId, isNew: true});
    }
  };
};
