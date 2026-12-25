import {useGetHouseholdsQuery} from '../../api/endpoints/households';
import {Household} from '../../api/types/households';
import {useInstanceFeatures} from '../../helper/useInstanceFeatures';

const NONE: Household[] = [];

/**
 * The signed in account's households. Empty without households.
 *
 * @return {object} the list, whether it is known at all, and what reading it failed with
 */
export const useHouseholds = () => {
  const {householdsEnabled} = useInstanceFeatures();
  const {data, error, refetch} = useGetHouseholdsQuery(undefined, {skip: !householdsEnabled});
  return {households: data ?? NONE, known: data !== undefined, error, refetch};
};
