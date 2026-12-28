import {diaryEndpoints} from '../api/endpoints/diary';
import {diaryChanged, oldestDiaryChangeSent} from './features/diarySlice';
import {registerOutbox} from './outbox';

export const registerDiaryListeners = () => registerOutbox({
  isFilledBy: diaryChanged.match,
  oldest: ({diary}) => diary.unsent[0],
  send: (change, dispatch) => change.kind === 'SAVE' ?
    dispatch(diaryEndpoints.saveDiaryEntry.initiate(change.entry)) :
    dispatch(diaryEndpoints.deleteDiaryEntry.initiate({id: change.id, day: change.day})),
  sent: oldestDiaryChangeSent,
});
