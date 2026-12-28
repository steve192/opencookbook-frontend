import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Surface, Text} from 'react-native-paper';
import {DiaryFood, DiaryMeal} from '../../api/types/diary';
import {FoodAmountForm, useFoodAmount} from '../../components/diary/FoodAmountForm';
import {JustCaloriesDialog} from '../../components/diary/JustCaloriesDialog';
import {MealChips} from '../../components/diary/MealChips';
import {OptionCard} from '../../components/OptionCard';
import {PageFrame} from '../../components/PageFrame';
import {HintText} from '../../components/QuestionSection';
import {QueryFallback} from '../../components/QueryFallback';
import {ScreenFooter} from '../../components/ScreenFooter';
import {formatBarcode} from '../../helper/diary/barcode';
import {foodEntry} from '../../helper/diary/entries';
import {useDiaryChanges} from '../../helper/diary/useDiary';
import {useDiaryProduct} from '../../helper/diary/useDiaryProduct';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {setAppbarOptions} from '../../navigation/appbarOptions';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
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
    return <KnownProduct {...props} product={product} />;
  }
  return <QueryFallback error={error} onRetry={refetch} />;
};

const ORIGIN_TEXTS = {
  MINE: 'diary.product.mine',
  HOUSEHOLD: 'diary.product.household',
  EVERYBODY: 'diary.product.everybody',
} as const satisfies Record<NonNullable<DiaryFood['origin']>, string>;

const KnownProduct = ({navigation, route, product}: Props & {product: DiaryFood}) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const online = useIsOnline();
  const {day, barcode} = route.params;
  const {add} = useDiaryChanges();
  const [meal, setMeal] = useState<DiaryMeal>(route.params.meal);
  const amount = useFoodAmount(product);

  useEffect(() => setAppbarOptions(navigation, {title: texts.addTo(meal)}), [navigation, texts, meal]);

  return (
    <Surface style={CentralStyles.screen}>
      <PageFrame>
        <FoodAmountForm food={product} amount={amount} />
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
          add(foodEntry(product, amount.amount!, amount.nutrients!, day, meal));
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
  const {day, meal, barcode} = route.params;
  const [justCalories, setJustCalories] = useState(false);
  return (
    <PageFrame>
      <View style={styles.unknown}>
        <Text variant="bodySmall">{formatBarcode(barcode)}</Text>
        <Text variant="headlineSmall">{t('diary.product.unknown')}</Text>
        <Text variant="bodyMedium">{t('diary.product.unknownHint')}</Text>
      </View>
      <View style={styles.ways}>
        <OptionCard icon="text-box-outline" title={t('diary.product.fromPackage')} description={t('diary.product.fromPackageHint')}
          onPress={() => navigation.navigate('DiaryLabelScreen', {barcode})} />
        <OptionCard icon="food-apple-outline" title={t('diary.product.plainFood')} description={t('diary.product.plainFoodHint')}
          onPress={() => navigation.navigate('DiaryPickFoodScreen', {barcode})} />
        <OptionCard icon="fire" title={t('diary.calories.just')} description={t('diary.product.justCaloriesHint')}
          onPress={() => setJustCalories(true)} />
      </View>
      {justCalories &&
        <JustCaloriesDialog day={day} meal={meal} onClose={() => setJustCalories(false)}
          onAdded={navigation.goBack} />}
    </PageFrame>
  );
};

const styles = StyleSheet.create({
  origin: {gap: 4},
  correct: {alignSelf: 'flex-start'},
  unknown: {gap: 6},
  ways: {gap: 12},
});
