import XDate from 'xdate';
import {toDayKey} from '../weekplan';

export const addDays = (dayKey: string, days: number): string => toDayKey(new XDate(dayKey).addDays(days));
