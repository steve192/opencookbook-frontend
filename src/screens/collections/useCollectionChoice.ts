import {useState} from 'react';
import {useGetCollectionsQuery} from '../../api/endpoints/collections';
import {CollectionToFill, collectionsToFill} from '../../helper/cookbook';
import {useFillCollection} from '../../helper/useFillCollection';

/**
 * Which collections recipes are to be in. Nothing changes before it is saved.
 *
 * @param {number[]} recipeIds the recipes; none for one that does not exist yet
 * @return {object} the collections to choose from, what is chosen, and how to change and save that
 */
export const useCollectionChoice = (recipeIds: number[]) => {
  const {own, others} = collectionsToFill(useGetCollectionsQuery().data);
  const all = [...own, ...others];
  const collections = useFillCollection();
  // Only what was tapped: a collection some of the recipes are in stays that way otherwise.
  const [chosen, setChosen] = useState<Record<string, boolean>>({});

  const everyOneIn = (ids: number[]) => recipeIds.length > 0 && recipeIds.every((id) => ids.includes(id));
  const idsIn = (collection: CollectionToFill) => [...collection.recipeIds, ...collection.othersRecipeIds];
  const allIn = (collection: CollectionToFill) => everyOneIn(idsIn(collection));

  const statusOf = (collection: CollectionToFill) => {
    if (chosen[collection.key] ?? allIn(collection)) {
      return 'checked';
    }
    return chosen[collection.key] === undefined && recipeIds.some((id) => idsIn(collection).includes(id)) ?
      'indeterminate' :
      'unchecked';
  };

  const choose = (key: string, put: boolean) => setChosen((earlier) => ({...earlier, [key]: put}));

  // At once, still empty, and chosen: should filling it fail, trying again must not create it twice.
  const create = async (title: string) => {
    const id = await collections.create(title);
    choose(String(id), true);
    return id;
  };

  return {
    own,
    others,
    statusOf,
    // Only whoever put them there takes them out.
    isFixed: ({othersRecipeIds}: CollectionToFill) => everyOneIn(othersRecipeIds),
    changed: all.some((collection) => (chosen[collection.key] ?? allIn(collection)) !== allIn(collection)),
    choose,
    create,
    save: async (savedIds: number[]) => {
      // One deleted meanwhile is left out, or it would keep the others from being saved.
      for (const {key, title, ownId, othersRecipeIds} of all.filter((collection) => chosen[collection.key] !== undefined)) {
        if (chosen[key]) {
          await collections.fill({title, ownId: ownId ?? await create(title)},
              savedIds.filter((id) => !othersRecipeIds.includes(id)), []);
        } else if (ownId !== undefined) {
          await collections.fill({title, ownId}, [], savedIds);
        }
      }
    },
  };
};

export type CollectionChoice = ReturnType<typeof useCollectionChoice>;
