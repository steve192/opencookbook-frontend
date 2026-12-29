import {describe, expect, it} from 'vitest';
import {instanceFeatures} from './instanceFeatures';

describe('instanceFeatures', () => {
  it('assumes sharing and households but neither scanning nor api keys before the instance said', () => {
    expect(instanceFeatures()).toMatchObject(
        {sharingEnabled: true, householdsEnabled: true, ocrImportEnabled: false, ingredientScanEnabled: false, nutritionLabelScanEnabled: false, packageFrontScanEnabled: false, apiKeysEnabled: false});
  });

  it('assumes an instance that is set up, open for sign ups and able to send mail before it said', () => {
    expect(instanceFeatures()).toMatchObject({setupRequired: false, signupMode: 'OPEN', mailEnabled: true});
  });

  it('takes the setup state, the registration mode and the mail ability the instance reports', () => {
    expect(instanceFeatures({sharingEnabled: true, householdsEnabled: true, ocrImportEnabled: false,
      apiKeysEnabled: false, setupRequired: true, signupMode: 'INVITATION_ONLY', mailEnabled: false, googleSignIn: null, toolsPublic: false}))
        .toMatchObject({setupRequired: true, signupMode: 'INVITATION_ONLY', mailEnabled: false});
  });

  it.each([true, false])('takes what the instance offers: %s', (enabled) => {
    expect(instanceFeatures({sharingEnabled: enabled, householdsEnabled: enabled,
      ocrImportEnabled: enabled, ingredientScanEnabled: enabled, nutritionLabelScanEnabled: enabled, packageFrontScanEnabled: enabled, apiKeysEnabled: enabled, setupRequired: false, signupMode: 'OPEN',
      mailEnabled: true, googleSignIn: null, toolsPublic: false})).toMatchObject(
        {sharingEnabled: enabled, householdsEnabled: enabled, ocrImportEnabled: enabled,
          ingredientScanEnabled: enabled, nutritionLabelScanEnabled: enabled, packageFrontScanEnabled: enabled, apiKeysEnabled: enabled});
  });

  it('keeps the kitchen tools private until the instance says they are public', () => {
    expect(instanceFeatures().toolsPublic).toBe(false);
    expect(instanceFeatures({sharingEnabled: true, householdsEnabled: true, ocrImportEnabled: false,
      apiKeysEnabled: false, setupRequired: false, signupMode: 'OPEN', mailEnabled: true, googleSignIn: null,
      toolsPublic: true}).toolsPublic).toBe(true);
  });

  it('has Open Food Facts only once the instance says which data it uses', () => {
    const openFoodFacts = {exported: '2026-12-29', products: 3, downloadUrl: 'https://example.com/products.jsonl.gz'};
    expect(instanceFeatures().openFoodFacts).toBeNull();
    expect(instanceFeatures({sharingEnabled: true, householdsEnabled: true, ocrImportEnabled: false,
      apiKeysEnabled: false, setupRequired: false, signupMode: 'OPEN', mailEnabled: true, googleSignIn: null, toolsPublic: false, openFoodFacts})
        .openFoodFacts).toEqual(openFoodFacts);
  });

  it('offers Google only once the instance names its clients', () => {
    const googleSignIn = {clientId: 'web.apps.googleusercontent.com', androidClientId: null};
    expect(instanceFeatures().googleSignIn).toBeNull();
    expect(instanceFeatures({sharingEnabled: true, householdsEnabled: true, ocrImportEnabled: false,
      apiKeysEnabled: false, setupRequired: false, signupMode: 'OPEN', mailEnabled: true, googleSignIn, toolsPublic: false})
        .googleSignIn).toEqual(googleSignIn);
  });
});
