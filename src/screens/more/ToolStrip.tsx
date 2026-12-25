import React from 'react';
import {useTranslation} from 'react-i18next';
import {ScrollView, StyleSheet, View} from 'react-native';
import {Button, Text, TouchableRipple} from 'react-native-paper';
import {IconBadge} from '../../components/IconBadge';
import {GroupHeading} from '../../components/ListGroup';
import CentralStyles, {useAppTheme} from '../../styles/CentralStyles';
import {TOOLS} from '../../tools/registry';

interface Props {
  onShowAll: () => void;
  onOpen: (slug: string) => void;
}

// Every kitchen tool one tap away, in a row that scrolls sideways.
export const ToolStrip = ({onShowAll, onOpen}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  return (
    <View>
      <GroupHeading title={t('tools.title')} action={
        <Button compact textColor={colors.primaryText} onPress={onShowAll}>{t('screens.more.showAllTools')}</Button>
      } />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.strip}
        contentContainerStyle={styles.tiles}>
        {TOOLS.map((tool) => (
          <TouchableRipple key={tool.id} borderless accessibilityRole="button" onPress={() => onOpen(tool.slug)}
            style={[styles.tile, {backgroundColor: colors.groupedCard}]}>
            <View style={styles.tileContent}>
              <IconBadge icon={tool.icon} size={44} />
              <Text variant="labelMedium" numberOfLines={2} style={styles.name}>{t(`tools.${tool.id}.name`)}</Text>
            </View>
          </TouchableRipple>
        ))}
      </ScrollView>
    </View>
  );
};

const PAGE_PADDING = CentralStyles.contentContainer.paddingHorizontal;

const styles = StyleSheet.create({
  // To the edges of the page, so the tiles do not end in the middle of nowhere.
  strip: {marginHorizontal: -PAGE_PADDING},
  tiles: {gap: 10, paddingHorizontal: PAGE_PADDING},
  tile: {width: 112, borderRadius: 16},
  tileContent: {paddingVertical: 10, paddingHorizontal: 4, gap: 8, alignItems: 'center'},
  name: {textAlign: 'center'},
});
