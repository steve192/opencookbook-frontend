import {FoodOrProduct} from '../../api/types/diary';
import {ProductSource} from '../../navigation/NavigationRoutes';

export interface FoundProduct {
  own: FoodOrProduct | undefined;
  openFoodFacts: FoodOrProduct | undefined;
}

/**
 * @param {FoundProduct} found what both say about a barcode
 * @param {ProductSource | undefined} chosen what the person picked, if they were asked yet
 * @param {object | undefined} beforeEntering what our own was when they went to enter or correct it
 * @return {ProductSource | undefined} who describes the package; undefined where only the person can tell
 */
export const productSource = ({own, openFoodFacts}: FoundProduct, chosen: ProductSource | undefined,
    beforeEntering: Pick<FoundProduct, 'own'> | undefined): ProductSource | undefined => {
  // What changed without them, at home or since the last scan, does not answer for them.
  const entered = beforeEntering !== undefined && own !== beforeEntering.own;
  return !openFoodFacts || entered ? 'own' : chosen;
};
