import {useTranslation} from 'react-i18next';
import {CookedIngredient, CookedDish} from '../../api/types/diaryCooking';
import {isDifferent} from '../../helper/diary/cooking';
import {amountLabel} from '../../helper/servings';
import {shownLanguage} from '../../i18n/languages';

/** More would be a list nobody reads. */
const MOST_NAMED = 4;

const nameOf = ({product, name}: CookedIngredient): string => product?.name ?? name;

/**
 * @return {Function} says what of a dish was not as the recipe says: "300 ml light coconut milk, without lime"
 */
export const useDifferencesText = () => {
  const {t, i18n} = useTranslation('translation');
  return (dish: CookedDish, factor: number): string => {
    const different = dish.ingredients.filter(isDifferent);
    const named = different.slice(0, MOST_NAMED).map((ingredient) => ingredient.leftOut ?
      t('diary.cooking.without', {name: nameOf(ingredient)}) :
      `${amountLabel(ingredient, shownLanguage(i18n), factor)} ${nameOf(ingredient)}`.trim());
    return [...named, ...(different.length > MOST_NAMED ? ['…'] : [])].join(', ');
  };
};
