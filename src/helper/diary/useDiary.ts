import {skipToken} from '@reduxjs/toolkit/query';
import {useCallback, useMemo} from 'react';
import {useTranslation} from 'react-i18next';
import {useGetDiaryWeekQuery} from '../../api/endpoints/diary';
import {DatedDiaryTarget, DiaryEntry, StoredDiaryTarget} from '../../api/types/diary';
import {diaryChanged, entriesAdded} from '../../redux/features/diarySlice';
import {useAppDispatch, useAppSelector} from '../../redux/hooks';
import {newClientId} from '../clientId';
import {SnackbarUtil} from '../GlobalSnackbar';
import {VibrationUtils} from '../VibrationUtil';
import {todayKey, weekKeyOf} from '../weekplan';
import {NewDiaryEntry, withUnsent} from './entries';
import {averageTargetOn} from './targets';
import {useFoodDiary} from './useFoodDiary';

const NO_TARGETS: DatedDiaryTarget[] = [];

/**
 * A week of the diary, with what the server does not know yet.
 *
 * @param {string | undefined} weekKey the week's Monday; undefined reads nothing
 * @return {object} its entries, undefined while the week was never read, and every target there was
 */
export const useDiaryWeek = (weekKey: string | undefined) => {
  // currentData, as data would still be the week shown before while this one was not read.
  const {currentData, error, refetch, isFetching} = useGetDiaryWeekQuery(weekKey ?? skipToken);
  const unsent = useAppSelector((state) => state.diary.unsent);
  const entries = useMemo(() => currentData &&
    withUnsent(currentData.entries, unsent).filter(({day}) => weekKeyOf(day) === weekKey), [currentData, unsent, weekKey]);
  return {entries, targets: currentData?.targets ?? NO_TARGETS, error, refetch, isFetching};
};

export const useDiaryDay = (day: string) => {
  const week = useDiaryWeek(weekKeyOf(day));
  const entries = useMemo(() => week.entries?.filter((entry) => entry.day === day), [week.entries, day]);
  return {...week, entries};
};

/**
 * @param {string} [day] the day it counts on, today if left out
 * @return {StoredDiaryTarget | undefined} the target of an average day, for somebody who keeps a diary
 */
export const useDiaryTarget = (day = todayKey()): StoredDiaryTarget | undefined => {
  const {on} = useFoodDiary();
  const {targets} = useDiaryWeek(on ? weekKeyOf(todayKey()) : undefined);
  return averageTargetOn(targets, day);
};

export const useDiaryChanges = () => {
  const {t} = useTranslation('translation');
  const dispatch = useAppDispatch();

  const save = useCallback((entry: DiaryEntry) => {
    dispatch(diaryChanged({kind: 'SAVE', entry}));
  }, [dispatch]);

  /** Quietly where the diary opens and shows it; `told` where somebody stays, `undoable` for more than they could check. */
  const add = useCallback((entries: NewDiaryEntry[], feedback?: 'told' | 'undoable') => {
    const added = entries.map((entry) => ({...entry, id: newClientId()}));
    dispatch(entriesAdded(added.map(({id}) => id)));
    added.forEach(save);
    VibrationUtils.tap();
    if (!feedback) {
      return;
    }
    SnackbarUtil.show({
      aboveFooter: true,
      message: added.length === 1 ?
        t('diary.entry.added', {name: added[0].name}) :
        t('diary.entry.severalAdded', {count: added.length}),
      ...(feedback === 'undoable' && {
        action: t('common.undo'),
        onAction: () => added.forEach(({id, day}) => dispatch(diaryChanged({kind: 'DELETE', id, day}))),
      }),
    });
  }, [dispatch, save, t]);

  const remove = useCallback((entry: DiaryEntry) => {
    dispatch(diaryChanged({kind: 'DELETE', id: entry.id, day: entry.day}));
    SnackbarUtil.show({
      message: t('diary.entry.removed', {name: entry.name}),
      action: t('common.undo'),
      onAction: () => save(entry),
    });
  }, [dispatch, save, t]);

  return {add, save, remove};
};
