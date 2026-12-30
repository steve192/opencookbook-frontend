import {MaterialCommunityIcons} from '@expo/vector-icons';
import {BottomTabNavigationOptions, createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {getPathFromState, getStateFromPath, NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Constants from 'expo-constants';
import {createURL} from 'expo-linking';
import {StatusBar} from 'expo-status-bar';
import * as Updates from 'expo-updates';
import {TFunction} from 'i18next';
import React, {useCallback, useEffect, useRef} from 'react';
import {useTranslation} from 'react-i18next';
import {defaultBackendUrl} from '../api/defaultBackendUrl';
import {KeyboardAvoidingScreen} from '../components/KeyboardAvoidingScreen';
import {SnackbarUtil} from '../helper/GlobalSnackbar';
import {useIsOnline} from '../offline/useIsOnline';
import {PwaInstallPrompt} from '../pwa/PwaInstallPrompt';
import {selectLoggedIn} from '../redux/features/authSlice';
import {useAppSelector} from '../redux/hooks';
import {AccountActivationScreen} from '../screens/AccountActivationScreen';
import {CookFreelyScreen} from '../screens/CookFreelyScreen';
import {GuidedCookingScreen} from '../screens/GuidedCookingScreen';
import {ImportScreen} from '../screens/ImportScreen';
import LoginScreen from '../screens/LoginScreen/LoginScreen';
import {RequestPasswordResetScreen} from '../screens/LoginScreen/RequestPasswordResetScreen';
import {SignupScreen} from '../screens/LoginScreen/SignupScreen';
import {SplashScreen} from '../screens/LoginScreen/SplashScreen';
import {DiaryScreen} from '../screens/diary/DiaryScreen';
import {DiaryAddScreen} from '../screens/diary/DiaryAddScreen';
import {DiaryRecipesScreen} from '../screens/diary/DiaryRecipesScreen';
import {DiaryEarlierScreen} from '../screens/diary/DiaryEarlierScreen';
import {DiaryScanScreen} from '../screens/diary/DiaryScanScreen';
import {DiaryProductScreen} from '../screens/diary/DiaryProductScreen';
import {DiaryPickFoodScreen} from '../screens/diary/DiaryPickFoodScreen';
import {DiaryLabelScreen} from '../screens/diary/DiaryLabelScreen';
import {DiaryPortionSizeScreen} from '../screens/diary/DiaryPortionSizeScreen';
import {DiaryProductsScreen} from '../screens/diary/DiaryProductsScreen';
import {DiarySettingsScreen} from '../screens/diary/DiarySettingsScreen';
import {DiarySetupScreen} from '../screens/diary/DiarySetupScreen';
import {DiaryDivisionScreen} from '../screens/diary/DiaryDivisionScreen';
import {DiaryStatisticsScreen} from '../screens/diary/DiaryStatisticsScreen';
import {DiaryNutrientScreen} from '../screens/diary/DiaryNutrientScreen';
import {PasswordResetScreen} from '../screens/PasswordResetScreen';
import {CollectionEditScreen} from '../screens/collections/CollectionEditScreen';
import {RecipeSearchScreen} from '../screens/RecipeSearchScreen';
import {RecipeImportBrowser} from '../screens/RecipeImportBrowser';
import RecipeListScreen from '../screens/RecipeListScreen';
import {RecipeScreen} from '../screens/RecipeScreen';
import {RecipeScanScreen} from '../screens/ocr/RecipeScanScreen';
import {OnboardingScreen} from '../screens/onboarding/OnboardingScreen';
import {useOnboarding} from '../screens/onboarding/useOnboarding';
import {RecipeSuggestionScreen} from '../screens/suggestion/RecipeSuggestionScreen';
import {PlanDraftScreen} from '../screens/weekplanning/PlanDraftScreen';
import {WeekplanWizardScreen} from '../screens/weekplanning/WeekplanWizardScreen';
import {InvitationScreen} from '../screens/InvitationScreen';
import {SharedRecipeScreen} from '../screens/SharedRecipeScreen';
import {MoreScreen} from '../screens/more/MoreScreen';
import {ToolScreen, toolTitle} from '../screens/tools/ToolScreen';
import {ToolsOverviewScreen} from '../screens/tools/ToolsOverviewScreen';
import {HouseholdInviteScreen} from '../screens/households/HouseholdInviteScreen';
import {HouseholdScreen} from '../screens/households/HouseholdScreen';
import {AboutScreen} from '../screens/settings/AboutScreen';
import {AccountSettingsScreen} from '../screens/settings/AccountSettingsScreen';
import {ApiKeysScreen} from '../screens/settings/ApiKeysScreen';
import {AppearanceSettingsScreen} from '../screens/settings/AppearanceSettingsScreen';
import {OpenFoodFactsScreen} from '../screens/settings/OpenFoodFactsScreen';
import {OpenSourceLicensesScreen} from '../screens/settings/OpenSourceLicensesScreen';
import {ImportSettingsScreen} from '../screens/settings/ImportSettingsScreen';
import {ShoppingSettingsScreen} from '../screens/settings/ShoppingSettingsScreen';
import {ShoppingImportScreen} from '../screens/shopping/ShoppingImportScreen';
import {ShoppingListScreen} from '../screens/shopping/ShoppingListScreen';
import {ShoppingListsScreen} from '../screens/shopping/ShoppingListsScreen';
import {ShoppingHistoryScreen} from '../screens/shopping/ShoppingHistoryScreen';
import {StaplesScreen} from '../screens/shopping/StaplesScreen';
import {RegularsScreen} from '../screens/shopping/RegularsScreen';
import {ShoppingSyncRunner} from '../components/shopping/ShoppingSyncRunner';
import {useFoodDiary} from '../helper/diary/useFoodDiary';
import {useShoppingSettings} from '../helper/shopping/useShoppingSettings';
import {useOpenWaitingShare} from '../helper/useOpenWaitingShare';
import {LegalDocumentScreen} from '../screens/legal/LegalDocumentScreen';
import {WeeklyRecipeListScreen} from '../screens/weeklyrecipelist/WeeklyRecipeListScreen';
import RecipeWizardScreen from '../screens/wizard/RecipeWizardScreen';
import {useAppTheme} from '../styles/CentralStyles';
import {UPDATE_NOTICE_ENABLED} from '../updateNotice';
import {LINKING_SCREENS} from './linking';
import {RETIRED_HOSTED_INSTANCE_URL} from '../hostedInstance';
import {addBasePath, restoreBasePathInState, stripBasePath} from './basePath';
import {navigationRef} from './navigationRef';
import {renderPaperStackHeader} from './PaperStackHeader';
import {
  BaseNavigatorProps,
  LoginNavigationProps,
  MainNavigationProps,
  OverviewNavigationProps,
  RecipeScreenNavigation,
} from './NavigationRoutes';

// One typed navigator instance per stack - keeps the param-list -> screen-component
// type relationships intact (createNativeStackNavigator<...> defaults to ParamListBase
// which forces components to be FunctionComponent<{}>).
const BaseStack = createNativeStackNavigator<BaseNavigatorProps>();
const LoginStack = createNativeStackNavigator<LoginNavigationProps>();
const MainStack = createNativeStackNavigator<MainNavigationProps>();
const RecipeStack = createNativeStackNavigator<RecipeScreenNavigation>();
const BottomTab = createBottomTabNavigator<OverviewNavigationProps>();

const APP_NAME = Constants.expoConfig?.name ?? 'CookPal';


const LoginStackNavigation = () => {
  const {t} = useTranslation('translation');
  return (
    <LoginStack.Navigator>
      <LoginStack.Screen
        name="LoginScreen"
        component={LoginScreen}
        options={{headerShown: false, title: t('navigation.screenTitleLogin')}} />
      <LoginStack.Screen
        name="SignupScreen"
        component={SignupScreen}
        options={{headerShown: false, title: t('navigation.screenTitleSignup')}} />
      <LoginStack.Screen
        name='RequestPasswordResetScreen'
        component={RequestPasswordResetScreen}
        options={{headerShown: false, title: t('navigation.screenTitleRequestPasswordReset')}} />
    </LoginStack.Navigator>
  );
};


const RecipeStackNavigation = () => {
  const {t} = useTranslation('translation');
  return (
    <RecipeStack.Navigator>
      <RecipeStack.Screen
        name="RecipeListDetailScreen"
        component={RecipeListScreen}
        // Opening a household's cookbook goes back to the list from an open collection, instead of turning
        // that into it.
        getId={({params}) => params?.collection === undefined ? 'list' : `collection-${params.collection}`}
        options={{headerShown: false, title: t('screens.overview.myRecipes')}} />
    </RecipeStack.Navigator>
  );
};


// Every tab repeats the same icon render-prop shape. Factoring it out keeps the
// navigator declarative and puts the sizing/tinting decision in one place. The
// renderer signature is derived from the navigator's own option type, so it
// stays correct if React Navigation changes what it passes in.
type MaterialCommunityIconName = React.ComponentProps<typeof MaterialCommunityIcons>['name'];
type TabBarIconRenderer = NonNullable<BottomTabNavigationOptions['tabBarIcon']>;

const tabBarIcon = (name: MaterialCommunityIconName): TabBarIconRenderer =>
  function TabBarIcon({color, size}) {
    return <MaterialCommunityIcons name={name} color={color} size={size} />;
  };

const BottomTabNavigation = () => {
  const {t} = useTranslation('translation');
  const theme = useAppTheme();
  // Somebody who shops with Bring has no use for the built-in list.
  const {provider} = useShoppingSettings();
  const {on: keepsDiary, startsApp} = useFoodDiary();
  useOpenWaitingShare();
  return (
    <BottomTab.Navigator
      initialRouteName={startsApp ? 'DiaryScreen' : 'RecipesListScreen'}
      backBehavior="history"
      screenOptions={{
        // The surrounding native stack already renders the Paper Appbar; the
        // tab navigator must not add a second header of its own.
        headerShown: false,
        tabBarLabelPosition: 'below-icon',
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: theme.colors.primary,
        tabBarInactiveTintColor: theme.colors.onSurface,
        tabBarStyle: {backgroundColor: theme.colors.surface},
      }}
    >
      <BottomTab.Screen
        name="RecipesListScreen"
        component={RecipeStackNavigation}
        options={{
          // Shorter names leave room for the diary's tab.
          title: t(keepsDiary ? 'diary.recipesTab' : 'screens.overview.myRecipes'),
          tabBarIcon: tabBarIcon('home'),
        }} />
      <BottomTab.Screen
        name="WeeklyScreen"
        component={WeeklyRecipeListScreen}
        options={{
          title: t(keepsDiary ? 'diary.weekTab' : 'screens.weekplan.screenTitle'),
          tabBarIcon: tabBarIcon('calendar'),
        }} />
      {provider !== 'BRING' &&
        <BottomTab.Screen
          name="ShoppingScreen"
          component={ShoppingListScreen}
          options={{
            title: t('screens.shopping.screenTitle'),
            tabBarIcon: tabBarIcon('cart-outline'),
          }} />}
      {keepsDiary &&
        <BottomTab.Screen
          name="DiaryScreen"
          component={DiaryScreen}
          options={{
            title: t('diary.tab'),
            tabBarIcon: tabBarIcon('notebook-outline'),
          }} />}
      <BottomTab.Screen
        name="MoreScreen"
        component={MoreScreen}
        options={{
          title: t('screens.more.screenTitle'),
          tabBarIcon: tabBarIcon('dots-horizontal'),
        }} />
    </BottomTab.Navigator>
  );
};


const MainStackNavigation = () => {
  const {t} = useTranslation('translation');
  const {question, answered} = useOnboarding();
  const {offered} = useFoodDiary();

  if (question === undefined) {
    return <SplashScreen />;
  }

  // Outside the navigator: there is nothing to go back to.
  if (question !== 'none') {
    return (
      <KeyboardAvoidingScreen>
        <OnboardingScreen question={question} onAnswered={answered} />
      </KeyboardAvoidingScreen>
    );
  }

  return (
    <KeyboardAvoidingScreen>
      <ShoppingSyncRunner />
      <MainStack.Navigator
        screenOptions={{
          header: renderPaperStackHeader,
        }}>
        <MainStack.Screen
          name="OverviewScreen"
          component={BottomTabNavigation}
          options={{title: t('screens.overview.myRecipes')}}
        />
        <MainStack.Screen
          name="RecipeWizardScreen"
          component={RecipeWizardScreen}
          options={{title: t('screens.editRecipe.screenTitleCreate')}}
        />
        <MainStack.Screen
          name="RecipeImportBrowser"
          component={RecipeImportBrowser}
          options={{title: t('navigation.screenTitleImportBrowser')}}
        />
        <MainStack.Screen
          name="ImportScreen"
          component={ImportScreen}
          options={{title: t('navigation.screenTitleImport')}}
        />
        <MainStack.Screen
          name="RecipeScanScreen"
          component={RecipeScanScreen}
          options={{title: t('navigation.screenTitleRecipeScan')}}
        />
        <MainStack.Screen
          name="CollectionEditScreen"
          component={CollectionEditScreen}
          options={({route}) => ({
            title: route.params?.collectionId === undefined ?
              t('screens.collections.newTitle') :
              t('screens.collections.editTitle'),
          })}
        />
        <MainStack.Screen
          name="RecipeSearchScreen"
          component={RecipeSearchScreen}
          options={{title: t('screens.search.title')}}
        />
        <MainStack.Screen
          name="GuidedCookingScreen"
          component={GuidedCookingScreen}
          options={{title: t('navigation.screenTitleGuidedCooking')}}
        />
        <MainStack.Screen
          name="HouseholdScreen"
          component={HouseholdScreen}
          options={{title: t('screens.households.screenTitle')}}
        />
        <MainStack.Screen
          name="HouseholdInviteScreen"
          component={HouseholdInviteScreen}
          options={{title: t('screens.households.screenTitle')}}
        />
        <MainStack.Screen
          name="RecipeSuggestionScreen"
          component={RecipeSuggestionScreen}
          options={{title: t('screens.suggestion.screenTitle')}}
        />
        <MainStack.Screen
          name="WeekplanWizardScreen"
          component={WeekplanWizardScreen}
          options={{title: t('screens.planning.wizardTitle')}}
        />
        <MainStack.Screen
          name="PlanDraftScreen"
          component={PlanDraftScreen}
          options={{title: t('screens.planning.draftTitle')}}
        />
        <MainStack.Screen
          name="RecipeScreen"
          component={RecipeScreen}
          options={{title: t('screens.recipe.loading')}}
        />
        <MainStack.Screen
          name="ShoppingImportScreen"
          component={ShoppingImportScreen}
          options={{title: t('screens.shopping.import.title')}}
        />
        <MainStack.Screen
          name="ShoppingListsScreen"
          component={ShoppingListsScreen}
          options={{title: t('screens.shopping.listsTitle')}}
        />
        <MainStack.Screen
          name="ShoppingHistoryScreen"
          component={ShoppingHistoryScreen}
          options={{title: t('screens.shopping.history.title')}}
        />
        <MainStack.Screen
          name="StaplesScreen"
          component={StaplesScreen}
          options={{title: t('screens.shopping.staplesTitle')}}
        />
        <MainStack.Screen
          name="RegularsScreen"
          component={RegularsScreen}
          options={{title: t('screens.shopping.regulars.title')}}
        />
        <MainStack.Screen name="OpenFoodFactsScreen" component={OpenFoodFactsScreen} options={{title: 'Open Food Facts'}} />
        <MainStack.Screen
          name="OpenSourceLicensesScreen"
          component={OpenSourceLicensesScreen}
          options={{title: t('screens.licenses.title')}}
        />
        <MainStack.Screen
          name="AccountSettingsScreen"
          component={AccountSettingsScreen}
          options={{title: t('screens.settings.account')}}
        />
        <MainStack.Screen
          name="ShoppingSettingsScreen"
          component={ShoppingSettingsScreen}
          options={{title: t('screens.shopping.provider.setting')}}
        />
        <MainStack.Screen
          name="ImportSettingsScreen"
          component={ImportSettingsScreen}
          options={{title: t('screens.settings.importing')}}
        />
        <MainStack.Screen
          name="AboutScreen"
          component={AboutScreen}
          options={{title: t('screens.settings.about')}}
        />
        <MainStack.Screen
          name="AppearanceSettingsScreen"
          component={AppearanceSettingsScreen}
          options={{title: t('screens.settings.appearanceAndLanguage')}}
        />
        <MainStack.Screen
          name="ApiKeysScreen"
          component={ApiKeysScreen}
          options={{title: t('screens.apiKeys.title')}}
        />
        {offered &&
          <>
            <MainStack.Screen name="DiaryAddScreen" component={DiaryAddScreen} options={{title: t('diary.title')}} />
            <MainStack.Screen name="DiaryRecipesScreen" component={DiaryRecipesScreen} options={{title: t('diary.add.recipes')}} />
            <MainStack.Screen name="DiaryEarlierScreen" component={DiaryEarlierScreen} options={{title: t('diary.earlier.title')}} />
            <MainStack.Screen name="CookFreelyScreen" component={CookFreelyScreen} options={{title: t('diary.cooking.withoutRecipe')}} />
            <MainStack.Screen name="DiaryScanScreen" component={DiaryScanScreen} options={{title: t('diary.scan.title')}} />
            <MainStack.Screen name="DiaryProductScreen" component={DiaryProductScreen} options={{title: t('diary.product.new')}} />
            <MainStack.Screen name="DiaryPickFoodScreen" component={DiaryPickFoodScreen} options={{title: t('diary.pick.title')}} />
            <MainStack.Screen name="DiaryLabelScreen" component={DiaryLabelScreen} options={{title: t('diary.products.add')}} />
            <MainStack.Screen name="DiaryPortionSizeScreen" component={DiaryPortionSizeScreen} options={{title: t('diary.size.title')}} />
            <MainStack.Screen name="DiaryProductsScreen" component={DiaryProductsScreen} options={{title: t('diary.products.title')}} />
            <MainStack.Screen name="DiarySettingsScreen" component={DiarySettingsScreen} options={{title: t('diary.title')}} />
            <MainStack.Screen name="DiarySetupScreen" component={DiarySetupScreen} options={{title: t('diary.wizard.title')}} />
            <MainStack.Screen name="DiaryDivisionScreen" component={DiaryDivisionScreen} options={{title: t('diary.division.title')}} />
            <MainStack.Screen name="DiaryStatisticsScreen" component={DiaryStatisticsScreen} options={{title: t('diary.statistics.title')}} />
            <MainStack.Screen name="DiaryNutrientScreen" component={DiaryNutrientScreen} options={{title: t('diary.statistics.title')}} />
          </>}
      </MainStack.Navigator>
      <PwaInstallPrompt />
    </KeyboardAvoidingScreen>
  );
};


const restartIntoUpdate = () => {
  Updates.reloadAsync()
      .then((result) => console.log('Restart triggered', result))
      .catch((error) => console.error('Restarting failed', error));
};

/**
 * Fetches a newer app version if there is one. It runs from the next start, or at once if the update notice is
 * enabled and the reader accepts.
 *
 * @param {TFunction} t the translations for the offer
 */
const fetchUpdate = async (t: TFunction) => {
  // Development builds have no updates to fetch.
  if (!Updates.isEnabled) {
    return;
  }
  console.log('Update check');
  await new Promise((resolve) => setTimeout(resolve, 1000));
  const update = await Updates.checkForUpdateAsync();
  if (!update.isAvailable) {
    console.log('No updates available');
    return;
  }
  console.log('Download update');
  await Updates.fetchUpdateAsync();
  if (!UPDATE_NOTICE_ENABLED) {
    return;
  }
  SnackbarUtil.show({
    message: t('common.update.restartprompt'),
    action: t('common.update.restartbutton'),
    onAction: restartIntoUpdate,
  });
};

const MainNavigation = () => {
  const loggedIn = useAppSelector(selectLoggedIn);
  const online = useIsOnline();

  const {t} = useTranslation('translation');

  // At most one check per run of the app, not one per reconnect; a failed one is retried on the next return online.
  const updateChecked = useRef(false);
  useEffect(() => {
    if (!online || updateChecked.current) {
      return;
    }
    updateChecked.current = true;
    fetchUpdate(t).catch((error) => {
      console.info('Update check failed', error);
      updateChecked.current = false;
    });
  }, [online]);

  // Render either the main-app stack or the login flow under a single "default"
  // base screen, so deep-link routes resolve against the right stack at runtime.
  const AuthenticationNavigator = useCallback(
      () => (loggedIn ? <MainStackNavigation /> : <LoginStackNavigation />),
      [loggedIn],
  );

  const baseNavigator = (
    <BaseStack.Navigator screenOptions={{headerShown: false}}>
      <BaseStack.Screen
        name='default'
        component={AuthenticationNavigator}
      />
      <BaseStack.Screen
        name='AccountActivationScreen'
        component={AccountActivationScreen}
        options={{title: t('navigation.screenTitleAccountActivation')}}
      />
      <BaseStack.Screen
        name='PasswordResetScreen'
        component={PasswordResetScreen}
        options={{title: t('screens.resetPassword.title')}}
      />
      <BaseStack.Screen
        name='LegalDocumentScreen'
        component={LegalDocumentScreen}
        options={({route}) => ({headerShown: true, title: t(`screens.legal.${route.params.document}`)})}
      />
      <BaseStack.Screen
        name='SharedRecipeScreen'
        component={SharedRecipeScreen}
        options={{
          headerShown: true,
          header: renderPaperStackHeader,
          title: t('navigation.screenTitleSharedRecipe'),
        }}
      />
      <BaseStack.Screen
        name='InvitationScreen'
        component={InvitationScreen}
        options={{title: t('navigation.screenTitleInvitation')}}
      />
      <BaseStack.Screen
        name='ToolsOverviewScreen'
        component={ToolsOverviewScreen}
        options={{headerShown: true, header: renderPaperStackHeader, title: t('tools.title')}}
      />
      <BaseStack.Screen
        name='ToolScreen'
        component={ToolScreen}
        options={({route}) => ({
          headerShown: true,
          header: renderPaperStackHeader,
          title: toolTitle(t, route.params.slug),
        })}
      />
    </BaseStack.Navigator>
  );

  return (
    <>
      <StatusBar />
      <NavigationContainer
        ref={navigationRef}
        // Without a formatter the browser tab falls back to the route name, which puts
        // technical screen names like "RecipeListDetailScreen" in front of the user
        // whenever a screen has no title of its own yet.
        documentTitle={{
          formatter: (options) => options?.title ? `${options.title} - ${APP_NAME}` : APP_NAME,
        }}
        linking={{
          // Without a trailing slash the matched path keeps its leading one, which stripBasePath relies on.
          prefixes: [createURL('/'), defaultBackendUrl(), RETIRED_HOSTED_INSTANCE_URL],
          // The linking config mixes BaseNavigatorProps + nested stack routes; the
          // generated PathConfig type doesn't model that union, so cast to any here.
          config: {screens: LINKING_SCREENS} as any,
          // Links of the retired address have no base path, which stripping leaves alone.
          getStateFromPath: (path, options) => {
            const state = getStateFromPath(stripBasePath(path), options);
            return state && restoreBasePathInState(state);
          },
          getPathFromState: (state, options) => addBasePath(getPathFromState(state, options)),
        }}
      >
        {baseNavigator}
      </NavigationContainer>
    </>
  );
};

export default MainNavigation;
