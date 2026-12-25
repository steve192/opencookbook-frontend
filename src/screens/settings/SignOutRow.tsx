import React from 'react';
import {useTranslation} from 'react-i18next';
import {ListRow} from '../../components/ListRow';
import {PromptUtil} from '../../helper/Prompt';
import {useAppDispatch} from '../../redux/hooks';
import {signOut} from '../../redux/sessionThunks';

export const SignOutRow = () => {
  const {t} = useTranslation('translation');
  const dispatch = useAppDispatch();
  const confirm = () => PromptUtil.show({
    title: t('screens.settings.logoutTitle'),
    message: t('screens.settings.logoutMessage'),
    confirm: t('common.ok'),
    onConfirm: () => dispatch(signOut()),
    cancel: t('common.cancel'),
  });
  return <ListRow icon="logout" title={t('screens.settings.logout')} onPress={confirm} />;
};
