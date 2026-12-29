import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Icon, Text, TouchableRipple} from 'react-native-paper';
import {useAppTheme} from '../styles/CentralStyles';

interface Props {
  icon: string;
  title: string;
  description: string;
  /** The way most people should take. */
  recommended?: boolean;
  onPress: () => void;
}

// One of a few ways to go on, with a sentence on what it means.
export const OptionCard = (props: Props) => {
  const theme = useAppTheme();
  return (
    <TouchableRipple style={[styles.card, props.recommended && {backgroundColor: theme.colors.secondaryContainer}]} borderless onPress={props.onPress}>
      <View style={styles.content}>
        <View style={[styles.icon, {backgroundColor: theme.colors.primaryContainer}]}>
          <Icon source={props.icon} size={26} color={theme.colors.onPrimaryContainer} />
        </View>
        <View style={styles.texts}>
          <Text variant="titleMedium" style={styles.title}>{props.title}</Text>
          <Text variant="bodySmall" style={{color: theme.colors.onSurfaceVariant}}>{props.description}</Text>
        </View>
        <Icon source="chevron-right" size={22} color={theme.colors.onSurfaceVariant} />
      </View>
    </TouchableRipple>
  );
};

const styles = StyleSheet.create({
  card: {borderRadius: 12},
  content: {flexDirection: 'row', alignItems: 'center', gap: 16, padding: 12},
  icon: {width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center'},
  texts: {flex: 1},
  title: {fontWeight: 'bold'},
});
