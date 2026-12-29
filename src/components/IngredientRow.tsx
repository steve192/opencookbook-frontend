import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Icon, Text, TouchableRipple} from 'react-native-paper';
import {useAppTheme} from '../styles/CentralStyles';
import {IngredientNote} from './IngredientNote';

interface Props {
  name: string;
  note: string;
  /** Left out where nothing is ticked off. */
  tick?: {checked: boolean, onToggle: () => void};
  /** Paler than the others. */
  greyedOut?: boolean;
  /** For reading a whole list rather than for cooking hands. */
  dense?: boolean;
  /** Not used after all. */
  leftOut?: boolean;
  /** What pressing the name does; without it, the whole row ticks the ingredient off. */
  onPress?: () => void;
  /** Below the name. */
  details?: React.ReactNode;
  /** The amount, and whatever else belongs at the right. */
  right: React.ReactNode;
}

// One ingredient of a list, which can be ticked off while cooking.
export const IngredientRow = ({name, note, tick, greyedOut, dense, leftOut, onPress, details, right}: Props) => {
  const {colors} = useAppTheme();
  const checked = tick?.checked ?? false;
  const struck = leftOut || checked;
  const color = struck || greyedOut ? colors.onSurfaceDisabled : undefined;
  const rowStyle = [styles.row, dense && styles.denseRow];
  const tickStyle = [styles.tick, dense && styles.denseTick];
  const circle = <Icon source={checked ? 'check-circle' : 'circle-outline'} size={dense ? 20 : 26} color={checked ? colors.primary : colors.onSurfaceVariant} />;
  const texts = (
    <View style={[styles.texts, dense && styles.denseTexts]}>
      <Text variant={dense ? 'bodyMedium' : 'bodyLarge'} style={[color && {color}, struck && styles.struck]}>
        {name}
        <IngredientNote note={note} color={color} />
      </Text>
      {details}
    </View>
  );
  if (tick && !onPress) {
    return (
      <TouchableRipple testID='tick-ingredient' accessibilityRole="checkbox" aria-checked={checked} onPress={tick.onToggle}>
        <View testID='ingredient' style={rowStyle}>
          <View style={tickStyle}>{circle}</View>
          <View style={styles.name}>{texts}</View>
          {right}
        </View>
      </TouchableRipple>
    );
  }
  return (
    <View testID='ingredient' style={rowStyle}>
      {tick &&
        <TouchableRipple borderless testID='tick-ingredient' accessibilityRole="checkbox" aria-checked={checked}
          accessibilityLabel={name} style={tickStyle} onPress={tick.onToggle}>
          {circle}
        </TouchableRipple>}
      {/* Between two things to press. */}
      {tick && <View style={[styles.line, {backgroundColor: colors.outlineVariant}]} />}
      <TouchableRipple testID='ingredient-name' accessibilityRole="button" style={styles.name} onPress={onPress}>
        {texts}
      </TouchableRipple>
      {right}
    </View>
  );
};

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56},
  tick: {width: 44, height: 44, marginLeft: -9, borderRadius: 22, alignItems: 'center', justifyContent: 'center'},
  line: {width: StyleSheet.hairlineWidth, alignSelf: 'stretch', marginVertical: 10},
  name: {flex: 1},
  texts: {gap: 2, paddingVertical: 10},
  denseRow: {minHeight: 38, gap: 4},
  denseTick: {width: 36, height: 36, marginLeft: -8, borderRadius: 18},
  denseTexts: {paddingVertical: 8},
  struck: {textDecorationLine: 'line-through'},
});
