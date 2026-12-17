// @vitest-environment happy-dom
import {act, cleanup, renderHook} from '@testing-library/react';
import {LayoutChangeEvent} from 'react-native';
import {afterEach, describe, expect, it} from 'vitest';
import {useLayoutWidth} from './useLayoutWidth';

const laidOutAt = (width: number) => ({nativeEvent: {layout: {x: 0, y: 0, width, height: 10}}}) as LayoutChangeEvent;

afterEach(cleanup);

describe('useLayoutWidth', () => {
  it('knows no width before the first layout', () => {
    expect(renderHook(() => useLayoutWidth()).result.current.width).toBeUndefined();
  });

  it('takes the width a layout reports', () => {
    const {result} = renderHook(() => useLayoutWidth());
    act(() => result.current.onLayout(laidOutAt(320)));
    expect(result.current.width).toBe(320);
  });

  it('keeps the width it had while the view is hidden', () => {
    const {result} = renderHook(() => useLayoutWidth());
    act(() => result.current.onLayout(laidOutAt(320)));
    act(() => result.current.onLayout(laidOutAt(0)));
    expect(result.current.width).toBe(320);
  });
});
