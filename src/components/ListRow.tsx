import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Icon, Switch, Text, TouchableRipple} from 'react-native-paper';
import {useAppTheme} from '../styles/CentralStyles';

interface Props {
  testID?: string;
  title: string;
  description?: string;
  /** Below the texts, such as a bar. */
  below?: React.ReactNode;
  icon?: string;
  /** At the left, in place of an icon. */
  left?: React.ReactNode;
  /** Without the room for an icon, in a flush ListGroup. */
  flush?: boolean;
  /** The current choice, so nobody has to open the row to see it. */
  value?: string;
  /** At the right, after the value. */
  right?: React.ReactNode;
  /** Whether pressing it opens another page. */
  opensPage?: boolean;
  tone?: 'accent' | 'destructive';
  onPress?: () => void;
  disabled?: boolean;
  accessibilityRole?: 'button' | 'radio';
  'aria-checked'?: boolean;
  accessibilityLabel?: string;
}

/**
 * One row of a ListGroup. Not Paper's List.Item, which without onPress tells screen readers that
 * everything in it is disabled, a switch included.
 *
 * @param {Props} props what it says and what pressing it does
 * @return {JSX.Element} the row
 */
export const ListRow = (props: Props) => {
  const {colors} = useAppTheme();
  const toneColor = {accent: colors.primaryText, destructive: colors.error};
  const titleColor = props.tone ? toneColor[props.tone] : colors.onSurface;
  const content = (
    <View style={[styles.row, props.disabled && styles.disabled]}>
      {!props.flush &&
        <View style={styles.left}>
          {props.left ?? (props.icon &&
            <Icon source={props.icon} size={24} color={props.tone ? titleColor : colors.onSurfaceVariant} />)}
        </View>}
      <View style={styles.text}>
        <Text variant="bodyLarge" style={{color: titleColor}}>{props.title}</Text>
        {props.description &&
          <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{props.description}</Text>}
        {props.below}
      </View>
      {props.value &&
        <Text variant="bodyMedium" numberOfLines={1} style={[styles.value, {color: colors.onSurfaceVariant}]}>
          {props.value}
        </Text>}
      {props.right}
      {props.opensPage && <Icon source="chevron-right" size={22} color={colors.onSurfaceVariant} />}
    </View>
  );
  if (!props.onPress) {
    return content;
  }
  return (
    <TouchableRipple testID={props.testID} onPress={props.onPress} disabled={props.disabled}
      accessibilityRole={props.accessibilityRole ?? 'button'}
      aria-checked={props['aria-checked']}
      accessibilityLabel={props.accessibilityLabel}>
      {content}
    </TouchableRipple>
  );
};

interface SwitchProps extends Pick<Props, 'title' | 'description' | 'icon' | 'left' | 'flush' | 'disabled'> {
  value: boolean;
  onChange: (value: boolean) => void;
  /** What the switch is called for screen readers, where the title does not say it. */
  switchLabel?: string;
}

export const SwitchListRow = ({value, onChange, disabled, switchLabel, ...row}: SwitchProps) => (
  <ListRow {...row} right={
    <Switch value={value} onValueChange={onChange} disabled={disabled} accessibilityLabel={switchLabel ?? row.title} />
  } />
);

interface RadioProps extends Pick<Props, 'title' | 'description' | 'disabled'> {
  checked: boolean;
  onPress: () => void;
}

// Needs a ListGroup with `radio` around it.
export const RadioListRow = ({checked, ...row}: RadioProps) => {
  const {colors} = useAppTheme();
  return (
    <ListRow {...row} accessibilityRole="radio" aria-checked={checked}
      left={<Icon source={checked ? 'radiobox-marked' : 'radiobox-blank'} size={24}
        color={checked ? colors.primary : colors.onSurfaceVariant} />} />
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    minHeight: 56,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  disabled: {opacity: 0.5},
  left: {minWidth: 24, alignItems: 'center'},
  text: {flex: 1, gap: 1},
  value: {maxWidth: '50%'},
});
