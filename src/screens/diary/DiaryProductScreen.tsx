import {CommonActions, useFocusEffect} from '@react-navigation/native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useCallback, useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Surface, Text} from 'react-native-paper';
import {FoodOrProduct, DiaryMeal} from '../../api/types/diary';
import {ChooseSource} from '../../components/diary/ChooseSource';
import {EnterWays} from '../../components/diary/EnterWays';
import {FoodAmountForm, useFoodAmount} from '../../components/diary/FoodAmountForm';
import {MealChips} from '../../components/diary/MealChips';
import {OpenFoodFactsSource} from '../../components/diary/OpenFoodFactsSource';
import {LoadingScreen} from '../../components/LoadingScreen';
import {PageFrame} from '../../components/PageFrame';
import {QueryFallback} from '../../components/QueryFallback';
import {ScreenFooter} from '../../components/ScreenFooter';
import {formatBarcode} from '../../helper/diary/barcode';
import {foodEntry} from '../../helper/diary/entries';
import {FoundProduct, productSource} from '../../helper/diary/productSource';
import {useDiaryChanges} from '../../helper/diary/useDiary';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useProductSizes} from '../../helper/diary/useProductSizes';
import {useScannedProduct} from '../../helper/diary/useScannedProduct';
import {setAppbarOptions} from '../../navigation/appbarOptions';
import {MainNavigationProps, ProductSource, ScanFor} from '../../navigation/NavigationRoutes';
import {useIsOnline} from '../../offline/useIsOnline';
import CentralStyles from '../../styles/CentralStyles';

type Props = NativeStackScreenProps<MainNavigationProps, 'DiaryProductScreen'>;

// What a barcode stands for, ready to be added; or the ways to say what it is.
export const DiaryProductScreen = (props: Props) => {
  const {params} = props.route;
  const {own, openFoodFacts, unknown, error, refetch} = useScannedProduct(params.barcode);
  if ('forProducts' in params && own) {
    return <Opened navigation={props.navigation} barcode={params.barcode} />;
  }
  if (unknown || ('forProducts' in params && openFoodFacts)) {
    return <UnknownProduct {...props} />;
  }
  return own || openFoodFacts ?
    <ScannedProduct {...props} own={own} openFoodFacts={openFoodFacts} /> :
    <QueryFallback error={error} onRetry={refetch} />;
};

const ScannedProduct = ({navigation, route, own, openFoodFacts}: Props & FoundProduct) => {
  const {params} = route;
  const {barcode} = params;
  const [beforeEntering, setBeforeEntering] = useState<Pick<FoundProduct, 'own'>>();
  const source = productSource({own, openFoodFacts}, params.source, beforeEntering);
  const product = source && {own, openFoodFacts}[source];
  const entering = (open: () => void) => {
    setBeforeEntering({own});
    open();
  };
  const enter = (way: {hasPhoto?: true}) => entering(() => navigation.navigate('DiaryLabelScreen', {barcode, ...way}));

  if (openFoodFacts && !product) {
    return <ChooseSource barcode={barcode} own={own} openFoodFacts={openFoodFacts}
      onChoose={(picked) => 'forDish' in params ?
        handOver(navigation, params.forDish, barcode, picked) :
        navigation.push('DiaryProductScreen', {...params, source: picked})}
      onEnter={enter}
      onPickFood={() => entering(() => navigation.navigate('DiaryPickFoodScreen', {barcode}))} />;
  }
  if ('forDish' in params) {
    return <HandedOver navigation={navigation} barcode={barcode} forDish={params.forDish} />;
  }
  return 'day' in params && product && <KnownProduct navigation={navigation} place={params} product={product} onCorrect={() => enter({})} />;
};

// The dish it was scanned for asks how much of it goes in.
const handOver = (navigation: Props['navigation'], forDish: string, scannedBarcode: string, scannedSource: ProductSource) => {
  navigation.dispatch({...CommonActions.setParams({scannedBarcode, scannedSource}), source: forDish});
  navigation.goBack();
};

interface HandedOverProps extends Pick<Props, 'navigation'>, ScanFor {
  barcode: string;
}

const HandedOver = ({navigation, barcode, forDish}: HandedOverProps) => {
  // The product may be known while the question for its sizes still covers this page.
  useFocusEffect(useCallback(() => handOver(navigation, forDish, barcode, 'own'), []));
  return <LoadingScreen />;
};

// Among one's products there is nothing to add to a meal, only values to look at or correct.
const Opened = ({navigation, barcode}: Omit<HandedOverProps, 'forDish'>) => {
  useEffect(() => navigation.replace('DiaryLabelScreen', {barcode}), []);
  return <LoadingScreen />;
};

interface KnownProductProps extends Pick<Props, 'navigation'> {
  product: FoodOrProduct;
  place: {day: string, meal: DiaryMeal};
  onCorrect: () => void;
}

const KnownProduct = ({navigation, place, product, onCorrect}: KnownProductProps) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const online = useIsOnline();
  const {day} = place;
  const {add} = useDiaryChanges();
  const [meal, setMeal] = useState<DiaryMeal>(place.meal);
  const amount = useFoodAmount(product);
  const openSizes = useProductSizes();

  useEffect(() => setAppbarOptions(navigation, {title: texts.addTo(meal)}), [navigation, texts, meal]);

  return (
    <Surface style={CentralStyles.screen}>
      <PageFrame>
        <FoodAmountForm food={product} amount={amount} day={day} meal={meal} onSizes={openSizes(product.diaryFoodId)} />
        <MealChips meal={meal} onChange={setMeal} />
        <View style={styles.origin}>
          {product.origin === 'OPEN_FOOD_FACTS' && <OpenFoodFactsSource />}
          <Button compact testID='correct-product' style={styles.correct} disabled={!online} onPress={onCorrect}>
            {t(product.origin === 'MINE' ? 'diary.product.edit' : 'diary.product.wrong')}
          </Button>
        </View>
      </PageFrame>
      <ScreenFooter>
        <Button testID='product-add' mode="contained" disabled={!amount.savable} onPress={() => {
          add([foodEntry(product, amount.counted!, amount.nutrients!, day, meal)], 'told');
          navigation.popTo('DiaryAddScreen', {day, meal: place.meal});
        }}>
          {texts.addTo(meal)}
        </Button>
      </ScreenFooter>
    </Surface>
  );
};

const UnknownProduct = ({navigation, route}: Props) => {
  const {t} = useTranslation('translation');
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
        <EnterWays recommended onOpen={(way) => go('DiaryLabelScreen', {barcode, ...way})}
          onPickFood={() => go('DiaryPickFoodScreen', {barcode})} />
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
