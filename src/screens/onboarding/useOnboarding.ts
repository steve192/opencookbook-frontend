import {useGetUserInfoQuery} from '../../api/endpoints/account';

/**
 * Whether the signed in account has been through the first-run screen. Unreachable counts as yes,
 * so an offline start is not held at a screen it cannot get past.
 *
 * @return {boolean | undefined} the answer, undefined only during the first load
 */
export const useOnboarding = (): boolean | undefined => {
  // Not isLoading: it turns true again while a failed load is retried, whereas the error stays until a load succeeds.
  const {data, error} = useGetUserInfoQuery();
  if (data) {
    return data.onboarded !== false;
  }
  return error ? true : undefined;
};
