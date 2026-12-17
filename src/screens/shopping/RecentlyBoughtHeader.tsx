import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View, ViewInstance} from 'react-native';
import {Icon, Text, TouchableRipple} from 'react-native-paper';
import {useAppTheme} from '../../styles/CentralStyles';

interface Props {
  collapsed: boolean;
  onToggle: () => void;
  /** Where ticked tiles go while the section is collapsed. */
  titleRef: (view: ViewInstance | null) => void;
}

// Tapped to collapse or expand what was bought recently.
export const RecentlyBoughtHeader = ({collapsed, onToggle, titleRef}: Props) => {
  const {t} = useTranslation('translation');
  const theme = useAppTheme();
  return (
    <TouchableRipple style={styles.header} borderless accessibilityRole="button"
      aria-expanded={!collapsed} onPress={onToggle}>
      <View style={styles.row}>
        <View ref={titleRef} collapsable={false}>
          <Text variant="titleSmall">{t('screens.shopping.recentlyBought')}</Text>
        </View>
        <Icon source={collapsed ? 'chevron-down' : 'chevron-up'} size={24} color={theme.colors.onSurfaceVariant} />
      </View>
    </TouchableRipple>
  );
};

const styles = StyleSheet.create({
  header: {marginTop: 8, borderRadius: 8},
  row: {flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8},
});
