import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {useTranslation} from 'react-i18next';
import {IconButton} from 'react-native-paper';
import {useForgetStapleMutation, useGetStaplesQuery} from '../../api/endpoints/shopping';
import {Staple} from '../../api/types/shopping';
import {ListGroup} from '../../components/ListGroup';
import {ListRow} from '../../components/ListRow';
import {PageFrame} from '../../components/PageFrame';
import {QueryFallback} from '../../components/QueryFallback';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {useIsOnline} from '../../offline/useIsOnline';

type Props = NativeStackScreenProps<MainNavigationProps, 'StaplesScreen'>;

// What the imports learned you keep at home, each of which can be offered ticked again.
export const StaplesScreen = (_props: Props) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const {data: staples, error: loadError, refetch} = useGetStaplesQuery();
  const [forgetStaple] = useForgetStapleMutation();

  const forget = (staple: Staple) => {
    forgetStaple(staple.id).unwrap()
        .catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
  };

  if (!staples) {
    return <QueryFallback error={loadError} onRetry={refetch} />;
  }

  return (
    <PageFrame grouped>
      <ListGroup footer={staples.length === 0 ? t('screens.shopping.noStaples') : t('screens.shopping.staplesSubtitle')}>
        {staples.map((staple) => (
          <ListRow key={staple.id} icon="home-outline" title={staple.name}
            right={<IconButton icon="close" accessibilityLabel={t('screens.shopping.forgetStaple')} disabled={!online}
              onPress={() => forget(staple)} />} />
        ))}
      </ListGroup>
    </PageFrame>
  );
};
