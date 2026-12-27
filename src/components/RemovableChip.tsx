import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Chip, ChipProps, Icon} from 'react-native-paper';

interface Props extends Pick<ChipProps, 'icon' | 'compact' | 'accessibilityLabel' | 'onPress'> {
  name: string;
  onRemove: () => void;
}

// Paper only lets its small icon be tapped, so the icon brings the room around it.
const RoomyCloseIcon = ({size, color}: {size: number, color: string}) =>
  <View style={styles.touchArea}><Icon source="close" size={size} color={color} /></View>;

// Something chosen, with a cross a finger can hit.
export const RemovableChip = ({name, onRemove, icon, compact, accessibilityLabel, onPress}: Props) => {
  const {t} = useTranslation('translation');
  return (
    <Chip icon={icon} compact={compact} onPress={onPress} accessibilityLabel={accessibilityLabel}
      closeIcon={RoomyCloseIcon} onClose={onRemove}
      closeIconAccessibilityLabel={t('common.removeNamed', {name})}>
      {name}
    </Chip>
  );
};

const styles = StyleSheet.create({
  // Half the gap to the next row above and below; the width adds to the 8 Paper keeps at the edge.
  touchArea: {width: 36, height: 42, justifyContent: 'center', alignItems: 'flex-end'},
});
