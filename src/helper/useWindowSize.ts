import {useWindowDimensions} from 'react-native';

/** Narrow is a phone held upright; wide has room for two columns. */
export type WindowSize = 'narrow' | 'medium' | 'wide';

const MEDIUM_PX = 600;
const WIDE_PX = 960;

export const useWindowSize = (): WindowSize => {
  const {width} = useWindowDimensions();
  if (width >= WIDE_PX) {
    return 'wide';
  }
  return width >= MEDIUM_PX ? 'medium' : 'narrow';
};
