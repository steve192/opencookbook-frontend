import {CommonActions} from '@react-navigation/native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Surface, Text} from 'react-native-paper';
import {FoodOrProduct, DiaryMeal} from '../../api/types/diary';
import {FoodAmountForm, useFoodAmount} from '../../components/diary/FoodAmountForm';
import {PackagePhotoMenu} from '../../components/diary/PackagePhotoMenu';
import {MealChips} from '../../components/diary/MealChips';
import {LoadingScreen} from '../../components/LoadingScreen';
import {OptionCard} from '../../components/OptionCard';
import {PageFrame} from '../../components/PageFrame';
import {HintText} from '../../components/QuestionSection';
import {QueryFallback} from '../../components/QueryFallback';
import {ScreenFooter} from '../../components/ScreenFooter';
import {formatBarcode} from '../../helper/diary/barcode';
import {foodEntry} from '../../helper/diary/entries';
import {holdLabelPhoto} from '../../helper/diary/labelPhoto';
import {useDiaryChanges} from '../../helper/diary/useDiary';
import {useDiaryProduct} from '../../helper/diary/useDiaryProduct';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useInstanceFeatures} from '../../helper/useInstanceFeatures';
import {setAppbarOptions} from '../../navigation/appbarOptions';
import {MainNavigationProps, ScanFor} from '../../navigation/NavigationRoutes';
import {useIsOnline} from '../../offline/useIsOnline';
import CentralStyles from '../../styles/CentralStyles';

type Props = NativeStackScreenProps<MainNavigationProps, 'DiaryProductScreen'>;

// What a barcode stands for, ready to be added; or the ways to say what it is.
export const DiaryProductScreen = (props: Props) => {
  const {barcode} = props.route.params;
  const {product, unknown, error, refetch} = useDiaryProduct(barcode);
  if (unknown) {
    return <UnknownProduct {...props} />;
  }
  if (product) {
    if ('forDish' in props.route.params) {
      return <HandedOver navigation={props.navigation} barcode={barcode} forDish={props.route.params.forDish} />;
    }
    return 'forProducts' in props.route.params ?
      <Opened navigation={props.navigation} barcode={barcode} /> :
      <KnownProduct {...props} place={props.route.params} product={product} />;
  }
  return <QueryFallback error={error} onRetry={refetch} />;
};

interface HandedOverProps extends Pick<Props, 'navigation'>, ScanFor {
  barcode: string;
}

// The dish it was scanned for asks how much of it goes in.
const HandedOver = ({navigation, barcode, forDish}: HandedOverProps) => {
  useEffect(() => {
    navigation.dispatch({...CommonActions.setParams({scannedBarcode: barcode}), source: forDish});
    navigation.goBack();
  }, []);
  return <LoadingScreen />;
};

// Among one's products there is nothing to add to a meal, only values to look at or correct.
const Opened = ({navigation, barcode}: Omit<HandedOverProps, 'forDish'>) => {
  useEffect(() => navigation.replace('DiaryLabelScreen', {barcode}), []);
  return <LoadingScreen />;
};

const ORIGIN_TEXTS = {
  MINE: 'diary.product.mine',
  HOUSEHOLD: 'diary.product.household',
  EVERYBODY: 'diary.product.everybody',
} as const satisfies Record<NonNullable<FoodOrProduct['origin']>, string>;

interface KnownProductProps extends Pick<Props, 'navigation'> {
  product: FoodOrProduct;
  place: {day: string, meal: DiaryMeal, barcode: string};
}

const KnownProduct = ({navigation, place, product}: KnownProductProps) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const online = useIsOnline();
  const {day, barcode} = place;
  const {add} = useDiaryChanges();
  const [meal, setMeal] = useState<DiaryMeal>(place.meal);
  const amount = useFoodAmount(product);

  useEffect(() => setAppbarOptions(navigation, {title: texts.addTo(meal)}), [navigation, texts, meal]);

  return (
    <Surface style={CentralStyles.screen}>
      <PageFrame>
        <FoodAmountForm food={product} amount={amount} day={day} meal={meal} />
        <MealChips meal={meal} onChange={setMeal} />
        <View style={styles.origin}>
          {product.origin && <HintText>{t(ORIGIN_TEXTS[product.origin])}</HintText>}
          <Button compact testID='correct-product' style={styles.correct} disabled={!online}
            onPress={() => navigation.navigate('DiaryLabelScreen', {barcode})}>
            {t(product.origin === 'MINE' ? 'diary.product.edit' : 'diary.product.wrong')}
          </Button>
        </View>
      </PageFrame>
      <ScreenFooter>
        <Button testID='product-add' mode="contained" disabled={!amount.savable} onPress={() => {
          add([foodEntry(product, amount.amount!, amount.nutrients!, day, meal)], 'told');
          navigation.goBack();
        }}>
          {texts.addTo(meal)}
        </Button>
      </ScreenFooter>
    </Surface>
  );
};

const UnknownProduct = ({navigation, route}: Props) => {
  const {t} = useTranslation('translation');
  const {nutritionLabelScanEnabled} = useInstanceFeatures();
  const {barcode} = route.params;
  // Saving leads back here to add the product to a meal, or else to where it was scanned.
  const go = 'forProducts' in route.params ? navigation.replace : navigation.navigate;
  return (
    <PageFrame>
      <View style={styles.unknown}>
        <Text variant="bodySmall">{formatBarcode(barcode)}</Text>
        <Text variant="headlineSmall">{t('diary.product.unknown')}</Text>
        <Text variant="bodyMedium">{t('diary.product.unknownHint')}</Text>
      </View>
      <View style={styles.ways}>
        {nutritionLabelScanEnabled ?
          <>
            <PackagePhotoMenu onPicked={(photo) => {
              if (!navigation.isFocused()) {
                return;
              }
              holdLabelPhoto(photo);
              go('DiaryLabelScreen', {barcode, hasPhoto: true});
            }} renderAnchor={(open) => (
              <OptionCard recommended icon="camera" title={t('diary.labelPhoto.take')} description={t('diary.labelPhoto.takeHint')}
                onPress={open} />
            )} />
            <OptionCard icon="pencil" title={t('diary.labelPhoto.type')} description={t('diary.labelPhoto.typeHint')}
              onPress={() => go('DiaryLabelScreen', {barcode})} />
          </> :
          <OptionCard icon="text-box-outline" title={t('diary.product.fromPackage')} description={t('diary.product.fromPackageHint')}
            onPress={() => go('DiaryLabelScreen', {barcode})} />}
        <OptionCard icon="food-apple-outline" title={t('diary.product.plainFood')} description={t('diary.product.plainFoodHint')}
          onPress={() => go('DiaryPickFoodScreen', {barcode})} />
      </View>
    </PageFrame>
  );
};

const styles = StyleSheet.create({
  origin: {gap: 4},
  correct: {alignSelf: 'flex-start'},
  unknown: {gap: 6},
  ways: {gap: 12},
});
