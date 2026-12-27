import {useState} from 'react';
import {
  useChangeCollectionRecipesMutation, useCreateCollectionMutation, useGetCollectionsQuery,
} from '../../api/endpoints/collections';
import {RecipeCollection} from '../../api/types/collections';
import {fillableByHand} from '../../helper/cookbook';

/**
 * Which collections recipes are to be in. Nothing changes before it is saved.
 *
 * @param {number[]} recipeIds the recipes; none for one that does not exist yet
 * @return {object} the collections to choose from, what is chosen, and how to change and save that
 */
export const useCollectionChoice = (recipeIds: number[]) => {
  const collections = fillableByHand(useGetCollectionsQuery().data);
  const [createCollection] = useCreateCollectionMutation();
  const [changeRecipes] = useChangeCollectionRecipesMutation();
  // Only what was tapped: a collection some of the recipes are in stays that way otherwise.
  const [chosen, setChosen] = useState<Record<number, boolean>>({});

  const countIn = (collection: RecipeCollection) => recipeIds.filter((id) => collection.recipeIds.includes(id)).length;
  const allIn = (collection: RecipeCollection) => recipeIds.length > 0 && countIn(collection) === recipeIds.length;

  const statusOf = (collection: RecipeCollection) => {
    if (chosen[collection.id] ?? allIn(collection)) {
      return 'checked';
    }
    return chosen[collection.id] === undefined && countIn(collection) > 0 ? 'indeterminate' : 'unchecked';
  };

  const choose = (id: number, put: boolean) => setChosen((earlier) => ({...earlier, [id]: put}));

  return {
    collections,
    statusOf,
    changed: collections.some((collection) => (chosen[collection.id] ?? allIn(collection)) !== allIn(collection)),
    choose,
    // At once, still empty, and chosen.
    create: async (title: string) => {
      const {id} = await createCollection({title, onStartPage: true, rule: null, hiddenInHouseholdIds: []}).unwrap();
      choose(id, true);
      return id;
    },
    save: async (savedIds: number[]) => {
      for (const [id, put] of Object.entries(chosen)) {
        await changeRecipes({id: Number(id), added: put ? savedIds : [], removed: put ? [] : savedIds}).unwrap();
      }
    },
  };
};

export type CollectionChoice = ReturnType<typeof useCollectionChoice>;
