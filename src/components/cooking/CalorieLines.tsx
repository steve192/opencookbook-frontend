import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {Missing} from '../../helper/diary/cooking';
import {useAppTheme} from '../../styles/CentralStyles';

const MISSING_TEXTS = {
  FOOD: 'diary.cooking.noCalories',
  AMOUNT: 'diary.cooking.amountUnclear',
} as const satisfies Record<Missing, string>;

interface FactProps {
  icon?: string;
  text: string;
  tone?: 'warning' | 'disabled';
}

const Fact = ({icon, text, tone}: FactProps) => {
  const {colors} = useAppTheme();
  const color = {warning: colors.tertiary, disabled: colors.onSurfaceDisabled, plain: colors.onSurfaceVariant}[tone ?? 'plain'];
  return (
    <View style={styles.fact}>
      {icon && <Icon source={icon} size={14} color={color} />}
      <Text variant="bodySmall" style={[styles.text, {color}, tone === 'disabled' && styles.struck]}>{text}</Text>
    </View>
  );
};

interface Props {
  /** The name of the product that is used, if any. */
  product?: string;
  missing?: Missing;
  /** What it has, unless that is missing. */
  energy?: string;
  /** Said after the energy. */
  more?: string;
  /** Ticked off. */
  done?: boolean;
}

// Which product an ingredient is, and what it has or why nobody knows.
export const CalorieLines = ({product, missing, energy, more, done}: Props) => {
  const {t} = useTranslation('translation');
  const known = missing ? t(MISSING_TEXTS[missing]) : energy;
  const text = [known, more].filter(Boolean).join(' · ');
  const tone = done ? 'disabled' : missing && 'warning';
  return (
    <>
      {product && <Fact icon="barcode" text={product} tone={done ? 'disabled' : undefined} />}
      {text !== '' && <Fact icon={missing && 'alert-circle-outline'} text={text} tone={tone} />}
    </>
  );
};

const styles = StyleSheet.create({
  fact: {flexDirection: 'row', alignItems: 'center', gap: 4},
  text: {flexShrink: 1},
  struck: {textDecorationLine: 'line-through'},
});
