import React from 'react';
import {StyleSheet, View} from 'react-native';
import {Portal} from 'react-native-paper';

// Above the whole page, for what flies across it: nothing to press, nothing to read out.
export const FlightLayer = ({children}: {children: React.ReactNode}) => (
  <Portal>
    <View style={styles.layer} aria-hidden>{children}</View>
  </Portal>
);

const styles = StyleSheet.create({
  layer: {...StyleSheet.absoluteFill, pointerEvents: 'none', overflow: 'hidden'},
});
