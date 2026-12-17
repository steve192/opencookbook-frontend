import React from 'react';
import {StyleProp, StyleSheet, View, ViewStyle} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {useAppTheme} from '../styles/CentralStyles';

interface Props {
  icon: React.ComponentProps<typeof Icon>['source'];
  text: string;
  style?: StyleProp<ViewStyle>;
}

// Shown where a screen's content would be while there is none.
export const EmptyNotice = ({icon, text, style}: Props) => {
  const theme = useAppTheme();
  const color = theme.colors.onSurfaceDisabled;
  return (
    <View style={[styles.notice, style]}>
      <Icon source={icon} size={64} color={color} />
      <Text variant="headlineSmall" style={[styles.text, {color}]}>{text}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  notice: {justifyContent: 'center', alignItems: 'center'},
  text: {padding: 64, textAlign: 'center'},
});
