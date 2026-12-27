import React from 'react';
import {useTranslation} from 'react-i18next';
import {useLoadFailure} from '../offline/useLoadFailure';
import {ListGroup} from './ListGroup';
import {ListRow} from './ListRow';

interface Props {
  title: string;
  /** What reading failed with, if it did. */
  error?: unknown;
  onRetry: () => void;
}

// What a group of a page shows while it has nothing cached: nothing while loading, otherwise why it is missing.
export const GroupFallback = ({title, error, onRetry}: Props) => {
  const {t} = useTranslation('translation');
  const failure = useLoadFailure(error, onRetry);

  return failure && (
    <ListGroup title={title}>
      <ListRow icon={failure.icon} title={failure.message} />
      {failure.retry && <ListRow tone="accent" icon="refresh" title={t('common.retry')} onPress={failure.retry} />}
    </ListGroup>
  );
};
