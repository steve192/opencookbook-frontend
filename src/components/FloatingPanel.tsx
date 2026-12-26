import React, {createContext, useContext} from 'react';
import {StyleSheet} from 'react-native';
import {Surface} from 'react-native-paper';
import {stickyOnWeb} from '../styles/CentralStyles';
import {AppScrollView} from './AppScrollView';

const InFloatingPanel = createContext(false);

// Whether a component is drawn inside a floating panel, which already gives it a surface.
export const useInFloatingPanel = () => useContext(InFloatingPanel);

interface Props {
  children: React.ReactNode;
  /** Taller content scrolls inside the panel. */
  maxHeight: number;
}

// A panel floating above the page: rounded, with a shadow, beside what it belongs to.
export const FloatingPanel = (props: Props) => (
  <Surface elevation={3} style={[styles.panel, stickyOnWeb(24), {maxHeight: props.maxHeight}]}>
    <AppScrollView contentContainerStyle={styles.content}>
      <InFloatingPanel.Provider value={true}>{props.children}</InFloatingPanel.Provider>
    </AppScrollView>
  </Surface>
);

const styles = StyleSheet.create({
  panel: {borderRadius: 20, overflow: 'hidden'},
  content: {padding: 8, gap: 12},
});
