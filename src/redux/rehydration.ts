import {UnknownAction} from '@reduxjs/toolkit';
import {REHYDRATE, RehydrateAction} from 'redux-persist';

export const isRehydrationOf = (action: UnknownAction, key: string): action is UnknownAction & RehydrateAction =>
  action.type === REHYDRATE && action.key === key;
