import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {FoodOrProduct} from '../../api/types/diary';
import {pieceOf} from '../../helper/diary/portionSizes';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useIsOnline} from '../../offline/useIsOnline';
import {useAppTheme} from '../../styles/CentralStyles';
import {ListRow} from '../ListRow';

// What is known of a product's sizes, and the way to change them.
export const PortionSizeRow = ({product, onPress}: {product: FoodOrProduct, onPress: () => void}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const online = useIsOnline();
  const {packageSize, portion, unit} = product;
  const piece = pieceOf(portion);
  const known = [
    ...(piece ? [t('diary.size.row', {piece: texts.pieceWord(piece.kind, 1), amount: texts.exact(piece.amount, unit)})] : []),
    ...(packageSize ? [t('diary.size.rowPackage', {amount: texts.exact(packageSize, unit)})] : []),
  ].join(', ');
  return (
    <View style={[styles.row, {borderColor: colors.outlineVariant}]}>
      <ListRow flush opensPage testID='product-sizes' title={t('diary.size.title')} description={known || t('diary.size.rowNone')}
        disabled={!online} onPress={onPress} />
    </View>
  );
};

const styles = StyleSheet.create({
  row: {borderWidth: 1, borderRadius: 12, overflow: 'hidden'},
});
