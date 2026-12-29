import React from 'react';
import {Pressable, StyleProp, View, ViewStyle} from 'react-native';
import {TextInput} from 'react-native-paper';

interface Props {
  label: string;
  value: string;
  dense?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  onPress: () => void;
}

// Looks like a text field, but pressing it opens something to choose from.
export const ChoiceField = ({label, value, dense, style, testID, onPress}: Props) => (
  <Pressable testID={testID} style={style} onPress={onPress}>
    <View pointerEvents="none">
      {/* Display only: a field that can take focus gets it from Android without a tap */}
      <TextInput label={label} dense={dense} mode="outlined" editable={false} value={value} />
    </View>
  </Pressable>
);
