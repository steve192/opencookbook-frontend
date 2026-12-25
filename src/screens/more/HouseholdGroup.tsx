import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Text} from 'react-native-paper';
import {useGetHouseholdQuery} from '../../api/endpoints/households';
import {Household} from '../../api/types/households';
import {IconBadge} from '../../components/IconBadge';
import {ListGroup} from '../../components/ListGroup';
import {ListRow} from '../../components/ListRow';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {useIsOnline} from '../../offline/useIsOnline';
import {useAppTheme} from '../../styles/CentralStyles';
import {MemberAvatars} from '../households/MemberAvatars';
import {useHouseholds} from '../households/useHouseholds';
import {useInviteToHousehold} from '../households/useInviteToHousehold';
import {useStartHousehold} from '../households/useStartHousehold';

interface Props {
  onOpen: (householdId: string) => void;
}

// Your households, or what one is good for while you have none.
export const HouseholdGroup = ({onOpen}: Props) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const {households, known, error, refetch} = useHouseholds();
  const {start, starting} = useStartHousehold(onOpen);

  if (!known) {
    return online && !error ? null : (
      <ListGroup title={t('screens.households.screenTitle')}>
        <ListRow icon={online ? 'alert-circle-outline' : 'cloud-off-outline'}
          title={online ? t(errorMessageKey(error)) : t('offline.notCached')} />
        {online && <ListRow tone="accent" icon="refresh" title={t('common.retry')} onPress={refetch} />}
      </ListGroup>
    );
  }
  if (households.length === 0) {
    return <HouseholdIntroduction disabled={!online || starting} loading={starting} onStart={start} />;
  }
  return (
    <ListGroup title={t('screens.households.screenTitle')}>
      {households.map((household) =>
        <HouseholdRow key={household.id} household={household} onPress={() => onOpen(household.id)} />)}
      {households.length === 1 && <InviteRow household={households[0]} />}
      <ListRow tone="accent" icon="plus" title={t('screens.households.startAnother')} disabled={!online || starting}
        onPress={start} />
    </ListGroup>
  );
};

const HouseholdRow = ({household, onPress}: {household: Household, onPress: () => void}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  // The list says how many members there are, not who.
  const {data} = useGetHouseholdQuery(household.id);
  return (
    <ListRow opensPage icon="account-group" title={household.name}
      description={t('screens.households.memberCount', {count: household.memberCount})}
      right={<MemberAvatars members={data?.members ?? []} size={32} background={colors.groupedCard} />}
      onPress={onPress} />
  );
};

const InviteRow = ({household}: {household: Household}) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const {invite, inviting} = useInviteToHousehold(household);
  return (
    <ListRow tone="accent" icon="account-plus-outline" title={t('screens.households.invite')}
      disabled={!online || inviting} onPress={invite} />
  );
};

const HouseholdIntroduction = (props: {disabled: boolean, loading: boolean, onStart: () => void}) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  return (
    <ListGroup title={t('screens.households.screenTitle')}>
      <View style={styles.introduction}>
        <View style={styles.pitch}>
          <IconBadge icon="account-group" size={48} />
          <View style={styles.pitchText}>
            <Text variant="titleMedium">{t('screens.households.introTitle')}</Text>
            <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{t('screens.households.introText')}</Text>
          </View>
        </View>
        <Button mode="contained" disabled={props.disabled} loading={props.loading} onPress={props.onStart}>
          {t('screens.households.create')}
        </Button>
      </View>
    </ListGroup>
  );
};

const styles = StyleSheet.create({
  introduction: {padding: 16, gap: 16},
  pitch: {flexDirection: 'row', alignItems: 'center', gap: 16},
  pitchText: {flex: 1},
});
