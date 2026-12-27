import {useState} from 'react';
import {useGetCollectionsQuery} from '../../api/endpoints/collections';
import {CollectionToFill, collectionsToFill, nameOf} from '../../helper/cookbook';
import {NewCollection, useFillCollection} from '../../helper/useFillCollection';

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

  const idsIn = (collection: CollectionToFill) => [...collection.recipeIds, ...collection.othersRecipeIds];
  const everyOneIn = (ids: number[]) => recipeIds.length > 0 && recipeIds.every((id) => ids.includes(id));
  const someIn = (ids: number[]) => recipeIds.some((id) => ids.includes(id));
  const allIn = (collection: CollectionToFill) => everyOneIn(idsIn(collection));

  const statusOf = (collection: CollectionToFill) => {
    const put = chosen[collection.key];
    if (put || everyOneIn(collection.othersRecipeIds) || (put === undefined && allIn(collection))) {
      return 'checked';
    }
    // Taking them out leaves what others put there.
    return someIn(put === false ? collection.othersRecipeIds : idsIn(collection)) ? 'indeterminate' : 'unchecked';
  };

  const isChanged = (collection: CollectionToFill) => {
    const put = chosen[collection.key];
    return put !== undefined && (put ? !allIn(collection) : someIn(collection.recipeIds));
  };

  const choose = (key: string, put: boolean) => setChosen((earlier) => ({...earlier, [key]: put}));

  const named = (title: string) => all.find((collection) => nameOf(collection) === nameOf({title}));

  // At once, still empty, and chosen: should filling it fail, trying again must not create it twice.
  const create = async (created: NewCollection) => {
    const id = await collections.create(created);
    choose(String(id), true);
    return id;
  };

  return {
    own,
    others,
    statusOf,
    // Only whoever put them there takes them out.
    isFixed: ({key, othersRecipeIds}: CollectionToFill) => !chosen[key] && everyOneIn(othersRecipeIds),
    changed: all.some(isChanged),
    choose,
    // One of that name is chosen rather than created again.
    add: async (title: string) => {
      const same = named(title);
      if (same) {
        choose(same.key, true);
      } else {
        await create({title});
      }
    },
    // A name given with it is one more collection to put them into.
    save: async (savedIds: number[], newTitle = '') => {
      const typed = newTitle === '' ? undefined : named(newTitle);
      if (newTitle !== '' && !typed) {
        await collections.fill({title: newTitle, ownId: await create({title: newTitle})}, savedIds, []);
      }
      // One deleted meanwhile is left out, or it would keep the others from being saved.
      for (const collection of all) {
        const {key, title, ownId} = collection;
        if (collection === typed || chosen[key]) {
          await collections.fill({title, ownId: ownId ?? await create(collection)}, savedIds, []);
        } else if (chosen[key] === false && ownId !== undefined) {
          await collections.fill({title, ownId}, [], savedIds);
        }
      }
    },
  };
};

export type CollectionChoice = ReturnType<typeof useCollectionChoice>;
