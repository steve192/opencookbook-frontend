import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';

// Shows a collection of your cookbook by its key, leaving the page this was asked on.
export const openCollection = (navigation: Pick<NativeStackNavigationProp<MainNavigationProps>, 'popTo'>, collection: string) =>
  navigation.popTo('OverviewScreen', {
    screen: 'RecipesListScreen',
    params: {screen: 'RecipeListDetailScreen', params: {collection, householdId: null}},
  });
