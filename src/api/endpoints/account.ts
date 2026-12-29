import {BaseQueryApi} from '@reduxjs/toolkit/query';
import {AppLanguage} from '../../i18n/languages';
import {OpenSourceSection} from '../../legal/openSourceComponents';
import {serverApiLevelRead} from '../../redux/features/serverApiLevelSlice';
import {api} from '../api';
import {ApiError} from '../ApiError';
import {queryString} from '../queryString';
import {IssuedTokens, readServerApiLevel, storeTokens} from '../session';
import {
  ApiKey, ApiScope, InstanceInfo, IssuedApiKey, ShoppingSettings, SignupRequest, SignupState, StartPage, UserInfo,
} from '../types/account';
import {DiaryMeal} from '../types/diary';

// Tokens and the server's API level are stored before the call resolves, so whatever the caller does next is
// signed in and suits the server. A level that cannot be read leaves the server counted as speaking the app's.
const signedIn = async (result: {data?: unknown, error?: ApiError}, dispatch: BaseQueryApi['dispatch']):
    Promise<{data: void} | {error: ApiError}> => {
  if (result.error) {
    return {error: result.error};
  }
  await storeTokens(result.data as IssuedTokens);
  await readServerApiLevel().then((server) => dispatch(serverApiLevelRead(server)), () => undefined);
  return {data: undefined};
};

const accountApi = api.injectEndpoints({
  endpoints: (builder) => {
    // Every change answers with the account as it now stands, which replaces the cached one; a fetch still on its way
    // would bring the old one back, so it is fetched again.
    const accountChange = <Arg, >(request: (arg: Arg) => {url: string, method: 'PUT' | 'POST', body: unknown}) =>
      builder.mutation<UserInfo, Arg>({
        query: request,
        invalidatesTags: ['UserInfo'],
        onQueryStarted: (_arg, {dispatch, queryFulfilled}) => {
          queryFulfilled.then(({data}) => dispatch(accountApi.util.upsertQueryData('getUserInfo', undefined, data)),
              () => undefined);
        },
      });
    return {
      getUserInfo: builder.query<UserInfo, void>({
        query: () => ({url: '/users/self'}),
        providesTags: ['UserInfo'],
      }),
      getInstanceInfo: builder.query<InstanceInfo, void>({
        query: () => ({url: '/instance', anonymous: true}),
        providesTags: ['InstanceInfo'],
      }),
      signIn: builder.mutation<void, {emailAddress: string, password: string}>({
        queryFn: async (credentials, {dispatch}, _extra, baseQuery) =>
          signedIn(await baseQuery({url: '/users/login', method: 'POST', body: credentials, anonymous: true}),
              dispatch),
      }),
      signInWithGoogle: builder.mutation<void, {idToken: string, invitation?: string}>({
        queryFn: async (request, {dispatch}, _extra, baseQuery) =>
          signedIn(await baseQuery({url: '/users/login/google', method: 'POST', body: request, anonymous: true}),
              dispatch),
      }),
      activateAccount: builder.mutation<void, string>({
        queryFn: async (activationId, {dispatch}, _extra, baseQuery) =>
          signedIn(await baseQuery({url: '/users/activate' + queryString({activationId}), anonymous: true}),
              dispatch),
      }),
      signUp: builder.mutation<{state: SignupState}, SignupRequest>({
        query: (request) => ({url: '/users/signup', method: 'POST', body: request, anonymous: true}),
      }),
      requestPasswordReset: builder.mutation<void, string>({
        query: (emailAddress) => ({url: '/users/requestPasswordReset', method: 'POST', body: {emailAddress},
          anonymous: true}),
      }),
      resetPassword: builder.mutation<void, {passwordResetId: string, newPassword: string}>({
        query: (reset) => ({url: '/users/resetPassword', method: 'POST', body: reset, anonymous: true}),
      }),
      // The name fellow household members see; blank clears it.
      setDisplayName: accountChange((displayName: string) =>
        ({url: '/users/self/displayName', method: 'PUT', body: {displayName}})),
      completeOnboarding: accountChange((displayName: string) =>
        ({url: '/users/self/onboarding', method: 'POST', body: {displayName}})),
      // A setting left out stays as it is.
      setShoppingSettings: accountChange((settings: ShoppingSettings) =>
        ({url: '/users/self/shoppingSettings', method: 'PUT', body: settings})),
      setLanguage: accountChange((language: AppLanguage) =>
        ({url: '/users/self/language', method: 'PUT', body: {language}})),
      setFoodDiary: accountChange((enabled: boolean) =>
        ({url: '/users/self/food-diary', method: 'PUT', body: {enabled}})),
      setStartPage: accountChange((startPage: StartPage) =>
        ({url: '/users/self/start-page', method: 'PUT', body: {startPage}})),
      setHiddenDiaryMeals: accountChange((meals: DiaryMeal[]) =>
        ({url: '/users/self/hidden-diary-meals', method: 'PUT', body: {meals}})),
      deleteAccount: builder.mutation<void, {keepDonatedScans: boolean}>({
        query: (choices) => ({url: '/users/self' + queryString(choices), method: 'DELETE'}),
      }),
      getApiKeys: builder.query<ApiKey[], void>({
        query: () => ({url: '/api-keys'}),
        providesTags: ['ApiKey'],
      }),
      createApiKey: builder.mutation<IssuedApiKey, {name: string, scopes: ApiScope[]}>({
        query: (key) => ({url: '/api-keys', method: 'POST', body: key}),
        invalidatesTags: ['ApiKey'],
      }),
      revokeApiKey: builder.mutation<void, number>({
        query: (id) => ({url: `/api-keys/${id}`, method: 'DELETE'}),
        invalidatesTags: ['ApiKey'],
      }),
      getOpenSourceSections: builder.query<OpenSourceSection[], void>({
        query: () => ({url: '/open-source-components'}),
        transformResponse: (response: {sections: OpenSourceSection[]}) => response.sections,
      }),
    };
  },
});

export const {
  useGetUserInfoQuery,
  useGetInstanceInfoQuery,
  useSignInMutation,
  useSignInWithGoogleMutation,
  useActivateAccountMutation,
  useSignUpMutation,
  useRequestPasswordResetMutation,
  useResetPasswordMutation,
  useSetDisplayNameMutation,
  useCompleteOnboardingMutation,
  useSetShoppingSettingsMutation,
  useSetLanguageMutation,
  useSetFoodDiaryMutation,
  useSetStartPageMutation,
  useSetHiddenDiaryMealsMutation,
  useDeleteAccountMutation,
  useGetApiKeysQuery,
  useCreateApiKeyMutation,
  useRevokeApiKeyMutation,
  useGetOpenSourceSectionsQuery,
} = accountApi;

export const accountEndpoints = accountApi.endpoints;
