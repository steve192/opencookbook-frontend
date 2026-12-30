import React from 'react';
import {Trans, useTranslation} from 'react-i18next';
import {StyleSheet, Text as RNText} from 'react-native';
import {Chip} from 'react-native-paper';
import {FoodUnit, UsualPortion} from '../../api/types/diary';
import {pieceOf} from '../../helper/diary/portionSizes';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useIsOnline} from '../../offline/useIsOnline';
import {useAppTheme} from '../../styles/CentralStyles';
import {HintText} from '../QuestionSection';

const EATEN = {GRAM: 'diary.size.eatenOtherwiseByWeight', MILLILITRE: 'diary.size.eatenOtherwiseByVolume'} as const;
const USED = {GRAM: 'diary.size.usedOtherwiseByWeight', MILLILITRE: 'diary.size.usedOtherwiseByVolume'} as const;

interface Props {
  portion: UsualPortion | null | undefined;
  unit: FoodUnit;
  /** While cooking, where nobody eats it yet. */
  cooking?: boolean;
  onPress: () => void;
}

// Leads to the size of a piece: to say one, or another.
export const PortionSizeLink = ({portion, unit, cooking, onPress}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const online = useIsOnline();
  const piece = pieceOf(portion);
  if (!piece) {
    return <Chip testID='add-size' compact mode="outlined" disabled={!online} style={styles.add} onPress={onPress}>{t('diary.size.add')}</Chip>;
  }
  return (
    <HintText>
      <Trans t={t} i18nKey={(cooking ? USED : EATEN)[unit]} values={{piece: texts.pieceWord(piece.kind, 1)}} components={{
        change: <RNText testID='change-size' accessibilityRole="link" accessibilityState={{disabled: !online}}
          onPress={online ? onPress : undefined}
          style={{color: online ? colors.primaryText : colors.onSurfaceVariant, textDecorationLine: online ? 'underline' : 'none'}} />,
      }} />
    </HintText>
  );
};

const styles = StyleSheet.create({
  add: {alignSelf: 'flex-start'},
});
