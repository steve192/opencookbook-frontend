import {useRef, useState} from 'react';
import {LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance} from 'react-native';

/** Closer than this it counts as the end, as rounding may leave a pixel or two. */
const NEARLY = 16;

/**
 * Whether a scroll view shows its end, which it does at once where everything fits.
 *
 * @return {object} whether it does, the way there, and the props for the scroll view
 */
export const useScrolledToEnd = () => {
  const ref = useRef<ScrollViewInstance>(null);
  const measured = useRef({height: 0, content: 0, offset: 0});
  const [atEnd, setAtEnd] = useState(false);
  const measure = (changed: Partial<typeof measured.current>) => {
    measured.current = {...measured.current, ...changed};
    const {height, content, offset} = measured.current;
    setAtEnd(height > 0 && offset + height >= content - NEARLY);
  };
  return {
    atEnd,
    scrollToEnd: () => ref.current?.scrollToEnd({animated: true}),
    scrollProps: {
      ref,
      scrollEventThrottle: 16,
      onLayout: ({nativeEvent}: LayoutChangeEvent) => measure({height: nativeEvent.layout.height}),
      onContentSizeChange: (_width: number, content: number) => measure({content}),
      onScroll: ({nativeEvent}: NativeSyntheticEvent<NativeScrollEvent>) => measure({offset: nativeEvent.contentOffset.y}),
    },
  };
};
