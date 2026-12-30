import {InstanceInfo} from '../api/types/account';

export type InstanceFeatures = Required<Pick<InstanceInfo, 'sharingEnabled' | 'householdsEnabled' | 'ocrImportEnabled' |
  'ingredientScanEnabled' | 'nutritionLabelScanEnabled' | 'packageFrontScanEnabled' | 'openFoodFacts' |
  'apiKeysEnabled' | 'setupRequired' | 'signupMode' | 'mailEnabled' | 'googleSignIn' | 'toolsPublic'>>;

/**
 * What an instance offers, with what to assume until it has said.
 *
 * @param {InstanceInfo} [info] what the instance said, if it has
 * @return {InstanceFeatures} the features to offer
 */
export const instanceFeatures = (info?: InstanceInfo): InstanceFeatures => ({
  // Assumed on, so a slow or failed lookup does not take a working feature away.
  sharingEnabled: info?.sharingEnabled ?? true,
  householdsEnabled: info?.householdsEnabled ?? true,
  // Assumed off: most instances have no scanning, and offering one that cannot work is worse.
  ocrImportEnabled: info?.ocrImportEnabled ?? false,
  ingredientScanEnabled: info?.ingredientScanEnabled ?? false,
  nutritionLabelScanEnabled: info?.nutritionLabelScanEnabled ?? false,
  packageFrontScanEnabled: info?.packageFrontScanEnabled ?? false,
  openFoodFacts: info?.openFoodFacts ?? null,
  apiKeysEnabled: info?.apiKeysEnabled ?? false,
  // Assumed set up, open and mailing: what the forms did before the instance said otherwise.
  setupRequired: info?.setupRequired ?? false,
  signupMode: info?.signupMode ?? 'OPEN',
  mailEnabled: info?.mailEnabled ?? true,
  googleSignIn: info?.googleSignIn ?? null,
  // Assumed private: showing a tool that then refuses to load is worse than asking to sign in.
  toolsPublic: info?.toolsPublic ?? false,
});
