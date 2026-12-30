import React from 'react';
import {StyleSheet} from 'react-native';
import {TextInput} from 'react-native-paper';

interface Props {
  label: string;
  /** Left out for something that is counted. */
  unit?: string;
  /** As typed. */
  value: string;
  onChange: (text: string) => void;
  /** A line of its own, for a long label. */
  wide?: boolean;
  autoFocus?: boolean;
  testID?: string;
}

// A number, given back as typed. The unit is in the label, as one at the right only shows once something is typed.
export const AmountField = ({label, unit, value, onChange, wide, autoFocus, testID}: Props) => (
  <TextInput testID={testID} mode="outlined" style={wide ? styles.wide : styles.field} label={unit ? `${label} (${unit})` : label} value={value} onChangeText={onChange}
    keyboardType="decimal-pad" selectTextOnFocus autoFocus={autoFocus} />
);

const styles = StyleSheet.create({
  field: {flexGrow: 1, flexBasis: 130},
  wide: {flexBasis: '100%'},
});
