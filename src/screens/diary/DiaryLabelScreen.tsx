import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, SegmentedButtons, Surface, Text, TextInput} from 'react-native-paper';
import {
  useAddDiaryProductMutation, useDeleteDiaryProductMutation, useGetMyDiaryProductsQuery, useSaveDiaryProductMutation,
  useUpdateDiaryProductMutation,
} from '../../api/endpoints/diary';
import {skipToken} from '@reduxjs/toolkit/query';
import {FoodOrProduct, ProductDraft} from '../../api/types/diary';
import {AmountField} from '../../components/diary/AmountField';
import {BrandField} from '../../components/diary/BrandField';
import {LoadingScreen} from '../../components/LoadingScreen';
import {Notice} from '../../components/Notice';
import {PageFrame} from '../../components/PageFrame';
import {HintText} from '../../components/QuestionSection';
import {ScreenFooter} from '../../components/ScreenFooter';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {addsUp, isComplete, LabelKey, labelProblem, LabelValues, toNutrients} from '../../helper/diary/label';
import {useDiaryProduct} from '../../helper/diary/useDiaryProduct';
import {unitSymbol} from '../../helper/diary/useDiaryTexts';
import {useServerWithFirstDiary} from '../../helper/diary/useServerWithFirstDiary';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {PRODUCT_NAME_MAX_LENGTH} from '../../helper/nameLimits';
import {NUTRIENT_ROWS} from '../../helper/nutrition';
import {PromptUtil} from '../../helper/Prompt';
import {typedAmount} from '../../helper/typedNumber';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {useIsOnline} from '../../offline/useIsOnline';
import CentralStyles, {useAppTheme} from '../../styles/CentralStyles';

type Props = NativeStackScreenProps<MainNavigationProps, 'DiaryLabelScreen'>;

const PROBLEM_TEXTS = {
  tooMuchEnergy: 'diary.label.tooMuchEnergy',
  saturatedAboveFat: 'diary.label.saturatedAboveFat',
  sugarAboveCarbohydrates: 'diary.label.sugarAboveCarbohydrates',
  tooMuchAltogether: 'diary.label.tooMuchAltogether',
} as const;

// A product with the values on its package: a new one, or one to correct.
export const DiaryLabelScreen = (props: Props) => {
  const {barcode, productId} = props.route.params ?? {};
  const {product, isLoading: loadingProduct} = useDiaryProduct(barcode);
  const mine = useGetMyDiaryProductsQuery(productId === undefined ? skipToken : undefined);
  const known = barcode === undefined ? mine.data?.find(({diaryFoodId}) => diaryFoodId === productId) : product;
  if (loadingProduct || mine.isLoading) {
    return <LoadingScreen />;
  }
  return <LabelForm {...props} known={known} />;
};

const typedOf = ({nutrients}: FoodOrProduct): Partial<Record<LabelKey, string>> =>
  Object.fromEntries(NUTRIENT_ROWS.map(({key}) => [key, String(nutrients[key] ?? '')]));

const LabelForm = ({navigation, route, known}: Props & {known: FoodOrProduct | undefined}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const online = useIsOnline();
  const {barcode} = route.params ?? {};
  const serverWithoutBrands = useServerWithFirstDiary();
  const [brand, setBrand] = useState(known?.brand ?? '');
  const [name, setName] = useState(known?.name ?? '');
  const [packageSize, setPackageSize] = useState(known?.packageSize ? String(known.packageSize) : '');
  const [unit, setUnit] = useState<ProductDraft['unit']>(known?.unit ?? 'GRAM');
  const [linkedTo, setLinkedTo] = useState(known?.catalogueFoodId ?? undefined);
  const [typed, setTyped] = useState<Partial<Record<LabelKey, string>>>(known ? typedOf(known) : {});
  const [saveProduct, savingProduct] = useSaveDiaryProductMutation();
  const [addProduct, adding] = useAddDiaryProductMutation();
  const [updateProduct, updating] = useUpdateDiaryProductMutation();
  const [deleteProduct, deleting] = useDeleteDiaryProductMutation();
  const busy = savingProduct.isLoading || adding.isLoading || updating.isLoading || deleting.isLoading;
  const own = known?.origin === 'MINE' ? known.diaryFoodId : null;

  const values: LabelValues = Object.fromEntries(Object.entries(typed).flatMap(([key, text]) => {
    const value = typedAmount(text);
    return value === undefined ? [] : [[key, value]];
  }));
  const complete = isComplete(values);
  const problem = labelProblem(values, unit);
  const ready = (serverWithoutBrands || brand.trim() !== '') && name.trim() !== '' && (linkedTo !== undefined || (complete && !problem));

  const failed = (error: unknown) => SnackbarUtil.show({message: t(errorMessageKey(error))});
  const send = (draft: ProductDraft) => {
    if (barcode !== undefined) {
      return saveProduct({barcode, draft}).unwrap();
    }
    return own ? updateProduct({id: own, draft}).unwrap() : addProduct(draft).unwrap();
  };
  const save = () => {
    const draft: ProductDraft = {brand: brand.trim() || null, name: name.trim(), packageSize: typedAmount(packageSize) || null, unit,
      ...(linkedTo === undefined ? {nutrients: toNutrients(values)} : {catalogueFoodId: linkedTo})};
    send(draft).then(() => navigation.goBack()).catch(failed);
  };

  const askToDelete = () => PromptUtil.show({
    title: t('diary.products.delete'),
    message: t('diary.products.deleteHint'),
    cancel: t('common.cancel'),
    confirm: t('common.delete'),
    destructive: true,
    onConfirm: () => {
      deleteProduct(own!).unwrap().then(() => navigation.goBack()).catch(failed);
    },
  });

  return (
    <Surface style={CentralStyles.screen}>
      <PageFrame>
        {!serverWithoutBrands && <BrandField value={brand} onChange={setBrand} />}
        <TextInput testID='label-name' mode="outlined" label={t('diary.label.name')} value={name} maxLength={PRODUCT_NAME_MAX_LENGTH}
          onChangeText={setName} />
        <View style={styles.package}>
          <AmountField testID='label-package' label={t('diary.label.packageSize')} unit={unitSymbol(unit)} value={packageSize}
            onChange={setPackageSize} />
        </View>
        {linkedTo !== undefined ?
          <View style={styles.linked}>
            <HintText>{t('diary.label.linked')}</HintText>
            <Button compact style={styles.unlink} onPress={() => setLinkedTo(undefined)}>{t('diary.product.fromPackage')}</Button>
          </View> :
          <>
            <SegmentedButtons value={unit} onValueChange={(value) => setUnit(value as ProductDraft['unit'])}
              buttons={[{value: 'GRAM', label: t('diary.label.per100g')}, {value: 'MILLILITRE', label: t('diary.label.per100ml')}]} />
            <View>
              {NUTRIENT_ROWS.map(({key, labelKey, unit: nutrientUnit, partOfAbove}) => {
                const label = t(key === 'fibre' ? 'diary.label.fibre' : labelKey);
                return (
                  <View key={key} style={[styles.value, {borderBottomColor: colors.outlineVariant}]}>
                    <Text variant="bodyMedium" style={[styles.valueLabel, partOfAbove && styles.part]}>{label}</Text>
                    <TextInput testID={`label-${key}`} dense mode="outlined" style={styles.valueField} accessibilityLabel={label}
                      keyboardType="decimal-pad" selectTextOnFocus value={typed[key as LabelKey] ?? ''}
                      onChangeText={(text) => setTyped({...typed, [key]: text})} />
                    <Text variant="bodyMedium" style={styles.valueUnit}>{nutrientUnit}</Text>
                  </View>
                );
              })}
            </View>
            {problem && <Text style={{color: colors.error}}>{t(PROBLEM_TEXTS[problem])}</Text>}
            {complete && !problem && !addsUp(values) &&
              <Notice icon="help-circle-outline" tone="information">{t('diary.label.isThatRight')}</Notice>}
          </>}
        {barcode !== undefined && <HintText>{t('diary.label.sharing')}</HintText>}
        {own &&
          <Button icon="delete-outline" textColor={colors.error} disabled={busy || !online} onPress={askToDelete}>
            {t('diary.products.delete')}
          </Button>}
      </PageFrame>
      <ScreenFooter>
        <Button testID='label-save' mode="contained" loading={busy} disabled={!ready || busy || !online} onPress={save}>
          {t('common.save')}
        </Button>
      </ScreenFooter>
    </Surface>
  );
};

const styles = StyleSheet.create({
  // The field grows along a row.
  package: {flexDirection: 'row'},
  linked: {gap: 4},
  unlink: {alignSelf: 'flex-start'},
  value: {flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 4, borderBottomWidth: StyleSheet.hairlineWidth},
  valueLabel: {flex: 1},
  part: {paddingLeft: 16},
  valueField: {width: 100},
  valueUnit: {width: 32},
});
