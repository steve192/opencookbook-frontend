import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Text} from 'react-native-paper';
import {Dish} from '../../api/types/diary';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useIsOnline} from '../../offline/useIsOnline';
import {useAppTheme} from '../../styles/CentralStyles';
import {dishWeightText} from './DishWeight';

interface Props {
  dish: Dish;
  onWeigh: () => void;
  /** Where weighing is what it is about. */
  prominent?: boolean;
}

// How heavy a dish is, as far as that is known, and the way to weigh it.
export const DishWeightRow = ({dish, onWeigh, prominent}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const online = useIsOnline();
  const weighed = dish.pots.some(({source}) => source === 'WEIGHED');
  return (
    <View style={[styles.row, !prominent && [styles.box, {borderColor: colors.outlineVariant}]]}>
      <Text variant="bodyMedium" style={styles.text}>{dishWeightText(t, texts, dish)}</Text>
      <Button compact={!prominent} mode={prominent ? 'contained-tonal' : 'text'} icon={prominent ? 'scale' : undefined}
        testID='weigh-dish' disabled={!online} onPress={onWeigh}>
        {t(weighed ? 'common.change' : 'diary.portion.weighIt')}
      </Button>
    </View>
  );
};

const styles = StyleSheet.create({
  row: {flexDirection: 'row', alignItems: 'center', gap: 8},
  box: {borderWidth: 1, borderRadius: 12, paddingLeft: 14, paddingRight: 6, paddingVertical: 6},
  text: {flex: 1},
});
