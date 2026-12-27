import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {useTranslation} from 'react-i18next';

import {Button, List, Surface} from 'react-native-paper';
import {usePlanTarget} from '../../components/PlanTargetDialog';
import {QueryFallback} from '../../components/QueryFallback';
import {actionsSide, iconSide, SideAction} from '../../components/listSides';
import {ScreenFooter} from '../../components/ScreenFooter';
import {
  useCreateShoppingListMutation, useDeleteShoppingListMutation, useRenameShoppingListMutation,
} from '../../api/endpoints/shopping';
import {ShoppingList} from '../../api/types/shopping';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {PromptUtil} from '../../helper/Prompt';
import {listIcon} from '../../helper/shopping/lists';
import {useListName} from '../../helper/shopping/useListName';
import {useShoppingLists} from '../../helper/shopping/useShoppingLists';
import {TextPromptUtil} from '../../helper/TextPrompt';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {useIsOnline} from '../../offline/useIsOnline';
import CentralStyles from '../../styles/CentralStyles';
import {useHouseholds} from '../households/useHouseholds';
import {AppScrollView} from '../../components/AppScrollView';

type Props = NativeStackScreenProps<MainNavigationProps, 'ShoppingListsScreen'>;

const NAME_MAX_LENGTH = 64;

// Your lists and your households': start one, rename one, or delete one that is not a default list.
export const ShoppingListsScreen = (props: Props) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const [createShoppingList] = useCreateShoppingListMutation();
  const [renameShoppingList] = useRenameShoppingListMutation();
  const [deleteShoppingList] = useDeleteShoppingListMutation();
  const {lists, known, error: loadError, reload} = useShoppingLists();
  const {households} = useHouseholds();
  const scope = usePlanTarget(households);
  const nameOf = useListName();

  const run = (action: () => Promise<unknown>) => {
    action()
        .then(reload)
        .catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
  };

  const askName = (title: string, initialValue: string, onConfirm: (name: string) => void) =>
    TextPromptUtil.show({title, label: t('screens.shopping.listName'), initialValue, maxLength: NAME_MAX_LENGTH,
      confirm: t('common.save'), cancel: t('common.cancel'), onConfirm});

  const create = (householdId: string | undefined) =>
    askName(t('screens.shopping.newList'), '', (name) =>
      run(() => createShoppingList({name, householdId: householdId ?? null}).unwrap()));

  const rename = (list: ShoppingList) =>
    askName(t('screens.shopping.rename'), nameOf(list), (name) => run(() => renameShoppingList({list, name}).unwrap()));

  const remove = (list: ShoppingList) => PromptUtil.show({
    title: t('screens.shopping.deleteList'),
    message: t('screens.shopping.deleteListMessage', {name: nameOf(list)}),
    confirm: t('common.delete'),
    cancel: t('common.cancel'),
    destructive: true,
    onConfirm: () => run(() => deleteShoppingList(list).unwrap()),
  });

  // A default list can be renamed but never deleted.
  const actionsOf = (list: ShoppingList): SideAction[] => [
    {icon: 'pencil-outline', label: t('screens.shopping.rename'), onPress: () => rename(list), disabled: !online},
    ...(list.defaultList ? [] :
      [{icon: 'delete-outline', label: t('screens.shopping.deleteList'), onPress: () => remove(list),
        disabled: !online}]),
  ];

  if (!known) {
    return <QueryFallback error={loadError} onRetry={reload} />;
  }

  return (
    <Surface style={CentralStyles.screen}>
      <AppScrollView>
        {lists.map((list) => (
          <List.Item
            key={list.id}
            title={nameOf(list)}
            description={list.householdName ?? undefined}
            left={iconSide(listIcon(list))}
            right={actionsSide(actionsOf(list))} />
        ))}
      </AppScrollView>
      <ScreenFooter>
        <Button key="new" mode="contained" icon="plus" disabled={!online}
          onPress={() => scope.choose(t('screens.shopping.whoseList'), create)}>
          {t('screens.shopping.newList')}
        </Button>
      </ScreenFooter>
      {scope.dialog}
    </Surface>
  );
};
