import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {CountedKind, FoodUnit, PortionKind} from '../../api/types/diary';
import {capitalised} from '../../helper/capitalised';
import {isLiquid, TypedSizes} from '../../helper/diary/portionSizes';
import {unitSymbol, useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {typedAmount} from '../../helper/typedNumber';
import {useAppTheme} from '../../styles/CentralStyles';
import {HintText} from '../QuestionSection';
import {AmountField} from './AmountField';

interface Props {
  kind: PortionKind;
  sizes: TypedSizes;
  unit: FoodUnit;
  onChange: (change: Partial<TypedSizes>) => void;
}

export const SizeFields = ({kind, ...props}: Props) => {
  const {t} = useTranslation('translation');
  if (kind === 'WEIGHED') {
    return <HintText>{t('diary.size.weighedHint')}</HintText>;
  }
  if (kind === 'PACKAGE') {
    return (
      <>
        <Text variant="titleMedium">{t('diary.size.inPackage')}</Text>
        <PackageField {...props} />
      </>
    );
  }
  return <PieceFields {...props} kind={kind} />;
};

type FieldsProps = Omit<Props, 'kind'>;

const PackageField = ({sizes, unit, onChange}: FieldsProps) => {
  const {t} = useTranslation('translation');
  return (
    <View style={styles.row}>
      <AmountField testID='size-package' label={t('diary.size.packageSize')} unit={unitSymbol(unit)} value={sizes.packageSize}
        onChange={(packageSize) => onChange({packageSize})} />
    </View>
  );
};

// People know what one weighs, or see how many are in the package.
const PieceFields = ({kind, sizes, unit, onChange}: FieldsProps & {kind: CountedKind}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const piece = texts.pieceWord(kind, 1);
  const liquid = isLiquid(unit);
  const weight = typedAmount(sizes.amount);
  const missing = sizes.leads === 'count' && typedAmount(sizes.count) ? t('diary.size.packageMissing') : t('diary.size.oneIsEnough');
  return (
    <>
      <Text variant="titleMedium">{t(liquid ? 'diary.size.volumeOfOne' : 'diary.size.weightOfOne', {piece})}</Text>
      <View style={styles.row}>
        <View style={styles.weight}>
          <AmountField testID='size-amount' label={t(liquid ? 'diary.size.volume' : 'diary.size.weight')} unit={unitSymbol(unit)}
            value={sizes.amount} onChange={(amount) => onChange({amount, leads: 'amount'})} />
        </View>
        <Text variant="bodyMedium" style={{color: colors.onSurfaceVariant}}>{t('diary.size.or')}</Text>
        <View style={styles.count}>
          <AmountField testID='size-count' label={t('diary.size.perPackage', {pieces: capitalised(texts.pieceWord(kind, 2))})}
            value={sizes.count} onChange={(count) => onChange({count, leads: 'count'})} />
        </View>
      </View>
      <PackageField sizes={sizes} unit={unit} onChange={onChange} />
      <HintText>
        {weight ? t(liquid ? 'diary.size.holds' : 'diary.size.weighs', {piece, amount: texts.exact(weight, unit)}) : missing}
      </HintText>
    </>
  );
};

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: 6},
  // As narrow as its label allows, for the longer one beside it.
  weight: {width: 130, flexDirection: 'row'},
  count: {flex: 1, flexDirection: 'row'},
});
