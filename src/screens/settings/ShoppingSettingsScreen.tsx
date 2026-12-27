import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {useTranslation} from 'react-i18next';
import {ListGroup} from '../../components/ListGroup';
import {ListRow, RadioListRow, SwitchListRow} from '../../components/ListRow';
import {ShoppingProvider} from '../../api/types/shopping';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {useShoppingSettings} from '../../helper/shopping/useShoppingSettings';
import {useIsOnline} from '../../offline/useIsOnline';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {PageFrame} from '../../components/PageFrame';
import {QueryFallback} from '../../components/QueryFallback';

type Props = NativeStackScreenProps<MainNavigationProps, 'ShoppingSettingsScreen'>;

export const ShoppingSettingsScreen = (props: Props) => {
  const {t} = useTranslation('translation');
  const shopping = useShoppingSettings();
  const online = useIsOnline();

  const failed = (error: unknown) => SnackbarUtil.show({message: t(errorMessageKey(error))});

  const choose = (provider: ShoppingProvider) => () => {
    shopping.chooseProvider(provider).catch(failed);
  };

  if (shopping.provider === undefined) {
    return <QueryFallback error={shopping.error} onRetry={shopping.reload} />;
  }

  return (
    <PageFrame grouped>
      <ListGroup radio title={t('screens.shopping.provider.setting')}
        footer={t('screens.shopping.provider.settingExplanation')}>
        <RadioListRow title={t('screens.shopping.provider.cookpal')}
          description={t('screens.shopping.provider.cookpalDescription')}
          checked={shopping.provider === 'COOKPAL'} disabled={!online} onPress={choose('COOKPAL')} />
        <RadioListRow title={t('screens.shopping.provider.bring')}
          description={t('screens.shopping.provider.bringDescription')}
          checked={shopping.provider === 'BRING'} disabled={!online} onPress={choose('BRING')} />
      </ListGroup>
      <ListGroup footer={t('screens.shopping.suggestions.settingExplanation')}>
        <SwitchListRow icon="lightbulb-outline" title={t('screens.shopping.suggestions.setting')}
          value={shopping.suggestions}
          disabled={!online}
          onChange={(shown) => shopping.showSuggestions(shown).catch(failed)} />
      </ListGroup>
      <ListGroup>
        <ListRow opensPage icon="calendar-sync-outline" title={t('screens.shopping.regulars.title')}
          description={t('screens.shopping.regulars.subtitle')}
          onPress={() => props.navigation.navigate('RegularsScreen')} />
        <ListRow opensPage icon="home-outline" title={t('screens.shopping.staplesTitle')}
          description={t('screens.shopping.staplesSubtitle')}
          onPress={() => props.navigation.navigate('StaplesScreen')} />
      </ListGroup>
    </PageFrame>
  );
};
