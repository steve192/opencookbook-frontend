import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {useTranslation} from 'react-i18next';
import {RadioButton} from 'react-native-paper';
import {useDispatch, useSelector} from 'react-redux';
import {CustomCard} from '../../components/CustomCard';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {APP_LANGUAGES, AppLanguage} from '../../i18n/languages';
import {useLanguageSetting} from '../../i18n/useLanguageSetting';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {changeTheme} from '../../redux/features/settingsSlice';
import {RootState} from '../../redux/store';
import {PageFrame} from '../../components/PageFrame';
import {SettingsHint} from './SettingsHint';

type Props = NativeStackScreenProps<MainNavigationProps, 'AppearanceSettingsScreen'>;

const THEMES = ['system', 'light', 'dark'] as const;

const DEVICE_LANGUAGE = 'device';

export const AppearanceSettingsScreen = (_props: Props) => {
  const {t} = useTranslation('translation');
  const dispatch = useDispatch();
  const selectedTheme = useSelector((state: RootState) => state.settings.theme);
  const language = useLanguageSetting();

  const failed = (error: unknown) => SnackbarUtil.show({message: t(errorMessageKey(error))});

  return (
    <PageFrame>
      <CustomCard>
        <SettingsHint>{t('screens.settings.theme')}</SettingsHint>
        <RadioButton.Group value={selectedTheme} onValueChange={(value) => dispatch(changeTheme(value as typeof THEMES[number]))}>
          {THEMES.map((theme) => (
            <RadioButton.Item key={theme} value={theme} label={t(`screens.settings.${theme}`)} />
          ))}
        </RadioButton.Group>
      </CustomCard>
      <CustomCard>
        <SettingsHint>{t('screens.settings.language')}</SettingsHint>
        <RadioButton.Group
          value={language.chosen ?? DEVICE_LANGUAGE}
          onValueChange={(value) =>
            language.choose(value === DEVICE_LANGUAGE ? null : value as AppLanguage).catch(failed)}>
          <RadioButton.Item value={DEVICE_LANGUAGE} label={t('screens.settings.deviceLanguage')}
            disabled={!language.changeable} />
          {APP_LANGUAGES.map((appLanguage) => (
            // Each language named in itself, so it can be found from any other
            <RadioButton.Item key={appLanguage} value={appLanguage} label={t('languageName', {lng: appLanguage})}
              disabled={!language.changeable} />
          ))}
        </RadioButton.Group>
      </CustomCard>
    </PageFrame>
  );
};
