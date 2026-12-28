import {BottomTabScreenProps} from '@react-navigation/bottom-tabs';
import {CompositeScreenProps} from '@react-navigation/native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect} from 'react';
import {useTranslation} from 'react-i18next';
import {useGetUserInfoQuery} from '../../api/endpoints/account';
import {InitialsAvatar} from '../../components/InitialsAvatar';
import {ListGroup} from '../../components/ListGroup';
import {ListRow} from '../../components/ListRow';
import {PageFrame} from '../../components/PageFrame';
import {useFoodDiary} from '../../helper/diary/useFoodDiary';
import {useShoppingSettings} from '../../helper/shopping/useShoppingSettings';
import {useInstanceFeatures} from '../../helper/useInstanceFeatures';
import {shownLanguage} from '../../i18n/languages';
import {setAppbarOptions} from '../../navigation/appbarOptions';
import {BaseNavigatorProps, MainNavigationProps, OverviewNavigationProps} from '../../navigation/NavigationRoutes';
import {OfflineDataRow} from '../../offline/OfflineDataRow';
import {PwaIosInstructionsDialog} from '../../pwa/PwaIosInstructionsDialog';
import {useInstallApp} from '../../pwa/useInstallApp';
import {useAppSelector} from '../../redux/hooks';
import {SignOutRow} from '../settings/SignOutRow';
import {HouseholdGroup} from './HouseholdGroup';
import {ToolStrip} from './ToolStrip';

type Props =
    CompositeScreenProps<
        BottomTabScreenProps<OverviewNavigationProps, 'MoreScreen'>,
        CompositeScreenProps<
            NativeStackScreenProps<MainNavigationProps, 'OverviewScreen'>,
            NativeStackScreenProps<BaseNavigatorProps, 'default'>
        >
    >;

type SettingsRoute =
  'AccountSettingsScreen' | 'AppearanceSettingsScreen' | 'ShoppingSettingsScreen' | 'ImportSettingsScreen' |
  'ApiKeysScreen' | 'AboutScreen' | 'DiarySettingsScreen';

// The last tab: everything that is not about recipes, the week or shopping.
export const MoreScreen = ({navigation}: Props) => {
  const {t, i18n} = useTranslation('translation');
  const {householdsEnabled, apiKeysEnabled} = useInstanceFeatures();
  const {data: userInfo} = useGetUserInfoQuery();
  const {provider} = useShoppingSettings();
  const diary = useFoodDiary();
  const theme = useAppSelector((state) => state.settings.theme);
  const installApp = useInstallApp();
  const email = userInfo?.email ?? '';
  const name = userInfo?.displayName || email;

  useEffect(() => {
    const applyHeaderOptions = () => setAppbarOptions(navigation.getParent(), {
      title: t('screens.more.screenTitle'),
      // Clearing both sides: the recipe list leaves a back action in the
      // shared header when it is showing a group, and it belongs to that tab.
      leading: undefined,
      actions: undefined,
    });
    // Also on mount: choosing Bring removes the shopping tab, which mounts this screen anew while focused.
    if (navigation.isFocused()) {
      applyHeaderOptions();
    }
    return navigation.addListener('focus', applyHeaderOptions);
  }, [navigation, t]);

  const open = (route: SettingsRoute) => () => navigation.navigate(route);
  const providerNames = {COOKPAL: t('screens.shopping.provider.cookpalShort'), BRING: t('screens.shopping.provider.bring')};
  const themeName = t(theme === 'system' ? 'screens.settings.systemShort' : `screens.settings.${theme}`);

  return (
    <PageFrame grouped>
      <ListGroup>
        <ListRow opensPage title={name || t('screens.settings.account')} description={name === email ? undefined : email}
          left={<InitialsAvatar name={name} size={48} />}
          onPress={open('AccountSettingsScreen')} />
      </ListGroup>
      {householdsEnabled &&
        <HouseholdGroup onOpen={(householdId) => navigation.navigate('HouseholdScreen', {householdId})} />}
      <ToolStrip
        onShowAll={() => navigation.navigate('ToolsOverviewScreen')}
        onOpen={(slug) => navigation.navigate('ToolScreen', {slug})} />
      <ListGroup title={t('screens.settings.screenTitle')}>
        <ListRow opensPage icon="palette-outline" title={t('screens.settings.appearanceAndLanguage')}
          value={`${themeName} · ${t('languageName', {lng: shownLanguage(i18n)})}`}
          onPress={open('AppearanceSettingsScreen')} />
        <ListRow opensPage icon="cart-outline" title={t('screens.shopping.provider.setting')}
          value={provider ? providerNames[provider] : undefined}
          onPress={open('ShoppingSettingsScreen')} />
        {diary.offered &&
          <ListRow opensPage icon="notebook-outline" title={t('diary.title')} value={t(diary.on ? 'diary.settings.on' : 'diary.settings.off')}
            onPress={open('DiarySettingsScreen')} />}
        <ListRow opensPage icon="book-arrow-down-outline" title={t('screens.settings.importing')}
          onPress={open('ImportSettingsScreen')} />
        <OfflineDataRow />
        {apiKeysEnabled &&
          <ListRow opensPage icon="key-variant" title={t('screens.apiKeys.title')} onPress={open('ApiKeysScreen')} />}
      </ListGroup>
      <ListGroup>
        {installApp.prompt.canInstall &&
          <ListRow icon="download" title={t('pwa.install.installButton')} description={t('pwa.install.body')}
            onPress={installApp.install} />}
        <ListRow opensPage icon="information-outline" title={t('screens.settings.about')} onPress={open('AboutScreen')} />
        <SignOutRow />
      </ListGroup>
      <PwaIosInstructionsDialog visible={installApp.iosStepsShown} onDismiss={installApp.hideIosSteps} />
    </PageFrame>
  );
};
