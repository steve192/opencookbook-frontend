import {useState} from 'react';
import {useGetUserInfoQuery} from '../../api/endpoints/account';
import {hasFeature} from '../../helper/diary/useFoodDiary';
import {useIsOnline} from '../../offline/useIsOnline';

/** In the order they are asked. */
export type OnboardingQuestion = 'name' | 'startPage' | 'diary' | 'target';

const next = {startPage: 'diary', diary: 'target', target: 'none'} as const;

/**
 * What is still to be asked before the app opens. Unreachable counts as nothing, so an offline start is not held at a
 * question it cannot get past. Whether somebody is asked about the food diary is decided once at the start, so the
 * question never gets in the way later on.
 *
 * @return {object} the open question, "none" or, during the first load, undefined; and how to say it was answered
 */
export const useOnboarding = () => {
  // Not isLoading: it turns true again while a failed load is retried, whereas the error stays until a load succeeds.
  const {data, error} = useGetUserInfoQuery();
  const online = useIsOnline();
  // Of the diary's questions. The start page is only asked of somebody new.
  const [asked, setAsked] = useState<Exclude<OnboardingQuestion, 'name'> | 'none'>();

  if (asked === undefined && (data || error)) {
    const asksForDiary = online && hasFeature(data, 'FOOD_DIARY') && data?.foodDiary == null;
    const first = data?.onboarded === false ? 'startPage' : 'diary';
    setAsked(asksForDiary ? first : 'none');
  } else if (!online && asked !== undefined && asked !== 'none') {
    setAsked('none');
  }

  const answered = (question: OnboardingQuestion, goesOn = true) => {
    if (question !== 'name') {
      setAsked(goesOn ? next[question] : 'none');
    }
  };

  const open = (): OnboardingQuestion | 'none' | undefined => {
    if (data) {
      return data.onboarded === false ? 'name' : asked;
    }
    return error ? 'none' : undefined;
  };
  return {question: open(), answered};
};
