import React from 'react';
import {useTranslation} from 'react-i18next';
import {useSetFavouriteMutation} from '../../api/endpoints/recipes';
import {Recipe} from '../../api/types/recipes';
import {FAVOURITE_RED} from '../../components/FavouriteHeart';
import {ImageButton} from '../../components/RecipeImageViewPager';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {useServerWithoutCollections} from '../../helper/useCookbook';
import {useIsOnline} from '../../offline/useIsOnline';

// Makes a recipe a favourite, right on its picture.
export const FavouriteButton = ({recipe}: {recipe: Recipe}) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const withoutFavourites = useServerWithoutCollections();
  const [setFavourite, {isLoading: saving}] = useSetFavouriteMutation();
  const favourite = recipe.favourite === true;

  if (withoutFavourites) {
    return null;
  }

  const toggle = () => {
    // Two changes at once could reach the server in the wrong order.
    if (!saving) {
      setFavourite({recipeId: recipe.id!, favourite: !favourite}).unwrap()
          .catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
    }
  };

  return (
    <ImageButton testID='favourite' icon={favourite ? 'heart' : 'heart-outline'}
      iconColor={favourite ? FAVOURITE_RED : undefined} disabled={!online}
      accessibilityLabel={t('screens.collections.favourite')} accessibilityState={{selected: favourite}}
      onPress={toggle} />
  );
};
