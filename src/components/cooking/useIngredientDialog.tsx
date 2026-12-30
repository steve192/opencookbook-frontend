import {useIsFocused, useNavigation, useRoute} from '@react-navigation/native';
import {NativeStackNavigationProp, NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect, useState} from 'react';
import {FoodOrProduct} from '../../api/types/diary';
import {CookedIngredient, CookedIngredientChange, CookedDish} from '../../api/types/diaryCooking';
import {useProductSizes} from '../../helper/diary/useProductSizes';
import {useScannedProduct} from '../../helper/diary/useScannedProduct';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {CookedIngredientDialog} from './CookedIngredientDialog';

/** The screens a dish is cooked on, which a scanned barcode comes back to. */
type CookingScreen = 'GuidedCookingScreen' | 'CookFreelyScreen';

interface Edited {
  /** Left out for something new. */
  ingredient?: CookedIngredient;
  step: number | null;
  /** The camera was opened right from the list, so the dialog waits for what it finds. */
  scanning?: boolean;
  /** The product, once its sizes were changed. */
  resized?: FoodOrProduct;
}

/**
 * Changing what goes into a dish.
 *
 * @param {Function} save sends an ingredient, by its id
 * @param {Function} remove removes one that was added
 * @return {object} the ways to open the dialog, and the dialog
 */
export const useIngredientDialog = (save: (id: string, change: CookedIngredientChange) => Promise<CookedDish>,
    remove: (id: string) => Promise<unknown>) => {
  const navigation = useNavigation<NativeStackNavigationProp<MainNavigationProps, CookingScreen>>();
  const route = useRoute<NativeStackScreenProps<MainNavigationProps, CookingScreen>['route']>();
  const focused = useIsFocused();
  const [edited, setEdited] = useState<Edited>();
  const {scannedBarcode, scannedSource = 'own'} = route.params ?? {};
  const {[scannedSource]: product} = useScannedProduct(scannedBarcode);

  // The dialog is gone where the page was loaded again while scanning.
  useEffect(() => {
    if (product && !edited) {
      setEdited({step: null});
    }
  }, [product]);

  const openSizes = useProductSizes((resized) => setEdited((current) => current && {...current, resized}));

  const close = () => setEdited(undefined);

  useEffect(() => {
    if (focused && edited?.scanning && scannedBarcode === undefined) {
      close();
    }
  }, [focused]);

  const openCamera = () => navigation.navigate('DiaryScanScreen', {forDish: route.key});
  const ingredient = edited?.ingredient;
  const isOfRecipe = ingredient?.written != null;

  return {
    change: (changed: CookedIngredient) => setEdited({ingredient: changed, step: changed.step}),
    scan: (scannedFor: CookedIngredient) => {
      setEdited({ingredient: scannedFor, step: scannedFor.step, scanning: true});
      openCamera();
    },
    add: (step: number | null) => setEdited({step}),
    dialog: edited &&
      <CookedIngredientDialog key={ingredient?.id} ingredient={ingredient} step={edited.step} visible={focused && !edited.scanning} scanned={product}
        onScannedTaken={() => {
          navigation.setParams({scannedBarcode: undefined, scannedSource: undefined});
          setEdited({...edited, scanning: false});
        }}
        onScan={openCamera}
        resized={edited.resized}
        openSizes={openSizes}
        onSave={save}
        onRemove={ingredient && !isOfRecipe ? () => remove(ingredient.id) : undefined}
        onClose={close} />,
  };
};
