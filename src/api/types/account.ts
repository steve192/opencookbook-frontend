import {DiaryMeal} from './diary';
import {ShoppingProvider} from './shopping';

export interface UserInfo {
  email: string;
  /** Null while the account never set one; fellow household members then see a masked address. */
  displayName?: string | null;
  onboarded?: boolean;
  /** Null until the first shopping import asked where the list should go. */
  shoppingProvider?: ShoppingProvider | null;
  /** Whether the app shows suggestions of regularly bought items. */
  shoppingSuggestions?: boolean;
  /** Null while the account never had one; servers before API level 3 leave it out. */
  language?: string | null;
  /** What this account can already use of what is still being tried out; servers before API level 8 leave it out. */
  features?: Feature[];
  /** Null while nobody asked whether they want one. */
  foodDiary?: boolean | null;
  startPage?: StartPage;
  /** What somebody never eats; servers before API level 9 leave it out. */
  hiddenDiaryMeals?: DiaryMeal[];
}

export type Feature = 'FOOD_DIARY';

/** What the app opens with. */
export type StartPage = 'RECIPES' | 'DIARY';

export interface ShoppingSettings {
  provider?: ShoppingProvider;
  suggestions?: boolean;
}

export interface InstanceInfo {
  sharingEnabled: boolean;
  householdsEnabled: boolean;
  /**
   * Whether this instance can read a recipe from a photograph. False when the operator has no
   * machine learning subsystem, switched scanning off, or has one that is unreachable.
   */
  ocrImportEnabled: boolean;
  /** Whether this instance can recognise ingredients in a photograph. Absent on servers before API level 2. */
  ingredientScanEnabled?: boolean;
  /** Whether this instance can read nutrition tables in a photograph. Absent on servers before API level 10. */
  nutritionLabelScanEnabled?: boolean;
  /** Whether brand and name can be read off the front of a package. Absent on servers before API level 10. */
  packageFrontScanEnabled?: boolean;
  /** Null while this instance has no data of Open Food Facts. Absent on servers before API level 11. */
  openFoodFacts?: OpenFoodFactsInfo | null;
  /** Whether accounts may create api keys. */
  apiKeysEnabled: boolean;
  /** True until an administrator exists; sign ups are refused until then. */
  setupRequired: boolean;
  signupMode: SignupMode;
  /** Whether the instance can send emails. Without, an administrator hands out reset and invitation links. */
  mailEnabled: boolean;
  /** Null when the instance does not offer signing in with Google. */
  googleSignIn: GoogleClients | null;
  /** Whether the kitchen tools work without an account. */
  toolsPublic: boolean;
}

/** Which data of Open Food Facts an instance uses. */
export interface OpenFoodFactsInfo {
  /** The day Open Food Facts exported it, yyyy-MM-dd. */
  exported: string;
  products: number;
  /** Where everybody gets the data. */
  downloadUrl: string;
}

/** The API levels a server serves; signed in only. */
export interface ServerApiLevel {
  level: number;
  /** The oldest app level it still serves. */
  minClientLevel: number;
}

/** OAuth client ids; public by design. */
export interface GoogleClients {
  clientId: string;
  /** Null when the Android app does not offer Google. */
  androidClientId: string | null;
}

export type SignupMode = 'OPEN' | 'INVITATION_ONLY';

/** What became of a new account: usable at once, waiting for its owner's mail link, or for an administrator. */
export type SignupState = 'ACTIVE' | 'AWAITING_CONFIRMATION' | 'AWAITING_APPROVAL';

export interface SignupRequest {
  emailAddress: string;
  password: string;
  /** The token of an invitation link; absent for an open sign up. */
  invitation?: string;
}

export type ApiScope = 'shopping:read' | 'shopping:write';

export interface ApiKey {
  id: number;
  name: string;
  /** The secret's first characters, to tell keys apart. */
  displayPrefix: string;
  scopes: ApiScope[];
  createdOn: string;
  /** Null until first used; precise to about a minute. */
  lastUsedAt: string | null;
}

export interface IssuedApiKey {
  key: ApiKey;
  secret: string;
}
