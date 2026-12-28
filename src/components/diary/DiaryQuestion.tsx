import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Avatar, Button, Icon, Surface, Text} from 'react-native-paper';
import {useSetFoodDiaryMutation} from '../../api/endpoints/account';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import CentralStyles, {useAppTheme} from '../../styles/CentralStyles';
import {PageFrame} from '../PageFrame';
import {ScreenFooter} from '../ScreenFooter';

interface Props {
  /** Called once the server knows the answer. */
  onAnswered: (wantsDiary: boolean) => void;
}

const REASONS = [
  {icon: 'barcode-scan', text: 'diary.question.scan'},
  {icon: 'chart-line', text: 'diary.question.statistics'},
  {icon: 'lock-outline', text: 'diary.question.onlyYou'},
] as const;

// Asks whether somebody wants a food diary. Agreeing is the consent to store what they eat.
export const DiaryQuestion = ({onAnswered}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const [setFoodDiary, {isLoading: saving}] = useSetFoodDiaryMutation();
  const answer = (wanted: boolean) => () => {
    setFoodDiary(wanted).unwrap()
        .then(() => onAnswered(wanted))
        .catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
  };
  return (
    <Surface style={CentralStyles.screen}>
      <PageFrame>
        <Avatar.Icon icon="notebook-outline" size={80} color={colors.onPrimary} style={styles.icon} />
        <Text variant="headlineSmall" accessibilityRole="header" style={styles.title}>{t('diary.question.title')}</Text>
        <Text variant="bodyLarge" style={styles.title}>{t('diary.question.intro')}</Text>
        <View style={styles.reasons}>
          {REASONS.map(({icon, text}) => (
            <View key={icon} style={styles.reason}>
              <Icon source={icon} size={24} color={colors.primary} />
              <Text variant="bodyLarge" style={styles.reasonText}>{t(text)}</Text>
            </View>
          ))}
        </View>
        <Text variant="bodyMedium">{t('diary.question.consent')}</Text>
        <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{t('diary.question.later')}</Text>
      </PageFrame>
      <ScreenFooter>
        <Button testID='diary-no' disabled={saving} onPress={answer(false)}>{t('diary.question.notNow')}</Button>
        <Button testID='diary-yes' mode="contained" loading={saving} disabled={saving} onPress={answer(true)}>
          {t('diary.question.agree')}
        </Button>
      </ScreenFooter>
    </Surface>
  );
};

const styles = StyleSheet.create({
  icon: {alignSelf: 'center'},
  title: {textAlign: 'center'},
  reasons: {gap: 14},
  reason: {flexDirection: 'row', alignItems: 'center', gap: 14},
  reasonText: {flex: 1},
});
