import {NavigatorScreenParams} from '@react-navigation/native';
import {RecipeFilters} from '../api/types/collections';
import {DiaryMeal} from '../api/types/diary';
import {LegalDocument} from '../api/types/legal';
import {OverviewNutrient, PeriodKind} from '../helper/diary/statistics';
import {WebShare} from '../helper/sharedContent';
import {ShoppingImportTarget} from '../helper/shopping/importTarget';

export type BaseNavigatorProps = {
    AccountActivationScreen: { activationId: string}
    PasswordResetScreen: { id: string}
    LegalDocumentScreen: { document: LegalDocument }
    // Outside the authenticated navigator on purpose: a public link that demanded an account
    // would not be public. Only saving the recipe needs one.
    SharedRecipeScreen: { shareId: string }
    // Outside the authenticated navigator for the same reason: the invited have no account yet.
    InvitationScreen: { token: string }
    // Outside the authenticated navigator, so an instance can offer them to everybody (TOOLS_PUBLIC).
    ToolsOverviewScreen: undefined
    /** `i` holds the inputs as JSON, so a link reopens the same calculation. */
    ToolScreen: { slug: string, i?: string }
    // Holds the login stack until somebody is signed in and the main one afterwards. Typed as
    // either, so that reaching a screen from outside the app - from a notification, say - is
    // checked rather than cast away.
    default: NavigatorScreenParams<MainNavigationProps> | NavigatorScreenParams<LoginNavigationProps> | undefined
}
export type LoginNavigationProps = {
    /** The address of a new account, filled in so that signing in is the next thing to do. */
    LoginScreen: { emailAddress?: string } | undefined
    SignupScreen: undefined
    RequestPasswordResetScreen: undefined
}
export type MainNavigationProps = {
    OverviewScreen: NavigatorScreenParams<OverviewNavigationProps>
    RecipeImportBrowser: undefined
    /**
     * `hasDraft` opens the wizard on an unsaved recipe left in `recipeDraftHandover`. A flag
     * rather than the recipe itself: navigation parameters go into the address bar, where a
     * recipe becomes "[object Object]".
     */
    RecipeWizardScreen: { editing?: boolean, recipeId?: number, hasDraft?: boolean }
    /** Shared photos. Only Android receives them, so they never reach an address bar. */
    RecipeScanScreen: { photoUris?: string[] } | undefined
    /** `takePhoto` opens the camera once the screen is there, for the way in that starts from a photo. */
    RecipeSuggestionScreen: { takePhoto?: boolean } | undefined
    /** The week preselected for planning, in weeks from the current one. */
    WeekplanWizardScreen: { weekOffset: number, householdId?: string }
    PlanDraftScreen: { draftId: number, householdId?: string }
    RecipeScreen: { recipeId: number }
    /** The web share target's parameters; Android keeps its shares in expo-sharing. */
    ImportScreen: WebShare | undefined,
    /** A new collection without an id: `automatic` or with `filters` it fills itself. */
    CollectionEditScreen: { collectionId?: number, automatic?: boolean, filters?: RecipeFilters } | undefined
    /** Searches your own cookbook, or the household's. */
    RecipeSearchScreen: { householdId?: string, filters?: RecipeFilters } | undefined
    /** By id rather than the recipe itself: parameters go into the address bar, where a recipe is "[object Object]". */
    /**
     * Without scaledServings, cooking is for the servings the recipe itself says. `dishId` goes on with what is tracked for
     * the diary already; `forDiary` tracks it without asking whether to. The meal of the week plan and `meal` are where in
     * the diary it goes.
     */
    GuidedCookingScreen: {
      recipeId: number, scaledServings?: number, initialStep?: number, dishId?: number, forDiary?: boolean, plannedMealId?: string,
      meal?: DiaryMeal,
    } & ScanAnswer
    /** Without `dishId` it starts with the first ingredient. `day` and `meal` are where in the diary it goes. */
    CookFreelyScreen: (Partial<DiaryPlace> & { dishId?: number, title?: string, plannedMealId?: string } & ScanAnswer) | undefined
    HouseholdScreen: { householdId: string }
    /** Opening an invitation link. The token is the invitation. */
    HouseholdInviteScreen: { token: string }
    ShoppingImportScreen: ShoppingImportTarget
    ShoppingListsScreen: undefined
    ShoppingHistoryScreen: { listId: number }
    StaplesScreen: undefined
    RegularsScreen: undefined
    OpenSourceLicensesScreen: undefined
    AccountSettingsScreen: undefined
    ShoppingSettingsScreen: undefined
    ImportSettingsScreen: undefined
    AboutScreen: undefined
    OpenFoodFactsScreen: undefined
    AppearanceSettingsScreen: undefined
    ApiKeysScreen: undefined
    DiaryAddScreen: DiaryPlace
    DiaryRecipesScreen: DiaryPlace
    DiaryEarlierScreen: DiaryPlace
    DiaryScanScreen: DiaryPlace | ScanFor | ScanForProducts
    /** Asks which of both sources is right, unless `source` says it. */
    DiaryProductScreen: (DiaryPlace | ScanFor | ScanForProducts) & { barcode: string, source?: ProductSource }
    DiaryPickFoodScreen: { barcode: string }
    /**
     * A product by its barcode, a food without one by its id, or a new one of those. `hasPhoto` reads the values from
     * the photo left in `labelPhoto`.
     */
    DiaryLabelScreen: { barcode?: string, productId?: number, hasPhoto?: boolean } | undefined
    /** `isNew` asks for the sizes of a product that was just saved. `askedBy` is where the answer is also waited for. */
    DiaryPortionSizeScreen: { productId: number, isNew?: boolean, askedBy?: string }
    DiaryProductsScreen: undefined
    DiarySettingsScreen: undefined
    DiarySetupScreen: undefined
    DiaryDivisionScreen: undefined
    DiaryStatisticsScreen: undefined
    /** The period in weeks, months or years from the current one. */
    DiaryNutrientScreen: { nutrient: OverviewNutrient, kind?: PeriodKind, offset?: number }
};

/** Where in the diary something goes. */
type DiaryPlace = { day: string, meal: DiaryMeal }

/** The key of the route of the dish that a scanned product goes into. */
export type ScanFor = { forDish: string }

/** Scanned to add or correct a product, not to eat it. */
export type ScanForProducts = { forProducts: true }

/** What was scanned for a dish, until it is taken. */
type ScanAnswer = { scannedBarcode?: string, scannedSource?: ProductSource }

/** Who says what a barcode is: the people here, or Open Food Facts. */
export type ProductSource = 'own' | 'openFoodFacts'

export type OverviewNavigationProps = {
    RecipesListScreen: NavigatorScreenParams<RecipeScreenNavigation>,
    WeeklyScreen: undefined,
    ShoppingScreen: undefined,
    /** Shows that day once. */
    DiaryScreen: { day?: string } | undefined,
    MoreScreen: undefined,
}

export type RecipeScreenNavigation = {
    /**
     * `householdId` shows that household's cookbook instead of the one shown last, null your own; `collection` opens one
     * of its collections.
     */
    RecipeListDetailScreen: { collection?: string, householdId?: string | null }
}
