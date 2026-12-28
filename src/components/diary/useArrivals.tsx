import {useIsFocused} from '@react-navigation/native';
import React, {RefObject, useEffect, useEffectEvent, useMemo, useState} from 'react';
import {ViewInstance} from 'react-native';
import {useReducedMotion} from 'react-native-reanimated';
import {DiaryEntry} from '../../api/types/diary';
import {measureView, PageRect} from '../../helper/measureView';
import {entriesArrived} from '../../redux/features/diarySlice';
import {useAppDispatch, useAppSelector} from '../../redux/hooks';
import {useScrollPosition} from '../ScrollPosition';
import {FlightLayer} from './FlightLayer';
import {FlyingEntry} from './FlyingEntry';

/** Until the page that covered this one is gone. */
const PAGE_CHANGE_MILLIS = 350;
/** More would fill the screen; the others land with the last one. */
const MAX_FLYING = 5;

interface Group {
  to: PageRect;
  flying: DiaryEntry[];
  others: DiaryEntry[];
}

/**
 * Lets what was just added fly to where it counts, one after the other. Leaving the page puts off what is still flying.
 *
 * @param {DiaryEntry[]} entries what the day has
 * @param {RefObject<ViewInstance | null>} target where they fly
 * @return {object} the entries that already count, the flights to show, how many landed, and whether more are to come
 */
export const useArrivals = (entries: DiaryEntry[], target: RefObject<ViewInstance | null>) => {
  const dispatch = useAppDispatch();
  const focused = useIsFocused();
  const still = useReducedMotion();
  const scroll = useScrollPosition();
  const announced = useAppSelector((state) => state.diary.arriving);
  const [group, setGroup] = useState<Group>();
  const [landings, setLandings] = useState(0);
  const [landed, arriving] = useMemo(() => [
    entries.filter(({id}) => !announced.includes(id)),
    entries.filter(({id}) => announced.includes(id)),
  ], [entries, announced]);

  if (!focused && group) {
    setGroup(undefined);
  }

  const land = (arrived: DiaryEntry[]) => {
    dispatch(entriesArrived(arrived.map(({id}) => id)));
  };
  const start = useEffectEvent((to: PageRect | undefined) => {
    if (to) {
      setGroup({to, flying: arriving.slice(0, MAX_FLYING), others: arriving.slice(MAX_FLYING)});
    } else {
      land(arriving);
    }
  });
  const showTop = useEffectEvent(() => scroll?.restore(0));

  const waiting = focused && !group && arriving.length > 0;
  useEffect(() => {
    if (!waiting) {
      return;
    }
    let current = true;
    showTop();
    const timer = setTimeout(() => void (still ? Promise.resolve(undefined) : measureView(target.current)).then((to) => {
      if (current) {
        start(to);
      }
    }), PAGE_CHANGE_MILLIS);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [waiting, still, target]);

  const onLanded = ({flying, others}: Group, turn: number) => {
    const last = turn === flying.length - 1;
    land(last ? [flying[turn], ...others] : [flying[turn]]);
    setLandings((count) => count + 1);
    if (last) {
      setGroup(undefined);
    }
  };

  const flights = group && (
    <FlightLayer>
      {group.flying.map((entry, turn) => (
        <FlyingEntry key={entry.id} entry={entry} turn={turn} turns={group.flying.length} to={group.to}
          onLanded={() => onLanded(group, turn)} />
      ))}
    </FlightLayer>
  );
  return {landed, flights, landings, arriving: arriving.length > 0};
};
