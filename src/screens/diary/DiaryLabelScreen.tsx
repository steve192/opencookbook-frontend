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
import {LabelScanNotice} from '../../components/diary/LabelScanNotice';
import {LabelValueField} from '../../components/diary/LabelValueField';
import {LoadingScreen} from '../../components/LoadingScreen';
import {Notice} from '../../components/Notice';
import {PageFrame} from '../../components/PageFrame';
import {HintText} from '../../components/QuestionSection';
import {ScreenFooter} from '../../components/ScreenFooter';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {addsUp, isComplete, LabelKey, labelProblem, LabelTexts, labelTexts, LabelValues, toNutrients} from '../../helper/diary/label';
import {takeLabelPhoto} from '../../helper/diary/labelPhoto';
import {useDiaryProduct} from '../../helper/diary/useDiaryProduct';
import {unitSymbol, useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useLabelScan} from '../../helper/diary/useLabelScan';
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
  const {barcode, productId, hasPhoto} = props.route.params ?? {};
  // Only a product nobody knows is photographed. Asking again would put the form away and with it the running scan.
  const {product, isLoading: loadingProduct} = useDiaryProduct(hasPhoto ? undefined : barcode);
  const mine = useGetMyDiaryProductsQuery(productId === undefined ? skipToken : undefined);
  const known = barcode === undefined ? mine.data?.find(({diaryFoodId}) => diaryFoodId === productId) : product;
  if (loadingProduct || mine.isLoading) {
    return <LoadingScreen />;
  }
  return <LabelForm {...props} known={known} />;
};

const LabelForm = ({navigation, route, known}: Props & {known: FoodOrProduct | undefined}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const {locale} = useDiaryTexts();
  const online = useIsOnline();
  const {barcode, hasPhoto} = route.params ?? {};
  const serverWithoutBrands = useServerWithFirstDiary();
  const [brand, setBrand] = useState(known?.brand ?? '');
  const [name, setName] = useState(known?.name ?? '');
  const [packageSize, setPackageSize] = useState(known?.packageSize ? String(known.packageSize) : '');
  const [chosenUnit, setChosenUnit] = useState<ProductDraft['unit']>();
  const [linkedTo, setLinkedTo] = useState(known?.catalogueFoodId ?? undefined);
  const [typed, setTyped] = useState<LabelTexts>({});
  const [photo] = useState(() => hasPhoto ? takeLabelPhoto() : undefined);
  const {scan, label, read, retry} = useLabelScan(photo);
  const [saveProduct, savingProduct] = useSaveDiaryProductMutation();
  const [addProduct, adding] = useAddDiaryProductMutation();
  const [updateProduct, updating] = useUpdateDiaryProductMutation();
  const [deleteProduct, deleting] = useDeleteDiaryProductMutation();
  const busy = savingProduct.isLoading || adding.isLoading || updating.isLoading || deleting.isLoading;
  const own = known?.origin === 'MINE' ? known.diaryFoodId : null;

  const reading = scan.state === 'running';
  const unit = chosenUnit ?? label?.unit ?? known?.unit ?? 'GRAM';
  const texts = labelTexts(typed, reading ? undefined : label?.nutrients ?? known?.nutrients, locale);
  const values: LabelValues = Object.fromEntries(Object.entries(texts).flatMap(([key, text]) => {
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
        <LabelScanNotice scan={scan} label={label} onRetry={retry} onPicked={read} />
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
            <SegmentedButtons value={unit} onValueChange={(value) => setChosenUnit(value as ProductDraft['unit'])}
              buttons={[{value: 'GRAM', label: t('diary.label.per100g')}, {value: 'MILLILITRE', label: t('diary.label.per100ml')}]} />
            <View>
              {NUTRIENT_ROWS.map(({key, labelKey, unit: nutrientUnit, partOfAbove}) => (
                <LabelValueField key={key} testID={`label-${key}`} label={t(key === 'fibre' ? 'diary.label.fibre' : labelKey)}
                  unit={nutrientUnit} part={partOfAbove} value={texts[key as LabelKey] ?? ''}
                  waiting={reading && !texts[key as LabelKey]}
                  onChange={(text) => setTyped({...typed, [key]: text})} />
              ))}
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
});
