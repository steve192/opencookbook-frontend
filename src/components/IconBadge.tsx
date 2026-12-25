import React from 'react';
import {Avatar} from 'react-native-paper';
import {useAppTheme} from '../styles/CentralStyles';

interface Props {
  icon: string;
  size: number;
}

export const IconBadge = ({icon, size}: Props) => {
  const {colors} = useAppTheme();
  return <Avatar.Icon icon={icon} size={size} color={colors.onPrimaryContainer}
    style={{backgroundColor: colors.primaryContainer}} />;
};
