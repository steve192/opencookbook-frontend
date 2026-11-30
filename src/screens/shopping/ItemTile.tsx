import React from 'react';
import {ViewInstance} from 'react-native';
import {ShoppingItemTile} from '../../components/shopping/ShoppingItemTile';
import {ShoppingItem} from '../../api/types/shopping';

interface Props {
  item: ShoppingItem;
  /** Recently bought: quieter, and without the amount. */
  muted?: boolean;
  selected?: boolean;
  hidden: boolean;
  viewRef: (view: ViewInstance | null) => void;
  onPress: (item: ShoppingItem) => void;
  onLongPress: (item: ShoppingItem) => void;
}

// Memoised, so typing or a flight re-renders only the tiles whose item changed; the callbacks must be stable.
export const ItemTile = React.memo(function ItemTile(
    {item, muted, selected, hidden, viewRef, onPress, onLongPress}: Props) {
  return (
    <ShoppingItemTile name={item.name} spec={muted ? null : item.spec} icon={item.icon} aisle={item.aisle}
      muted={muted} selected={selected} prioritized={item.prioritized} hidden={hidden} viewRef={viewRef}
      onPress={() => onPress(item)} onLongPress={() => onLongPress(item)} />
  );
});
