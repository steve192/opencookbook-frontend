import React from 'react';
import {StyleSheet, View} from 'react-native';
import {IconButton, Surface, Text} from 'react-native-paper';
import {useAppTheme} from '../styles/CentralStyles';

interface Props {
  title: string;
  subtitle: string;
  previousLabel: string;
  nextLabel: string;
  onPrevious: () => void;
  /** Left out where there is nothing later to show. */
  onNext?: () => void;
}

// Which day, week or longer period a screen shows, with the one before and the one after an arrow away.
export const PeriodBar = (props: Props) => {
  const {colors} = useAppTheme();
  return (
    <Surface elevation={2} style={styles.bar}>
      <IconButton icon="chevron-left" accessibilityLabel={props.previousLabel} onPress={props.onPrevious} />
      <View style={styles.label}>
        <Text variant="titleMedium" style={styles.title}>{props.title}</Text>
        <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{props.subtitle}</Text>
      </View>
      <IconButton icon="chevron-right" accessibilityLabel={props.nextLabel} disabled={!props.onNext} onPress={props.onNext} />
    </Surface>
  );
};

const styles = StyleSheet.create({
  bar: {flexDirection: 'row', alignItems: 'center', paddingHorizontal: 4, paddingVertical: 4},
  label: {flex: 1, alignItems: 'center'},
  title: {fontWeight: 'bold'},
});
