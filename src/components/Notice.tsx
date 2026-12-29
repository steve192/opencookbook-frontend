import React from 'react';
import {StyleSheet, View} from 'react-native';
import {ActivityIndicator, Icon, Surface, Text} from 'react-native-paper';
import {useAppTheme} from '../styles/CentralStyles';

interface Props {
  icon: string;
  /** Turns in place of the icon while something is under way. */
  busy?: boolean;
  /** A warning is about results that will be poor; information is about something to complete. */
  tone: 'warning' | 'information';
  title?: string;
  children: string;
}

// A short message above a form: an icon and a sentence on a tinted background.
export const Notice = (props: Props) => {
  const theme = useAppTheme();
  const [background, foreground] = props.tone === 'warning' ?
    [theme.colors.errorContainer, theme.colors.onErrorContainer] :
    [theme.colors.secondaryContainer, theme.colors.onSecondaryContainer];
  return (
    <Surface style={[styles.notice, {backgroundColor: background}]} elevation={0}>
      {props.busy ?
        <ActivityIndicator size={20} color={foreground} /> :
        <Icon source={props.icon} size={20} color={foreground} />}
      <View style={styles.text}>
        {props.title && <Text variant="titleSmall" style={{color: foreground}}>{props.title}</Text>}
        <Text variant="bodySmall" style={{color: foreground}}>{props.children}</Text>
      </View>
    </Surface>
  );
};

const styles = StyleSheet.create({
  notice: {flexDirection: 'row', gap: 10, padding: 12, borderRadius: 12, alignItems: 'flex-start'},
  text: {flex: 1},
});
