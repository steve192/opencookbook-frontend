import {useChangeCollectionRecipesMutation, useCreateCollectionMutation} from '../api/endpoints/collections';
import {useHouseholds} from './useHouseholds';
import {CollectionToFill} from './cookbook';

export type NewCollection = Pick<CollectionToFill, 'title' | 'shownIn'>;

/**
 * Puts recipes into collections. One you do not have yet is created first, as yours.
 *
 * @return {object} how to create an empty collection, and how to change what is in one
 */
export const useFillCollection = () => {
  const {households} = useHouseholds();
  const [createCollection] = useCreateCollectionMutation();
  const [changeRecipes] = useChangeCollectionRecipesMutation();

  const create = async ({title, shownIn}: NewCollection) => {
    // A name somebody else gave is not for households that do not know it.
    const hiddenInHouseholdIds = shownIn ? households.map(({id}) => id).filter((id) => !shownIn.includes(id)) : [];
    return (await createCollection({title, onStartPage: true, rule: null, hiddenInHouseholdIds}).unwrap()).id;
  };

  const fill = async (collection: NewCollection & Pick<CollectionToFill, 'ownId'>, added: number[], removed: number[]) => {
    const id = collection.ownId ?? await create(collection);
    await changeRecipes({id, added, removed}).unwrap();
  };

  return {create, fill};
};
