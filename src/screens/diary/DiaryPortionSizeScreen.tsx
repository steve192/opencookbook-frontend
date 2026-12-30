import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Icon, Surface, Text} from 'react-native-paper';
import {useGetDiaryProductByIdQuery, useSetProductSizesMutation} from '../../api/endpoints/diary';
import {FoodOrProduct} from '../../api/types/diary';
import {FoodThumbnail} from '../../components/diary/FoodThumbnail';
import {PortionKindTiles} from '../../components/diary/PortionKindTiles';
import {SizeFields} from '../../components/diary/SizeFields';
import {PageFrame} from '../../components/PageFrame';
import {QueryFallback} from '../../components/QueryFallback';
import {HintText} from '../../components/QuestionSection';
import {ScreenFooter} from '../../components/ScreenFooter';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {fullName} from '../../helper/diary/entries';
import {sizesToSave, typedSizes, TypedSizes, typedSizesOf} from '../../helper/diary/portionSizes';
import {unitSymbol, useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {setAppbarOptions} from '../../navigation/appbarOptions';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {useIsOnline} from '../../offline/useIsOnline';
import CentralStyles, {useAppTheme} from '../../styles/CentralStyles';

type Props = NativeStackScreenProps<MainNavigationProps, 'DiaryPortionSizeScreen'>;

// How people usually have a product, and what a piece of it weighs.
export const DiaryPortionSizeScreen = (props: Props) => {
  const {data: product, error, refetch} = useGetDiaryProductByIdQuery(props.route.params.productId);
  return product ? <SizeForm {...props} product={product} /> : <QueryFallback error={error} onRetry={refetch} />;
};

const SizeForm = ({navigation, route, product}: Props & {product: FoodOrProduct}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const {locale} = useDiaryTexts();
  const online = useIsOnline();
  const {isNew, askedBy} = route.params;
  const [sizes, setSizes] = useState(() => typedSizesOf(product, locale));
  const [save, {isLoading: saving}] = useSetProductSizesMutation({fixedCacheKey: askedBy});
  const [isKnown] = useState(product.portion != null);
  const change = (changed: Partial<TypedSizes>) => setSizes(typedSizes(sizes, changed, locale));
  const toSave = sizesToSave(sizes);

  useEffect(() => setAppbarOptions(navigation, {
    title: t(isKnown ? 'diary.size.titleAdapt' : 'diary.size.title'),
    actions: isNew && <Button testID='skip-size' textColor={colors.onPrimary} onPress={navigation.goBack}>{t('diary.size.skip')}</Button>,
  }), [navigation, t, colors, isKnown, isNew]);

  const submit = () => save({id: product.diaryFoodId!, sizes: toSave!}).unwrap()
      .then(() => navigation.goBack())
      .catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));

  return (
    <Surface style={CentralStyles.screen}>
      <PageFrame>
        <View style={styles.product}>
          <FoodThumbnail picture={product.picture} size={56} />
          <View style={styles.name}>
            <Text variant="titleMedium">{fullName(product)}</Text>
            {isNew ? <Saved /> : <PerHundred product={product} />}
          </View>
        </View>
        <Text variant="titleLarge" accessibilityRole="header">{t('diary.size.question')}</Text>
        <PortionKindTiles chosen={sizes.kind} onChoose={(kind) => change({kind})} />
        {sizes.kind !== null && <SizeFields kind={sizes.kind} sizes={sizes} unit={product.unit} onChange={change} />}
        {isKnown && <HintText>{t('diary.size.household')}</HintText>}
      </PageFrame>
      <ScreenFooter>
        <Button testID='save-size' mode="contained" loading={saving} disabled={!toSave || saving || !online} onPress={submit}>
          {t(isNew ? 'common.done' : 'common.save')}
        </Button>
      </ScreenFooter>
    </Surface>
  );
};

const Saved = () => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  return (
    <View style={styles.saved}>
      <Icon source="check" size={16} color={colors.primary} />
      <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{t('diary.size.saved')}</Text>
    </View>
  );
};

const PerHundred = ({product: {nutrients, unit}}: {product: FoodOrProduct}) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  return <HintText>{t('diary.food.per100', {energy: texts.kcal(nutrients.energyKcal ?? 0), unit: unitSymbol(unit)})}</HintText>;
};

const styles = StyleSheet.create({
  product: {flexDirection: 'row', alignItems: 'center', gap: 14},
  name: {flex: 1, gap: 2},
  saved: {flexDirection: 'row', alignItems: 'center', gap: 4},
});
