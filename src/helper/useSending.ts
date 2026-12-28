import {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {errorMessageKey} from './apiErrorMessage';

/**
 * For a popup that stays open until the server knows its answer.
 *
 * @return {object} the way to send something and go on once it arrived, whether that is under way, and what went wrong last
 */
export const useSending = () => {
  const {t} = useTranslation('translation');
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string>();
  const send = <Answer>(request: () => Promise<Answer>, then?: (answer: Answer) => void) => {
    setBusy(true);
    setFailure(undefined);
    request().then(then, (error) => setFailure(t(errorMessageKey(error)))).finally(() => setBusy(false));
  };
  return {busy, failure, send};
};
