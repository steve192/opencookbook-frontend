import {useTranslation} from 'react-i18next';
import {useCreateHouseholdInviteMutation} from '../../api/endpoints/households';
import {Household} from '../../api/types/households';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {shareLink} from '../../helper/shareLink';

/**
 * Inviting somebody to a household: creates a link and hands it to the system to share.
 *
 * @param {Household} household where to
 * @return {object} what invites, and whether a link is being created
 */
export const useInviteToHousehold = (household: Pick<Household, 'id' | 'name'>) => {
  const {t} = useTranslation('translation');
  const [createHouseholdInvite, {isLoading: inviting}] = useCreateHouseholdInviteMutation();

  const invite = () => {
    createHouseholdInvite(household.id).unwrap()
        .then(({link}) => shareLink(household.name, link))
        .catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error, 'screens.households.saveFailed'))}));
  };

  return {invite, inviting};
};
