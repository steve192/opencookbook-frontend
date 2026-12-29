import {useTranslation} from 'react-i18next';
import {useSetDiaryTargetMutation} from '../../api/endpoints/diary';
import {StoredDiaryTarget} from '../../api/types/diary';
import {errorMessageKey} from '../apiErrorMessage';
import {SnackbarUtil} from '../GlobalSnackbar';
import {todayKey} from '../weekplan';

/**
 * @param {Function} onSaved called once the server has it
 * @return {object} the way to save a target that counts from today, and whether that is going on
 */
export const useSaveTarget = (onSaved: () => void) => {
  const {t} = useTranslation('translation');
  const [setTarget, {isLoading: saving}] = useSetDiaryTargetMutation();
  const save = (target: StoredDiaryTarget) => {
    setTarget({...target, validFrom: todayKey()}).unwrap()
        .then(onSaved)
        .catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
  };
  return {save, saving};
};
