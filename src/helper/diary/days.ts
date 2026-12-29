import XDate from 'xdate';
import {toDayKey} from '../weekplan';

export const addDays = (dayKey: string, days: number): string => toDayKey(new XDate(dayKey).addDays(days));

export const daysBetween = (from: string, to: string): number => Math.round(new XDate(from).diffDays(new XDate(to)));
