/**
 * The address of every screen on the web. Everything in an address is text, so a number or a flag a
 * screen takes is parsed back here; without that a reload handed `recipeId: "3"` to a screen comparing
 * it with a number, and `editing: "false"`, which is true.
 */

import {LINK_SEGMENTS} from '../helper/appLink';
import {filtersFromAddress} from '../helper/recipeSearch';

const flag = (value: string): boolean => value === 'true';

export const LINKING_SCREENS = {
  AccountActivationScreen: 'activateAccount',
  PasswordResetScreen: 'resetPassword',
  LegalDocumentScreen: 'legal/:document',
  SharedRecipeScreen: `${LINK_SEGMENTS.share}/:shareId`,
  InvitationScreen: `${LINK_SEGMENTS.invitation}/:token`,
  ToolsOverviewScreen: 'tools',
  ToolScreen: 'tools/:slug',
  default: {
    // Beneath any linked screen, so it has somewhere to go back to. The login stack
    // has no such route and drops it.
    initialRouteName: 'OverviewScreen',
    screens: {
      LoginScreen: 'login',
      SignupScreen: 'signup',
      RequestPasswordResetScreen: 'requestResetPassword',
      RecipeScreen: {path: 'recipe', parse: {recipeId: Number}},
      RecipeWizardScreen: {path: 'editRecipe', parse: {recipeId: Number, editing: flag, hasDraft: flag}},
      CollectionEditScreen: {
        path: 'editCollection',
        parse: {collectionId: Number, automatic: flag, filters: filtersFromAddress},
        stringify: {filters: JSON.stringify},
      },
      RecipeSearchScreen: {path: 'search', parse: {filters: filtersFromAddress}, stringify: {filters: JSON.stringify}},
      WeekplanWizardScreen: {path: 'planWeek', parse: {weekOffset: Number}},
      PlanDraftScreen: {path: 'planDraft', parse: {draftId: Number}},
      GuidedCookingScreen: {path: 'cook', parse: {recipeId: Number, scaledServings: Number, initialStep: Number, dishId: Number,
        forDiary: flag}},
      CookFreelyScreen: {path: 'cook/freely', parse: {dishId: Number}},
      // A share opens the Android app at cookpal://expo-sharing.
      ImportScreen: {path: 'import', alias: ['expo-sharing']},
      RecipeScanScreen: 'scanRecipe',
      HouseholdScreen: 'household',
      HouseholdInviteScreen: 'household-invite/:token',
      ShoppingImportScreen: {path: 'addToShoppingList', parse: {recipeId: Number, servings: Number}},
      ShoppingListsScreen: 'shoppingLists',
      ShoppingHistoryScreen: {path: 'shoppingHistory', parse: {listId: Number}},
      StaplesScreen: 'settings/shopping/usuallyAtHome',
      RegularsScreen: 'settings/shopping/regularItems',
      OpenSourceLicensesScreen: 'settings/licenses',
      AccountSettingsScreen: 'settings/account',
      ShoppingSettingsScreen: 'settings/shopping',
      ImportSettingsScreen: 'settings/import',
      AboutScreen: 'settings/about',
      OpenFoodFactsScreen: 'settings/openFoodFacts',
      AppearanceSettingsScreen: 'settings/appearance',
      ApiKeysScreen: 'settings/apiKeys',
      DiaryAddScreen: 'diary/add',
      DiaryRecipesScreen: 'diary/recipes',
      DiaryEarlierScreen: 'diary/earlier',
      DiaryScanScreen: {path: 'diary/scan', parse: {forProducts: flag}},
      DiaryProductScreen: {path: 'diary/product/:barcode', parse: {forProducts: flag}},
      DiaryPickFoodScreen: 'diary/product/:barcode/food',
      DiaryLabelScreen: {path: 'diary/label', parse: {productId: Number, hasPhoto: flag}},
      DiaryPortionSizeScreen: {path: 'diary/product-size/:productId', parse: {productId: Number, isNew: flag}},
      DiaryProductsScreen: 'settings/diary/products',
      DiarySettingsScreen: 'settings/diary',
      DiarySetupScreen: 'settings/diary/setup',
      DiaryDivisionScreen: 'settings/diary/division',
      DiaryStatisticsScreen: 'diary/statistics',
      DiaryNutrientScreen: {path: 'diary/statistics/:nutrient', parse: {offset: Number}},
      OverviewScreen: {
        screens: {
          MoreScreen: 'more',
          WeeklyScreen: 'weekly',
          ShoppingScreen: 'shopping',
          DiaryScreen: 'diary',
          RecipesListScreen: {
            screens: {
              RecipeListDetailScreen: 'myRecipes',
            },
          },
        },
      },
    },
  },
};
