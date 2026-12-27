import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React from 'react';
import {useTranslation} from 'react-i18next';
import {useGetShoppingRegularsQuery, useSetRegularMutedMutation} from '../../api/endpoints/shopping';
import {ShoppingList, ShoppingRegular} from '../../api/types/shopping';
import {GroupFallback} from '../../components/GroupFallback';
import {ListGroup} from '../../components/ListGroup';
import {SwitchListRow} from '../../components/ListRow';
import {PageFrame} from '../../components/PageFrame';
import {QueryFallback} from '../../components/QueryFallback';
import {ShoppingIcon} from '../../components/shopping/ShoppingIcon';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {useRhythmTexts} from '../../helper/shopping/rhythmTexts';
import {useListName} from '../../helper/shopping/useListName';
import {useShoppingLists} from '../../helper/shopping/useShoppingLists';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {useIsOnline} from '../../offline/useIsOnline';

type Props = NativeStackScreenProps<MainNavigationProps, 'RegularsScreen'>;

// What each list learned it buys regularly, and whether it may suggest it.
export const RegularsScreen = (_props: Props) => {
  const {t} = useTranslation('translation');
  const {lists, known, error, reload} = useShoppingLists();

  if (!known) {
    return <QueryFallback error={error} onRetry={reload} />;
  }
  return (
    <PageFrame grouped>
      {lists.map((list) => <ListRegulars key={list.id} list={list} />)}
      <ListGroup footer={`${t('screens.shopping.regulars.subtitle')} ${t('screens.shopping.regulars.howItLearns')}`} />
    </PageFrame>
  );
};

const ListRegulars = ({list}: {list: ShoppingList}) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const nameOf = useListName();
  const texts = useRhythmTexts();
  const {data: regulars, error, refetch} = useGetShoppingRegularsQuery(list);
  const [setRegularMuted] = useSetRegularMutedMutation();

  const suggest = (regular: ShoppingRegular, suggested: boolean) => {
    setRegularMuted({list, regular, muted: !suggested}).unwrap()
        .catch((cause) => SnackbarUtil.show({message: t(errorMessageKey(cause))}));
  };

  if (!regulars) {
    return <GroupFallback title={nameOf(list)} error={error} onRetry={refetch} />;
  }
  if (regulars.length === 0) {
    return null;
  }
  return (
    <ListGroup title={nameOf(list)}>
      {regulars.map((regular) => (
        <SwitchListRow
          key={regular.id}
          title={regular.name}
          description={[regular.everyDays && texts.every(regular.everyDays),
            regular.lastBoughtAt && texts.lastBought(regular.lastBoughtAt)].filter(Boolean).join('\n')}
          left={<ShoppingIcon icon={regular.icon} aisle={regular.aisle} size={28} />}
          switchLabel={t('screens.shopping.regulars.suggest', {name: regular.name})}
          value={!regular.muted}
          disabled={!online}
          onChange={(suggested) => suggest(regular, suggested)} />
      ))}
    </ListGroup>
  );
};
