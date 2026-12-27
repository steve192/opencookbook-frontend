import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {Surface} from 'react-native-paper';
import {CookbookSearch} from '../components/cookbook/CookbookSearch';
import {useServerWithoutCollections} from '../helper/useCookbook';
import {MainNavigationProps} from '../navigation/NavigationRoutes';
import {useIsOnline} from '../offline/useIsOnline';
import CentralStyles from '../styles/CentralStyles';

type Props = NativeStackScreenProps<MainNavigationProps, 'RecipeSearchScreen'>;

export const RecipeSearchScreen = ({navigation, route}: Props) => {
  const {householdId, filters} = route.params ?? {};
  const online = useIsOnline();
  const canSave = online && !useServerWithoutCollections();
  return (
    <Surface style={CentralStyles.screen}>
      <CookbookSearch
        householdId={householdId}
        initialFilters={filters}
        onRecipePress={({id}) => navigation.push('RecipeScreen', {recipeId: id})}
        onSaveAsCollection={canSave ?
          (chosen) => navigation.navigate('CollectionEditScreen', {filters: chosen}) :
          undefined} />
    </Surface>
  );
};
