import React, {ReactNode, useEffect, useState} from 'react';
import {StyleProp, StyleSheet, ViewStyle} from 'react-native';
import {Swiper, SwiperSlide} from 'swiper/react';
import 'swiper/swiper-bundle.css';

interface Props {
    selectedIndex: number,
    onIndexChange: (index: number) => void,
    style?: StyleProp<ViewStyle>,
    children: ReactNode | ReactNode[],
}

// A column, so that a scroll view inside is no higher than the page and scrolls.
const SLIDE_STYLE = {display: 'flex', flexDirection: 'column', height: '100%', width: '100%', overflow: 'hidden'} as const;

export const ViewPager = (props: Props) => {
  const [swiperInstance, setSwiperInstance] = useState<any>();

  useEffect(() => {
    if (!swiperInstance) {
      return;
    }
    // Guard against swipe -> onSlideChange -> onIndexChange -> setState -> effect
    // -> slideTo loops when the parent's selectedIndex is already in sync.
    if (swiperInstance.activeIndex !== props.selectedIndex) {
      swiperInstance.slideTo(props.selectedIndex);
    }
  }, [props.selectedIndex, swiperInstance]);

  // toArray already assigns stable .key values (".0", ".1", ...) and reuses any
  // explicit keys the caller passed on the child, so we just propagate those
  // instead of fabricating index-based keys here.
  const slides = React.Children.toArray(props.children).map((child) => (
    <SwiperSlide
      key={React.isValidElement(child) && child.key != null ? child.key : undefined}
      style={SLIDE_STYLE}>
      {child}
    </SwiperSlide>
  ));

  // Swiper is a DOM component: it forwards `style` straight onto a <div>, which
  // needs a single plain object. Handing React DOM the React Native array form
  // makes it walk the array's numeric indices and assign them onto
  // CSSStyleDeclaration, which throws. Flattening first is what bridges the two
  // style models -- and it collapses `undefined` entries, so callers that pass
  // no style are handled too.
  const containerStyle = StyleSheet.flatten([
    {height: '100%', width: '100%', zIndex: -1},
    props.style,
  ]) as React.CSSProperties;

  return (
    <Swiper
      onSwiper={setSwiperInstance}
      style={containerStyle}
      slidesPerView={1}
      spaceBetween={0}
      onSlideChange={(swiper) => {
        if (swiper.activeIndex !== props.selectedIndex) {
          props.onIndexChange(swiper.activeIndex);
        }
      }}
    >
      {slides}
    </Swiper>
  );
};
