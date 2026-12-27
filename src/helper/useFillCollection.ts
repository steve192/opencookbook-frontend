import {useChangeCollectionRecipesMutation, useCreateCollectionMutation} from '../api/endpoints/collections';
import {CollectionToFill} from './cookbook';

/**
 * Puts recipes into collections. One you do not have yet is created first, as yours.
 *
 * @return {object} how to create an empty collection, and how to change what is in one
 */
export const useFillCollection = () => {
  const [createCollection] = useCreateCollectionMutation();
  const [changeRecipes] = useChangeCollectionRecipesMutation();

  const create = async (title: string) =>
    (await createCollection({title, onStartPage: true, rule: null, hiddenInHouseholdIds: []}).unwrap()).id;

  const fill = async ({ownId, title}: Pick<CollectionToFill, 'ownId' | 'title'>, added: number[], removed: number[]) => {
    const id = ownId ?? await create(title);
    await changeRecipes({id, added, removed}).unwrap();
  };

  return {create, fill};
};
