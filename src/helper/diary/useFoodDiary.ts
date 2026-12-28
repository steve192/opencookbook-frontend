import {useGetUserInfoQuery} from '../../api/endpoints/account';
import {Feature, UserInfo} from '../../api/types/account';

export const hasFeature = (userInfo: UserInfo | undefined, feature: Feature): boolean =>
  userInfo?.features?.includes(feature) ?? false;

export const keepsFoodDiary = (userInfo: UserInfo | undefined): boolean =>
  hasFeature(userInfo, 'FOOD_DIARY') && userInfo?.foodDiary === true;

/**
 * @return {object} whether this account may use the food diary, whether it does, and whether the app opens with it; nothing
 *   of it shows otherwise
 */
export const useFoodDiary = () => {
  const {data} = useGetUserInfoQuery();
  const on = keepsFoodDiary(data);
  return {offered: hasFeature(data, 'FOOD_DIARY'), on, startsApp: on && data?.startPage === 'DIARY'};
};
