import React from 'react';
import {StyleSheet, View} from 'react-native';
import {HouseholdMember} from '../../api/types/households';
import {InitialsAvatar} from '../../components/InitialsAvatar';

interface Props {
  members: HouseholdMember[];
  size: number;
  /** What is behind them, seen as a ring around each. */
  background: string;
}

const MOST_SHOWN = 4;

// The first members of a household, overlapping.
export const MemberAvatars = ({members, size, background}: Props) => (
  <View style={styles.row}>
    {members.slice(0, MOST_SHOWN).map((member, index) => (
      <InitialsAvatar key={member.userId} name={member.displayName} size={size}
        style={[styles.ring, {borderColor: background, marginLeft: index > 0 ? -size / 4 : 0}]} />
    ))}
  </View>
);

const styles = StyleSheet.create({
  row: {flexDirection: 'row'},
  ring: {borderWidth: 2},
});
