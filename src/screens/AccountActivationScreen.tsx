import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect} from 'react';
import {useTranslation} from 'react-i18next';
import {toApiError} from '../api/ApiError';
import {useActivateAccountMutation} from '../api/endpoints/account';
import {hasStoredSignIn} from '../api/session';
import {SuccessErrorBanner} from '../components/SuccessErrorBanner';
import {errorMessageKey} from '../helper/apiErrorMessage';
import {BaseNavigatorProps} from '../navigation/NavigationRoutes';
import {login} from '../redux/features/authSlice';
import {useAppDispatch} from '../redux/hooks';
import {LoginBackdrop} from './LoginScreen/LoginBackdrop';

const LINK_INVALID = 'ACTIVATION_LINK_INVALID';

const isLinkInvalid = (error: unknown) => !!error && toApiError(error).code === LINK_INVALID;

type Props = NativeStackScreenProps<BaseNavigatorProps, 'AccountActivationScreen'>;
export const AccountActivationScreen = (props: Props) => {
  const {t} = useTranslation('translation');
  const activationId = props.route.params?.activationId;
  const dispatch = useAppDispatch();
  const [activateAccount, {error, isSuccess}] = useActivateAccountMutation();

  const activate = async (id: string) => {
    const {error: failure} = await activateAccount(id);
    // A deep link can mount this screen twice, and the second one finds the link spent by the first.
    if (!failure || (isLinkInvalid(failure) && await hasStoredSignIn())) {
      dispatch(login());
      props.navigation.navigate('default');
    }
  };

  useEffect(() => {
    if (!activationId) {
      return;
    }
    const activationTimer = setTimeout(() => activate(activationId), 1000);
    return () => clearTimeout(activationTimer);
  }, [activationId]);

  const failure = activationId ? error : {code: LINK_INVALID, retryable: false};

  return (
    <LoginBackdrop>
      <SuccessErrorBanner
        error={!!failure}
        success={isSuccess}
        pending={!failure && !isSuccess}
        pendingContent={t('screens.accountActivationScreen.processing')}
        errorContent={t(errorMessageKey(failure))}
        successContent={t('screens.accountActivationScreen.success')}
        onRetry={activationId && !isLinkInvalid(error) ? () => activate(activationId) : undefined}
      />
    </LoginBackdrop>
  );
};
