import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {IconButton} from 'react-native-paper';
import {useGetApiKeysQuery, useRevokeApiKeyMutation} from '../../api/endpoints/account';
import {ApiKey, IssuedApiKey} from '../../api/types/account';
import {ListGroup} from '../../components/ListGroup';
import {ListRow} from '../../components/ListRow';
import {QueryFallback} from '../../components/QueryFallback';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {scopeLabelKey} from '../../helper/apiScopes';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {PromptUtil} from '../../helper/Prompt';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {useIsOnline} from '../../offline/useIsOnline';
import {ApiKeyCreateDialog} from './ApiKeyCreateDialog';
import {ApiKeyCreatedDialog} from './ApiKeyCreatedDialog';
import {PageFrame} from '../../components/PageFrame';
import {shownLanguage} from '../../i18n/languages';

type Props = NativeStackScreenProps<MainNavigationProps, 'ApiKeysScreen'>;

export const ApiKeysScreen = (props: Props) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const {data: keys, error, refetch} = useGetApiKeysQuery();
  const [revokeApiKey] = useRevokeApiKeyMutation();
  const [creating, setCreating] = useState(false);
  const [issued, setIssued] = useState<IssuedApiKey>();

  const revoke = (key: ApiKey) => PromptUtil.show({
    title: t('screens.apiKeys.revokeTitle'),
    message: t('screens.apiKeys.revokeMessage', {name: key.name}),
    destructive: true,
    confirm: t('screens.apiKeys.revoke'),
    cancel: t('common.cancel'),
    onConfirm: () => {
      revokeApiKey(key.id).unwrap()
          .catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
    },
  });

  const onCreated = (key: IssuedApiKey) => {
    setCreating(false);
    setIssued(key);
  };

  if (!keys) {
    return <QueryFallback error={error} onRetry={refetch} />;
  }

  return (
    <PageFrame grouped>
      <ListGroup footer={t('screens.apiKeys.explanation')}>
        {keys.length === 0 && <ListRow icon="key-variant" title={t('screens.apiKeys.empty')} />}
        {keys.map((key) => <ApiKeyRow key={key.id} apiKey={key} canRevoke={online} onRevoke={() => revoke(key)} />)}
        <ListRow tone="accent" icon="plus" title={t('screens.apiKeys.create')} disabled={!online}
          onPress={() => setCreating(true)} />
      </ListGroup>
      {creating && <ApiKeyCreateDialog onDismiss={() => setCreating(false)} onCreated={onCreated} />}
      {issued && <ApiKeyCreatedDialog issued={issued} onDismiss={() => setIssued(undefined)} />}
    </PageFrame>
  );
};

const ApiKeyRow = ({apiKey, canRevoke, onRevoke}: {apiKey: ApiKey, canRevoke: boolean, onRevoke: () => void}) => {
  const {t, i18n} = useTranslation('translation');
  const locale = shownLanguage(i18n);
  const lines = [
    `${apiKey.displayPrefix}…`,
    apiKey.scopes.map((scope) => t(scopeLabelKey(scope))).join(' · '),
    t('screens.apiKeys.created', {date: new Date(apiKey.createdOn).toLocaleDateString(locale)}),
    apiKey.lastUsedAt ?
      t('screens.apiKeys.lastUsed', {date: new Date(apiKey.lastUsedAt).toLocaleString(locale)}) :
      t('screens.apiKeys.neverUsed'),
  ];

  return (
    <ListRow icon="key-variant" title={apiKey.name} description={lines.join('\n')}
      right={<IconButton icon="delete-outline" accessibilityLabel={t('screens.apiKeys.revokeNamed', {name: apiKey.name})}
        disabled={!canRevoke} onPress={onRevoke} />} />
  );
};
