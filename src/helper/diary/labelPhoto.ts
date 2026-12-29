import {handover} from '../handover';

/** Hands the photo of a nutrition table to the form its values go into. */
export const {hold: holdLabelPhoto, take: takeLabelPhoto} = handover<string>();
