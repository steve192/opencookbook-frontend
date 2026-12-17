import {useCallback, useState} from 'react';
import {LayoutChangeEvent} from 'react-native';

/**
 * The width a view was laid out at. A hidden view keeps the width it had, as it reports 0.
 *
 * @return {object} the width, undefined before the first layout, and the onLayout to pass the view
 */
export const useLayoutWidth = () => {
  const [width, setWidth] = useState<number>();
  const onLayout = useCallback((event: LayoutChangeEvent) => {
    const laidOut = event.nativeEvent.layout.width;
    if (laidOut > 0) {
      setWidth(laidOut);
    }
  }, []);
  return {width, onLayout};
};
