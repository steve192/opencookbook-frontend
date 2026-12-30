import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Text, TouchableRipple} from 'react-native-paper';
import {PortionKind} from '../../api/types/diary';
import {capitalised} from '../../helper/capitalised';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useAppTheme} from '../../styles/CentralStyles';
import {PortionPicture} from './PortionPicture';

const EXAMPLES = {
  PIECE: 'diary.size.pieceExample',
  SLICE: 'diary.size.sliceExample',
  BAR: 'diary.size.barExample',
  PORTION: 'diary.size.portionExample',
  PACKAGE: 'diary.size.wholePackageExample',
  WEIGHED: 'diary.size.weighedExample',
} as const satisfies Record<PortionKind, string>;

const ROWS: PortionKind[][] = [['PIECE', 'SLICE', 'BAR'], ['PORTION', 'PACKAGE', 'WEIGHED']];

interface Props {
  chosen: PortionKind | null;
  onChoose: (kind: PortionKind) => void;
}

export const PortionKindTiles = ({chosen, onChoose}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const titleOf = (kind: PortionKind) => {
    if (kind === 'WEIGHED') {
      return t('diary.size.weighed');
    }
    return kind === 'PACKAGE' ? t('diary.size.wholePackage') : capitalised(texts.pieceWord(kind, 1));
  };
  return (
    <View accessibilityRole="radiogroup" style={styles.tiles}>
      {ROWS.map((kinds) => (
        <View key={kinds[0]} style={styles.row}>
          {kinds.map((kind) => (
            <TouchableRipple key={kind} testID={`kind-${kind}`} borderless accessibilityRole="radio" aria-checked={chosen === kind}
              onPress={() => onChoose(kind)}
              style={[styles.tile, chosen === kind ?
                {backgroundColor: colors.secondaryContainer, borderColor: colors.primary} : {borderColor: colors.outlineVariant}]}>
              <View style={styles.content}>
                <PortionPicture kind={kind} size={56} />
                <Text variant="labelLarge" style={styles.text}>{titleOf(kind)}</Text>
                <Text variant="bodySmall" style={[styles.text, {color: colors.onSurfaceVariant}]}>{t(EXAMPLES[kind])}</Text>
              </View>
            </TouchableRipple>
          ))}
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  tiles: {gap: 8},
  row: {flexDirection: 'row', gap: 8},
  tile: {flex: 1, borderWidth: 1, borderRadius: 16},
  content: {alignItems: 'center', gap: 4, paddingVertical: 10, paddingHorizontal: 4},
  text: {textAlign: 'center'},
});
