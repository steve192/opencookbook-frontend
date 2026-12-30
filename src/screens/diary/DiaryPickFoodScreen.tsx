import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Button, Searchbar} from 'react-native-paper';
import {useSaveDiaryProductMutation} from '../../api/endpoints/diary';
import {FoodOrProduct} from '../../api/types/diary';
import {FoodRow} from '../../components/diary/FoodRow';
import {ListGroup} from '../../components/ListGroup';
import {PageFrame} from '../../components/PageFrame';
import {HintText} from '../../components/QuestionSection';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {formatBarcode} from '../../helper/diary/barcode';
import {useFoodSearch} from '../../helper/diary/useFoodSearch';
import {useNewProductSaved} from '../../helper/diary/useProductSizes';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {useDelayed} from '../../helper/useDelayed';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';

type Props = NativeStackScreenProps<MainNavigationProps, 'DiaryPickFoodScreen'>;

// Says that a barcode is a plain food, whose values it then has.
export const DiaryPickFoodScreen = ({navigation, route}: Props) => {
  const {t} = useTranslation('translation');
  const {barcode} = route.params;
  const [typed, setTyped] = useState('');
  const text = useDelayed(typed);
  const {currentData, error} = useFoodSearch(text);
  const onSaved = useNewProductSaved(navigation);
  const [save, {isLoading: saving}] = useSaveDiaryProductMutation();

  const pick = ({name, unit, catalogueFoodId}: FoodOrProduct) => {
    save({barcode, draft: {brand: null, name, unit, packageSize: null, catalogueFoodId: catalogueFoodId!}}).unwrap()
        .then(onSaved)
        .catch((error_) => SnackbarUtil.show({message: t(errorMessageKey(error_))}));
  };

  return (
    <PageFrame grouped>
      <Searchbar testID='pick-food-search' autoFocus value={typed} onChangeText={setTyped} loading={saving}
        placeholder={t('diary.pick.search')} />
      <HintText>{t('diary.pick.hint', {barcode: formatBarcode(barcode)})}</HintText>
      {currentData && currentData.plainFoods.length > 0 &&
        <ListGroup>
          {currentData.plainFoods.map((food) =>
            <FoodRow key={food.catalogueFoodId} food={food} onPress={() => !saving && pick(food)} />)}
        </ListGroup>}
      {currentData?.plainFoods.length === 0 && <HintText>{t('diary.add.nothing')}</HintText>}
      {error && <HintText>{t(errorMessageKey(error))}</HintText>}
      <Button onPress={() => navigation.replace('DiaryLabelScreen', {barcode})}>{t('diary.pick.notInList')}</Button>
    </PageFrame>
  );
};
