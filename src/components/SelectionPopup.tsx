import React, {useState} from 'react';
import {Keyboard, StyleProp, ViewStyle} from 'react-native';
import {ChoiceField} from './ChoiceField';
import {Option, SelectionPopupModal} from './SelectionPopupModal';


interface Props {
    value: string,
    label: string,
    options: Option[],
    onValueChanged?: (newValue: Option) => void,
    dense?: boolean,
    style?: StyleProp<ViewStyle>
}


export const SelectionPopup = (props: Props) => {
  const [modalVisible, setModalVisible] = useState<boolean>(false);


  const openModal = () => {
    setModalVisible(true);
  };

  // Android hands the focus of a removed field to the field at the top of the screen, so the
  // search field gives it up before the modal unmounts.
  const closeModal = () => {
    Keyboard.dismiss();
    setModalVisible(false);
  };


  const applySelection = (selectedValue: Option) => {
    props.onValueChanged?.(selectedValue);
    closeModal();
  };


  return (
    <>
      <ChoiceField label={props.label} value={props.value} dense={props.dense} style={props.style} onPress={openModal} />

      {modalVisible && <SelectionPopupModal
        title={props.label}
        modalVisible={modalVisible}
        options={props.options}
        onClose={closeModal}
        onSelection={applySelection}
      />
      }
    </>
  );
};


