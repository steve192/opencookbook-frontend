import React from 'react';
import {StyleSheet, View} from 'react-native';
import {ListGroup} from '../ListGroup';
import {OpenFoodFactsSource} from './OpenFoodFactsSource';

// Always a group of its own, so nobody takes its products for those people entered in CookPal.
export const OpenFoodFactsGroup = ({children}: {children: React.ReactNode}) => (
  <View style={styles.group}>
    <ListGroup title="Open Food Facts">{children}</ListGroup>
    <View style={styles.source}><OpenFoodFactsSource /></View>
  </View>
);

const styles = StyleSheet.create({
  group: {gap: 8},
  source: {paddingHorizontal: 16},
});
