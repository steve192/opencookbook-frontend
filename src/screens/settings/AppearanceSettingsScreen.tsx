import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {useTranslation} from 'react-i18next';
import {useDispatch, useSelector} from 'react-redux';
import {ListGroup} from '../../components/ListGroup';
import {RadioListRow} from '../../components/ListRow';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {APP_LANGUAGES, AppLanguage} from '../../i18n/languages';
import {useLanguageSetting} from '../../i18n/useLanguageSetting';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {changeTheme} from '../../redux/features/settingsSlice';
import {RootState} from '../../redux/store';
import {PageFrame} from '../../components/PageFrame';

type Props = NativeStackScreenProps<MainNavigationProps, 'AppearanceSettingsScreen'>;

const THEMES = ['system', 'light', 'dark'] as const;

export const AppearanceSettingsScreen = (_props: Props) => {
  const {t} = useTranslation('translation');
  const dispatch = useDispatch();
  const selectedTheme = useSelector((state: RootState) => state.settings.theme);
  const language = useLanguageSetting();

  const chooseLanguage = (chosen: AppLanguage | null) => () => {
    language.choose(chosen).catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
  };

  return (
    <PageFrame grouped>
      <ListGroup radio title={t('screens.settings.theme')}>
        {THEMES.map((theme) => (
          <RadioListRow key={theme} title={t(`screens.settings.${theme}`)} checked={theme === selectedTheme}
            onPress={() => dispatch(changeTheme(theme))} />
        ))}
      </ListGroup>
      <ListGroup radio title={t('screens.settings.language')}>
        <RadioListRow title={t('screens.settings.deviceLanguage')} checked={language.chosen === null}
          disabled={!language.changeable} onPress={chooseLanguage(null)} />
        {APP_LANGUAGES.map((appLanguage) => (
          // Each language named in itself, so it can be found from any other
          <RadioListRow key={appLanguage} title={t('languageName', {lng: appLanguage})}
            checked={language.chosen === appLanguage}
            disabled={!language.changeable} onPress={chooseLanguage(appLanguage)} />
        ))}
      </ListGroup>
    </PageFrame>
  );
};
