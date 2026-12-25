import React from 'react';
import {StyleProp, ViewStyle} from 'react-native';
import {Avatar} from 'react-native-paper';
import {useAppTheme} from '../styles/CentralStyles';

interface Props {
  name: string;
  size: number;
  style?: StyleProp<ViewStyle>;
}

// Somebody's first letter, in a colour that stays the same for the same name. Their name is always written next to it.
export const InitialsAvatar = ({name, size, style}: Props) => {
  const {colors} = useAppTheme();
  const letters = [...name];
  const palette = [
    {background: colors.primaryContainer, text: colors.onPrimaryContainer},
    {background: colors.tertiaryContainer, text: colors.onTertiaryContainer},
    {background: colors.secondaryContainer, text: colors.onSecondaryContainer},
  ];
  const look = palette[letters.reduce((sum, letter) => sum + letter.codePointAt(0)!, 0) % palette.length];
  return <Avatar.Text aria-hidden size={size} label={(letters[0] ?? '?').toUpperCase()} color={look.text}
    style={[{backgroundColor: look.background}, style]} />;
};
