import React from 'react';
import {StyleSheet} from 'react-native';
import {Surface} from 'react-native-paper';
import CentralStyles, {useAppTheme} from '../styles/CentralStyles';
import {ScrollViewWithPosition} from './ScrollPosition';

interface Props {
  children: React.ReactNode;
  /** Children, counted as React.Children.toArray counts them, that stay on top while the page scrolls. */
  stickyHeaderIndices?: number[];
  /** For a page of ListGroups, which stand out from its background. */
  grouped?: boolean;
}

// The frame of a page of cards and forms: scrolling, and as wide as the rest of the app's content.
export const PageFrame = ({children, stickyHeaderIndices, grouped}: Props) => {
  const {colors} = useAppTheme();
  return (
    <Surface style={[CentralStyles.screen, grouped && {backgroundColor: colors.groupedPage}]}>
      <ScrollViewWithPosition stickyHeaderIndices={stickyHeaderIndices}
        contentContainerStyle={[CentralStyles.contentContainer, styles.page, grouped && styles.grouped]}>
        {children}
      </ScrollViewWithPosition>
    </Surface>
  );
};

const styles = StyleSheet.create({
  page: {gap: 20},
  // Narrower, so what a row shows on the right stays near its title.
  grouped: {gap: 24, maxWidth: 640},
});
