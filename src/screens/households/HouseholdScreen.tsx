import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useCallback} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, IconButton, Text} from 'react-native-paper';
import {
  useGetHouseholdInvitesQuery,
  useGetHouseholdQuery,
  useRemoveHouseholdMemberMutation,
  useRenameHouseholdMutation,
  useRevokeHouseholdInviteMutation,
  useSetHouseholdSharingMutation,
} from '../../api/endpoints/households';
import {useCookbookRecipes} from '../../api/endpoints/recipes';
import {HouseholdInvite, HouseholdMember} from '../../api/types/households';
import {InitialsAvatar} from '../../components/InitialsAvatar';
import {ListGroup} from '../../components/ListGroup';
import {ListRow, SwitchListRow} from '../../components/ListRow';
import {PageFrame} from '../../components/PageFrame';
import {QueryFallback} from '../../components/QueryFallback';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {HOUSEHOLD_NAME_MAX_LENGTH} from '../../helper/nameLimits';
import {PromptUtil} from '../../helper/Prompt';
import {useShoppingSettings} from '../../helper/shopping/useShoppingSettings';
import {shareLink} from '../../helper/shareLink';
import {TextPromptUtil} from '../../helper/TextPrompt';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {useIsOnline} from '../../offline/useIsOnline';
import {useAppTheme} from '../../styles/CentralStyles';
import {MemberAvatars} from './MemberAvatars';
import {useInviteToHousehold} from './useInviteToHousehold';
import {useOwnRecipeCount} from './useOwnRecipeCount';
import {shownLanguage} from '../../i18n/languages';

type Props = NativeStackScreenProps<MainNavigationProps, 'HouseholdScreen'>;

/**
 * One household: what it shares, its members, your sharing switch and its invite links. There are no roles.
 *
 * @param {Props} props the household to show
 * @return {JSX.Element} the household
 */
export const HouseholdScreen = (props: Props) => {
  const {t, i18n} = useTranslation('translation');
  const {colors} = useAppTheme();
  const {provider} = useShoppingSettings();
  const householdId = props.route.params.householdId;
  const online = useIsOnline();

  const {data: household, error: loadError, refetch} = useGetHouseholdQuery(householdId);
  const invites = useGetHouseholdInvitesQuery(householdId).data ?? [];
  const recipeCount = useCookbookRecipes(householdId).data?.length;
  const ownRecipeCount = useOwnRecipeCount();

  const [renameHousehold, renaming] = useRenameHouseholdMutation();
  const [setHouseholdSharing, sharing] = useSetHouseholdSharingMutation();
  const [removeHouseholdMember, removing] = useRemoveHouseholdMemberMutation();
  const {invite, inviting} = useInviteToHousehold({id: householdId, name: household?.name ?? ''});
  const [revokeHouseholdInvite, revoking] = useRevokeHouseholdInviteMutation();
  const controlsDisabled = !online || inviting ||
    [renaming, sharing, removing, revoking].some((request) => request.isLoading);

  const change = useCallback(async (action: () => Promise<unknown>): Promise<boolean> => {
    try {
      await action();
      return true;
    } catch (error) {
      SnackbarUtil.show({message: t(errorMessageKey(error, 'screens.households.saveFailed'))});
      return false;
    }
  }, [t]);

  const rename = useCallback(() => {
    TextPromptUtil.show({
      title: t('screens.households.renameTitle'),
      label: t('screens.households.nameLabel'),
      initialValue: household?.name,
      maxLength: HOUSEHOLD_NAME_MAX_LENGTH,
      confirm: t('common.save'),
      cancel: t('common.cancel'),
      onConfirm: (name) => change(() => renameHousehold({householdId, name}).unwrap()),
    });
  }, [change, household?.name, householdId, t]);

  const revoke = (openInvite: HouseholdInvite) => PromptUtil.show({
    title: t('screens.households.revokeInviteTitle'),
    message: t('screens.households.revokeInviteMessage'),
    destructive: true,
    confirm: t('screens.households.revokeInvite'),
    cancel: t('common.cancel'),
    onConfirm: () => change(() => revokeHouseholdInvite({householdId, inviteId: openInvite.token}).unwrap()),
  });

  const part = (member: HouseholdMember) => PromptUtil.show({
    title: member.me ?
      t('screens.households.leaveTitle', {name: household?.name}) :
      t('screens.households.removeTitle', {name: member.displayName}),
    message: member.me ?
      t('screens.households.leaveMessage') :
      t('screens.households.removeMessage'),
    destructive: true,
    confirm: member.me ? t('screens.households.leave') : t('screens.households.remove'),
    cancel: t('common.cancel'),
    onConfirm: async () => {
      if (await change(() => removeHouseholdMember({householdId, memberUserId: member.userId}).unwrap()) &&
        member.me) {
        props.navigation.goBack();
      }
    },
  });

  if (!household) {
    return <QueryFallback error={loadError} onRetry={refetch} />;
  }

  const me = household.members?.find((member) => member.me);

  return (
    <PageFrame grouped>
      <View style={styles.header}>
        <MemberAvatars members={household.members ?? []} size={64} background={colors.groupedPage} />
        <Text variant="headlineSmall" style={styles.name}>{household.name}</Text>
        <Button mode="contained" icon="account-plus-outline" loading={inviting} disabled={controlsDisabled}
          onPress={invite}>
          {t('screens.households.invite')}
        </Button>
      </View>

      <ListGroup title={t('screens.households.shared')}>
        <ListRow opensPage icon="book-open-variant" title={t('screens.households.cookbook')}
          value={recipeCount === undefined ? undefined : t('screens.households.recipeCount', {count: recipeCount})}
          onPress={() => props.navigation.popTo('OverviewScreen', {screen: 'RecipesListScreen',
            params: {screen: 'RecipeListDetailScreen', pop: true, params: {householdId}}})} />
        <ListRow opensPage icon="calendar" title={t('screens.weekplan.screenTitle')}
          onPress={() => props.navigation.popTo('OverviewScreen', {screen: 'WeeklyScreen'})} />
        {provider !== 'BRING' &&
          <ListRow opensPage icon="cart-outline" title={t('screens.shopping.listsTitle')}
            onPress={() => props.navigation.navigate('ShoppingListsScreen')} />}
      </ListGroup>

      <ListGroup title={t('screens.households.yourCookbook')} footer={t('screens.households.shareExplanation')}>
        <SwitchListRow icon="book-account-outline"
          title={t('screens.households.shareMyRecipes', {count: ownRecipeCount})}
          value={household.shareRecipes}
          disabled={controlsDisabled}
          onChange={(value) => change(() => setHouseholdSharing({householdId, shareRecipes: value}).unwrap())} />
        {household.shareCooking !== undefined &&
          <SwitchListRow icon="pot-steam-outline"
            title={t('screens.households.shareCooking')}
            description={t('screens.households.shareCookingExplanation')}
            value={household.shareCooking}
            disabled={controlsDisabled}
            onChange={(value) => change(() => setHouseholdSharing(
                {householdId, shareRecipes: household.shareRecipes, shareCooking: value}).unwrap())} />}
      </ListGroup>

      <ListGroup title={t('screens.households.members')}>
        {household.members?.map((member) => (
          <ListRow key={member.userId}
            left={<InitialsAvatar name={member.displayName} size={40} />}
            title={member.me ? t('screens.households.you', {name: member.displayName}) : member.displayName}
            description={t(sharingKey(member))}
            right={!member.me &&
              <IconButton icon="account-remove-outline" disabled={controlsDisabled}
                accessibilityLabel={t('common.removeNamed', {name: member.displayName})}
                onPress={() => part(member)} />} />
        ))}
      </ListGroup>

      {invites.length > 0 &&
        <ListGroup title={t('screens.households.invitesTitle')}>
          {invites.map((openInvite) => (
            <ListRow key={openInvite.token} icon="link-variant"
              title={t('screens.households.inviteExpires',
                  {date: new Date(openInvite.expiresAt).toLocaleDateString(shownLanguage(i18n))})}
              description={openInvite.link}
              right={<>
                <IconButton icon="share-variant" accessibilityLabel={t('screens.households.shareInvite')}
                  onPress={() => shareLink(household.name, openInvite.link)} />
                <IconButton icon="link-variant-off" accessibilityLabel={t('screens.households.revokeInvite')}
                  disabled={controlsDisabled} onPress={() => revoke(openInvite)} />
              </>} />
          ))}
        </ListGroup>}

      <ListGroup>
        <ListRow icon="pencil-outline" title={t('screens.households.renameTitle')} disabled={controlsDisabled}
          onPress={rename} />
        {me &&
          <ListRow tone="destructive" icon="exit-to-app" title={t('screens.households.leave')}
            disabled={controlsDisabled} onPress={() => part(me)} />}
      </ListGroup>
    </PageFrame>
  );
};

const styles = StyleSheet.create({
  header: {alignItems: 'center', gap: 12},
  name: {textAlign: 'center'},
});

/**
 * What a member's row says about their cookbook; your own row is phrased at you.
 *
 * @param {HouseholdMember} member whose row it is
 * @return {string} the translation key for the line under their name
 */
const sharingKey = (member: HouseholdMember) => {
  if (member.me) {
    return member.shareRecipes ?
      'screens.households.youShare' as const :
      'screens.households.youDoNotShare' as const;
  }
  return member.shareRecipes ?
    'screens.households.memberSharing' as const :
    'screens.households.memberNotSharing' as const;
};
