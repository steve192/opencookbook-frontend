import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {
  useDeleteAccountMutation, useGetUserInfoQuery, useRequestPasswordResetMutation, useSetDisplayNameMutation,
} from '../../api/endpoints/account';
import {useGetDonatedScansQuery} from '../../api/endpoints/scan';
import {InitialsAvatar} from '../../components/InitialsAvatar';
import {ListGroup} from '../../components/ListGroup';
import {ListRow} from '../../components/ListRow';
import {PageFrame} from '../../components/PageFrame';
import {QueryFallback} from '../../components/QueryFallback';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {DISPLAY_NAME_MAX_LENGTH} from '../../helper/nameLimits';
import {PromptUtil} from '../../helper/Prompt';
import {TextPromptUtil} from '../../helper/TextPrompt';
import {useInstanceFeatures} from '../../helper/useInstanceFeatures';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {useIsOnline} from '../../offline/useIsOnline';
import {logout} from '../../redux/features/authSlice';
import {selectServerAtMost} from '../../redux/features/serverApiLevelSlice';
import {useAppDispatch, useAppSelector} from '../../redux/hooks';
import {SignOutRow} from './SignOutRow';

type Props = NativeStackScreenProps<MainNavigationProps, 'AccountSettingsScreen'>;

export const AccountSettingsScreen = (_props: Props) => {
  const dispatch = useAppDispatch();
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const {data: userInfo, error: loadError, refetch} = useGetUserInfoQuery();
  const emailAddress = userInfo?.email ?? '';
  const savedDisplayName = userInfo?.displayName ?? '';
  const shownName = savedDisplayName || emailAddress;
  const [saveDisplayNameOf, {isLoading: savingDisplayName}] = useSetDisplayNameMutation();
  const [requestPasswordReset, {isLoading: passwordResetPending}] = useRequestPasswordResetMutation();
  const [deleteAccount] = useDeleteAccountMutation();
  const {ocrImportEnabled} = useInstanceFeatures();
  const cannotKeepScans = useAppSelector(selectServerAtMost(3));
  const {data: donatedScans} = useGetDonatedScansQuery(undefined,
      {skip: !ocrImportEnabled || cannotKeepScans, refetchOnMountOrArgChange: true});

  const saveDisplayName = (name: string) => {
    if (name === savedDisplayName) {
      return;
    }
    saveDisplayNameOf(name).unwrap()
        .then(() => SnackbarUtil.show({message: t('screens.settings.displayNameSaved')}))
        .catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
  };

  const onChangeDisplayNamePress = () => {
    TextPromptUtil.show({
      title: t('screens.settings.displayName'),
      message: t('screens.settings.displayNameExplanation'),
      label: t('screens.settings.displayName'),
      initialValue: savedDisplayName,
      maxLength: DISPLAY_NAME_MAX_LENGTH,
      optional: true,
      confirm: t('common.save'),
      cancel: t('common.cancel'),
      onConfirm: saveDisplayName,
    });
  };

  // Reuses the reset flow rather than adding a second way to set a password: the user proves
  // they own the mailbox, and the app never handles the old or the new password itself.
  const sendPasswordResetLink = () => {
    requestPasswordReset(emailAddress).unwrap()
        .then(() => SnackbarUtil.show({message: t('screens.settings.changePasswordSent')}))
        .catch((error) => SnackbarUtil.show(
            {message: t(errorMessageKey(error, 'errors.mailFailed'))}));
  };

  const onChangePasswordPress = () => {
    PromptUtil.show({
      title: t('screens.settings.changePasswordTitle'),
      message: t('screens.settings.changePasswordMessage', {email: emailAddress}),
      confirm: t('common.ok'),
      onConfirm: sendPasswordResetLink,
      cancel: t('common.cancel'),
    });
  };

  const onDeleteAccountPress = () => {
    PromptUtil.show({
      title: t('screens.settings.deleteAccount'),
      message: t('screens.settings.deleteAccountConfirmationQuestion'),
      destructive: true,
      choice: donatedScans?.canOutliveAccount ? t('screens.settings.keepDonatedScans') : undefined,
      confirm: t('common.delete'),
      onConfirm: (keepDonatedScans) => {
        // Signed out only once the account is actually gone: doing it first left somebody at
        // the login screen believing a request that had failed.
        deleteAccount({keepDonatedScans}).unwrap()
            .then(() => dispatch(logout()))
            .catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
      },
      cancel: t('common.cancel'),
    });
  };

  if (!userInfo) {
    return <QueryFallback error={loadError} onRetry={refetch} />;
  }

  return (
    <PageFrame grouped>
      <View style={styles.header}>
        <InitialsAvatar name={shownName} size={88} />
        <Text variant="titleLarge">{shownName}</Text>
      </View>
      <ListGroup title={t('screens.settings.profile')} footer={t('screens.settings.displayNameExplanation')}>
        <ListRow icon="account-outline" title={t('screens.settings.displayName')}
          value={savedDisplayName || t('screens.settings.noDisplayName')}
          disabled={!online || savingDisplayName}
          onPress={onChangeDisplayNamePress} />
        <ListRow icon="email-outline" title={t('common.email')} description={emailAddress} />
      </ListGroup>
      <ListGroup title={t('screens.settings.security')}>
        <ListRow icon="lock-reset" title={t('screens.settings.changePassword')}
          // Without an address there is nothing to send the link to
          disabled={!online || passwordResetPending || emailAddress.length === 0}
          onPress={onChangePasswordPress} />
        <SignOutRow />
      </ListGroup>
      <ListGroup footer={t('screens.settings.deleteAccountExplanation')}>
        <ListRow tone="destructive" icon="delete-outline" title={t('screens.settings.deleteAccount')}
          disabled={!online}
          onPress={onDeleteAccountPress} />
      </ListGroup>
    </PageFrame>
  );
};

const styles = StyleSheet.create({
  header: {alignItems: 'center', gap: 8},
});
