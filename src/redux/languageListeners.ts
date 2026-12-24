import i18n from 'i18next';
import {api} from '../api/api';
import {askServerIn} from '../api/client';
import {accountEndpoints} from '../api/endpoints/account';
import {renewTokens} from '../api/session';
import {isAppLanguage, shownLanguage} from '../i18n/languages';
import {appLanguageFor, wantedLanguage} from '../i18n/locale';
import {labelPageIn} from '../i18n/pageLanguage';
import {logout, selectLoggedIn} from './features/authSlice';
import {selectServerAtMost} from './features/serverApiLevelSlice';
import {accountLanguageAdopted, accountLanguageSeen, languageChosen, settingsSlice} from './features/settingsSlice';
import {startAppListening} from './listenerMiddleware';
import {isRehydrationOf} from './rehydration';

export const registerLanguageListeners = () => {
  startAppListening({
    predicate: (action) =>
      languageChosen.match(action) || accountLanguageAdopted.match(action) || logout.match(action) ||
      isRehydrationOf(action, settingsSlice.name),
    effect: async (action, listenerApi) => {
      const language = wantedLanguage(listenerApi.getState().settings.language);
      askServerIn(language);
      await i18n.changeLanguage(language);
      labelPageIn(shownLanguage(i18n));
      if (!languageChosen.match(action)) {
        return;
      }
      if (selectServerAtMost(2)(listenerApi.getState())) {
        // Such a server takes the account's language from the client's at each renewal.
        await renewTokens().catch(() => undefined);
      }
      listenerApi.dispatch(api.util.invalidateTags(['Ingredient', 'Nutrition']));
    },
  });

  startAppListening({
    matcher: accountEndpoints.getUserInfo.matchFulfilled,
    effect: (action, listenerApi) => {
      const accountLanguage = action.payload.language;
      const {language, seenAccountLanguage} = listenerApi.getState().settings;
      if (!selectLoggedIn(listenerApi.getState()) || !isAppLanguage(accountLanguage) ||
          accountLanguage === seenAccountLanguage) {
        return;
      }
      listenerApi.dispatch(accountLanguageSeen(accountLanguage));
      // Seen for the first time, it was not chosen here: the device keeps its own language.
      if (seenAccountLanguage !== null && accountLanguage !== appLanguageFor(language)) {
        listenerApi.dispatch(accountLanguageAdopted(accountLanguage));
      }
    },
  });
};
