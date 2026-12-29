import React, {useMemo, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {List, Searchbar} from 'react-native-paper';
import {searchByName} from '../helper/nameSearch';
import {withPortal} from '../helper/withPortal';
import {DataProvider, LayoutProvider, RecyclerListView} from 'recyclerlistview';
import {Popup} from './Popup';


export interface Option {
    key: string;
    value: string;
    newlyCreated?: boolean;
}

interface ListItemData {
  option: Option
}

interface Props {
    modalVisible: boolean;
    /** In the order they are offered in while nothing is typed. */
    options: Option[];
    onClose: () => void;
    title: string;
    onSelection: (selectedValue: Option) => void;
}


export const SelectionPopupModal = withPortal(function SelectionPopupModal(props: Props) {
  const [value, setValue] = useState<string>('');


  const {t} = useTranslation('translation');

  const onSearchInputChange = (newText: string) => {
    setValue(newText);
  };
  const found = useMemo(() => value === '' ? props.options : searchByName(props.options, value, (option) => option.value),
      [props.options, value]);

  const getListItemData = (): ListItemData[] => {
    let listItems: ListItemData[] = value.length > 0 ?
      [{option: {key: '', value: t('common.createNamed', {name: value}), newlyCreated: true}}] : [];
    if (found.length > 0) {
      found.forEach((item) => {
        listItems.push({option: item});
      });
    }

    // Filter distinct values (user cannot distinct keys anyhow)
    const presentKeys: string[] = [];
    listItems = listItems.filter((item) => {
      if (presentKeys.includes(item.option.value)) {
        return false;
      }
      presentKeys.push(item.option.value);
      return true;
    });

    // Dont show empty values
    return listItems.filter((item) => item.option.value !== '');
  };

  const dataProvider = new DataProvider((r1, r2) => {
    return r1.key !== r2.key;
  }).cloneWithRows(getListItemData());

  const renderRow = (type: string|number, data: ListItemData) => <List.Item
    style={{width: 1000}} // Just enough to fill parent, value does not matter as its cut
    title={data.option.value}
    onPress={() => data.option.newlyCreated ? props.onSelection({key: '', value: value, newlyCreated: true}) : props.onSelection(data.option)} />;

  return (
    <Popup tall title={props.title} onDismiss={props.onClose}>
      <Searchbar autoFocus placeholder={props.title} value={value} onChangeText={onSearchInputChange} />
      {dataProvider.getSize() > 0 && <RecyclerListView
        style={{flex: 1}}
        keyboardShouldPersistTaps={true}
        rowRenderer={renderRow}
        dataProvider={dataProvider}
        forceNonDeterministicRendering={true}
        layoutProvider={new LayoutProvider(
            (index) => {
              return 0; // Does not matter as only single type is used
            },
            (type, dim, index) => {
              dim.width = 1000; // Just enough to fill parent, value does not matter
              dim.height = 40; // Does not matter because of nonDeterministicRendering?
            },
        )}
      >
      </RecyclerListView>}
    </Popup>
  );
});


