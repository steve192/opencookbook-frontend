import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Divider, Text} from 'react-native-paper';
import {useAppTheme} from '../styles/CentralStyles';

interface HeadingProps {
  title: string;
  /** Shown at the right end. */
  action?: React.ReactNode;
}

export const GroupHeading = ({title, action}: HeadingProps) => {
  const {colors} = useAppTheme();
  return (
    <View style={styles.heading}>
      <Text variant="titleSmall" accessibilityRole="header" aria-level={2} style={[styles.title, {color: colors.primaryText}]}>
        {title}
      </Text>
      {action}
    </View>
  );
};

interface Props {
  title?: string;
  /** What the group is about, below it. */
  footer?: string;
  /** Whether one of its rows is chosen, as in RadioListRows. */
  radio?: boolean;
  /** Whether no row has an icon, so that all of them start at the edge. */
  flush?: boolean;
  /** Its rows, with a divider between them. */
  children?: React.ReactNode;
}

// Rows that belong together. For a page with PageFrame's grouped background.
export const ListGroup = ({title, footer, radio, flush, children}: Props) => {
  const {colors} = useAppTheme();
  const rows = React.Children.toArray(children);
  return (
    <View style={styles.group}>
      {title && <GroupHeading title={title} />}
      {rows.length > 0 &&
        <View style={[styles.card, {backgroundColor: colors.groupedCard}]}
          accessibilityRole={radio ? 'radiogroup' : undefined} accessibilityLabel={radio ? title : undefined}>
          {rows.map((row, index) => (
            <React.Fragment key={React.isValidElement(row) ? row.key : index}>
              {index > 0 && <Divider style={[flush ? styles.flushDivider : styles.divider, {backgroundColor: colors.surfaceVariant}]} />}
              {row}
            </React.Fragment>
          ))}
        </View>}
      {footer && <Text variant="bodySmall" style={[styles.footer, {color: colors.onSurfaceVariant}]}>{footer}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {borderRadius: 16, overflow: 'hidden'},
  group: {gap: 8},
  heading: {flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 16},
  title: {flex: 1},
  divider: {marginLeft: 56},
  flushDivider: {marginLeft: 16},
  footer: {paddingHorizontal: 16},
});
