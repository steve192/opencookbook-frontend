import React, {useEffect, useState} from 'react';
import {StyleSheet, View} from 'react-native';
import {Portal} from 'react-native-paper';
import Animated from 'react-native-reanimated';
import {Aisle} from '../../api/aisles';
import {PageRect} from '../../helper/measureView';
import {ShoppingItemTile} from './ShoppingItemTile';

export interface TileLook {
  name: string;
  spec: string | null;
  icon: string | null;
  aisle: Aisle;
}

export interface Flight {
  id: string;
  sourceKey: string;
  /** The tile that waits, hidden, until the copy has landed. */
  targetKey: string;
  from: PageRect;
  /** Unknown until the item has its place. */
  to?: PageRect;
  /** The end at a collapsed section's header, where the copy is shrunk to nothing. */
  shrunk?: 'from' | 'to';
  tile: TileLook;
}

interface Props {
  flight: Flight;
  onLanded: (id: string) => void;
}

const DURATION_MILLIS = 350;

// A copy drawn over everything. A CSS transition moves it, which the browser and the UI thread run without
// waiting for JavaScript.
export const FlyingTile = ({flight, onLanded}: Props) => {
  const {from, to, shrunk} = flight;
  const [departed, setDeparted] = useState(false);
  // Growing out of a header, the copy takes its target's size, so it shows only once that is known.
  const frame = shrunk === 'from' ? to : from;

  // A frame after the target is known, so a copy that only shows then is first drawn where it starts.
  useEffect(() => {
    if (!to) {
      return undefined;
    }
    const request = requestAnimationFrame(() => setDeparted(true));
    return () => cancelAnimationFrame(request);
  }, [to]);

  // Timed rather than on transitionend, which reanimated only reports on the web.
  useEffect(() => {
    if (!departed) {
      return undefined;
    }
    const timer = setTimeout(() => onLanded(flight.id), DURATION_MILLIS);
    return () => clearTimeout(timer);
  }, [departed, flight.id, onLanded]);

  if (!frame) {
    return null;
  }
  const at = departed && to ?
    placement(to, frame, shrunk === 'to') :
    placement(from, frame, shrunk === 'from');

  return (
    <Portal>
      <View style={StyleSheet.absoluteFill} pointerEvents="none">
        <Animated.View style={[styles.copy, {
          width: frame.width,
          opacity: at.opacity,
          transform: [{translateX: at.x}, {translateY: at.y}, {scale: at.scale}],
          transitionProperty: ['transform', 'opacity'],
          transitionDuration: DURATION_MILLIS,
          transitionTimingFunction: 'ease-in-out',
        }]}>
          <ShoppingItemTile {...flight.tile} />
        </Animated.View>
      </View>
    </Portal>
  );
};

// Shrunk, the copy's centre meets the end's centre, as scaling keeps the centre in place.
const placement = (end: PageRect, frame: PageRect, shrunk: boolean) => shrunk ?
  {x: end.x + (end.width - frame.width) / 2, y: end.y + (end.height - frame.height) / 2, scale: 0, opacity: 0} :
  {x: end.x, y: end.y, scale: 1, opacity: 1};

const styles = StyleSheet.create({
  copy: {position: 'absolute', left: 0, top: 0},
});
