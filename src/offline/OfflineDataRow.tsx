import React, {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {ActivityIndicator, Icon} from 'react-native-paper';
import XDate from 'xdate';
import {ListRow} from '../components/ListRow';
import {formatDayAndMonth} from '../helper/weekplan';
import {useAppDispatch, useAppSelector} from '../redux/hooks';
import {storageUsage} from './storage';
import {syncForOffline} from './sync';
import {useIsOnline} from './useIsOnline';
import {useAppTheme} from '../styles/CentralStyles';
import {shownLanguage} from '../i18n/languages';

const BYTES_PER_MEGABYTE = 1024 * 1024;

// When the data for offline use was last brought up to date. Pressing it does so now.
export const OfflineDataRow = () => {
  const {t, i18n} = useTranslation('translation');
  const {colors} = useAppTheme();
  const dispatch = useAppDispatch();
  const online = useIsOnline();
  const lastSyncedAt = useAppSelector((state) => state.connectivity.lastSyncedAt);
  const [syncing, setSyncing] = useState(false);
  const [usage, setUsage] = useState<number | null>(null);

  useEffect(() => {
    storageUsage().then(setUsage).catch(() => setUsage(null));
  }, [lastSyncedAt]);

  const syncNow = () => {
    setSyncing(true);
    void dispatch(syncForOffline()).finally(() => setSyncing(false));
  };

  const synced = lastSyncedAt === null ? null : new XDate(lastSyncedAt);
  const lines = [
    synced ?
      t('offline.lastSynced', {time: `${formatDayAndMonth(synced, shownLanguage(i18n))} ${synced.toString('HH:mm')}`}) :
      t('offline.neverSynced'),
    ...(usage === null ? [] : [t('offline.storageUsed', {size: usage / BYTES_PER_MEGABYTE})]),
  ];

  return (
    <ListRow icon="cloud-sync-outline" title={t('offline.settingsTitle')} description={lines.join('\n')}
      disabled={!online || syncing}
      accessibilityLabel={[t('offline.settingsTitle'), syncing ? t('offline.syncing') : t('offline.syncNow'), ...lines].join(', ')}
      right={syncing ? <ActivityIndicator size={22} /> : <Icon source="sync" size={22} color={colors.primaryText} />}
      onPress={syncNow} />
  );
};
