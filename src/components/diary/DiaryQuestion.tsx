import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Icon, Surface, Text} from 'react-native-paper';
import {useSetFoodDiaryMutation} from '../../api/endpoints/account';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import CentralStyles, {useAppTheme} from '../../styles/CentralStyles';
import {PageFrame} from '../PageFrame';
import {ScreenFooter} from '../ScreenFooter';
import {ShoppingIcon} from '../shopping/ShoppingIcon';
import {ProgressRing} from './ProgressRing';

interface Props {
  /** Called once the server knows the answer. */
  onAnswered: (wantsDiary: boolean) => void;
}

const REASONS = [
  {icon: 'barcode-scan', text: 'diary.question.scan'},
  {icon: 'chart-line', text: 'diary.question.statistics'},
  {icon: 'lock-outline', text: 'diary.question.onlyYou'},
] as const;

// Asks whether somebody wants a food diary. Setting it up is the consent to store what they eat.
export const DiaryQuestion = ({onAnswered}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const quiet = {color: colors.onSurfaceVariant};
  const [setFoodDiary, {isLoading: saving}] = useSetFoodDiaryMutation();
  const answer = (wanted: boolean) => () => {
    setFoodDiary(wanted).unwrap()
        .then(() => onAnswered(wanted))
        .catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
  };
  return (
    <Surface style={[CentralStyles.screen, {backgroundColor: colors.groupedPage}]}>
      <PageFrame grouped>
        <View style={styles.picture}>
          <ProgressRing progress={0.56} size={150}>
            <ShoppingIcon icon="green_salad" aisle="FRUIT_VEG" size={76} />
          </ProgressRing>
        </View>
        <Text variant="headlineSmall" accessibilityRole="header" style={styles.title}>{t('diary.question.title')}</Text>
        <Text variant="bodyLarge" style={[styles.centred, quiet]}>{t('diary.question.intro')}</Text>
        <View style={[styles.reasons, {backgroundColor: colors.groupedCard}]}>
          {REASONS.map(({icon, text}) => (
            <View key={icon} style={styles.reason}>
              <Icon source={icon} size={24} color={colors.primaryText} />
              <Text variant="bodyLarge" style={styles.reasonText}>{t(text)}</Text>
            </View>
          ))}
        </View>
        <Text variant="bodySmall" style={[styles.centred, quiet]}>{t('diary.question.later')}</Text>
      </PageFrame>
      <ScreenFooter stacked>
        {/* Pinned, as nobody may agree to it without having seen it. */}
        <Text variant="bodySmall" style={[styles.centred, quiet]}>{t('diary.question.consent')}</Text>
        <Button testID='diary-yes' mode="contained" loading={saving} disabled={saving} onPress={answer(true)}>
          {t('diary.question.setUp')}
        </Button>
        <Button testID='diary-no' disabled={saving} onPress={answer(false)}>{t('diary.question.notNow')}</Button>
      </ScreenFooter>
    </Surface>
  );
};

const styles = StyleSheet.create({
  picture: {alignItems: 'center', marginTop: 8},
  title: {textAlign: 'center', fontWeight: '600'},
  centred: {textAlign: 'center'},
  reasons: {borderRadius: 16, paddingHorizontal: 16, paddingVertical: 6},
  reason: {flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, paddingVertical: 4},
  reasonText: {flex: 1},
});
