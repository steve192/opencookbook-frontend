import React from 'react';
import {StyleSheet, useWindowDimensions, View} from 'react-native';
import {Surface} from 'react-native-paper';
import {useWindowSize} from '../../helper/useWindowSize';
import CentralStyles, {stickyOnWeb} from '../../styles/CentralStyles';
import {FloatingPanel} from '../FloatingPanel';
import {PageFrame} from '../PageFrame';
import {ScrollViewWithPosition} from '../ScrollPosition';

interface Props {
  children: React.ReactNode;
  /** The result: floating beside the questions where the screen is wide enough, below them elsewhere. */
  result: React.ReactNode;
  /** The child, counted as React.Children.toArray counts them, that stays on top while the page scrolls. */
  stickyIndex?: number;
}

// The app header and the space above and below the panel.
const PANEL_MARGIN_PX = 140;

// Beside the floating result the page scrolls as a whole, so only the web can keep a child on top there.
const STICKY = [stickyOnWeb(0), {zIndex: 1}];

// A tool's page: on wide screens the result floats beside the questions, as a configurator shows the price.
export const ToolFrame = (props: Props) => {
  const {height} = useWindowDimensions();
  const windowSize = useWindowSize();
  const children = React.Children.toArray(props.children);
  if (windowSize !== 'wide') {
    return (
      <PageFrame stickyHeaderIndices={props.stickyIndex != null ? [props.stickyIndex] : undefined}>
        {children}{props.result}
      </PageFrame>
    );
  }
  return (
    <Surface style={CentralStyles.screen}>
      <ScrollViewWithPosition>
        <View style={CentralStyles.columns}>
          <View style={[CentralStyles.mainColumn, styles.questions]}>
            {children.map((child, index) => index === props.stickyIndex ?
              <View key="sticky" style={STICKY}>{child}</View> : child)}
          </View>
          <View style={CentralStyles.sideColumn}>
            <FloatingPanel maxHeight={height - PANEL_MARGIN_PX}>{props.result}</FloatingPanel>
          </View>
        </View>
      </ScrollViewWithPosition>
    </Surface>
  );
};

const styles = StyleSheet.create({
  questions: {gap: 20},
});
