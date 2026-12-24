import {useSetLanguageMutation} from '../api/endpoints/account';
import {useIsOnline} from '../offline/useIsOnline';
import {selectServerAtMost} from '../redux/features/serverApiLevelSlice';
import {languageChosen} from '../redux/features/settingsSlice';
import {useAppDispatch, useAppSelector} from '../redux/hooks';
import {AppLanguage} from './languages';
import {appLanguageFor} from './locale';

/**
 * The language setting. It is the account's: it changes only once the server took it, like the other account settings.
 * A server without account languages leaves it to the device.
 *
 * @return {object} the chosen language, null while following the device; whether it can be changed now; and a way
 *     to change it, which rejects when the server could not be told
 */
export const useLanguageSetting = () => {
  const dispatch = useAppDispatch();
  const chosen = useAppSelector((state) => state.settings.language);
  const online = useIsOnline();
  const [setLanguage, {isLoading: saving}] = useSetLanguageMutation();
  const onAccount = !useAppSelector(selectServerAtMost(2));

  const choose = async (language: AppLanguage | null) => {
    if (onAccount) {
      await setLanguage(appLanguageFor(language)).unwrap();
    }
    dispatch(languageChosen(language));
  };
  return {chosen, changeable: !onAccount || (online && !saving), choose};
};
