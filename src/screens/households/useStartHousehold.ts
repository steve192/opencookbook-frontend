import {useTranslation} from 'react-i18next';
import {useGetUserInfoQuery} from '../../api/endpoints/account';
import {useCreateHouseholdMutation} from '../../api/endpoints/households';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {HOUSEHOLD_NAME_MAX_LENGTH} from '../../helper/nameLimits';
import {TextPromptUtil} from '../../helper/TextPrompt';

/**
 * Starting a household: asks for its name, then creates it.
 *
 * @param {Function} onStarted called with the id of the new household
 * @return {object} what starts one, and whether one is being created
 */
export const useStartHousehold = (onStarted: (householdId: string) => void) => {
  const {t} = useTranslation('translation');
  const {data: userInfo} = useGetUserInfoQuery();
  const [createHousehold, {isLoading: starting}] = useCreateHouseholdMutation();

  const createNamed = (name: string) => {
    createHousehold({name, shareRecipes: true}).unwrap()
        .then((household) => onStarted(household.id))
        .catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error, 'screens.households.saveFailed'))}));
  };

  const start = () => {
    // Only suggested when there is a display name to build it from.
    const chosenName = userInfo?.displayName?.trim();
    TextPromptUtil.show({
      title: t('screens.households.createTitle'),
      message: t('screens.households.createMessage'),
      label: t('screens.households.nameLabel'),
      initialValue: chosenName ? t('screens.households.defaultName', {name: chosenName}) : '',
      maxLength: HOUSEHOLD_NAME_MAX_LENGTH,
      confirm: t('common.create'),
      cancel: t('common.cancel'),
      onConfirm: createNamed,
    });
  };

  return {start, starting};
};
