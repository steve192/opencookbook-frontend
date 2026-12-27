import React from 'react';
import {Pressable, StyleSheet, View} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {FAVOURITES_KEY} from '../helper/cookbook';
import {CollectionRow} from '../helper/recipeListRows';
import {FavouriteHeart} from './FavouriteHeart';
import {RecipeImageComponent} from './RecipeImageComponent';

// One collection of a cookbook, wearing the picture of its first recipe.
export const CollectionTile = ({collection, onPress}: {collection: CollectionRow, onPress: () => void}) => (
  <Pressable testID='collectionListItem' accessibilityRole='button' style={styles.tile} onPress={onPress}>
    <RecipeImageComponent useThumbnail uuid={collection.coverImageUuid} />
    <View style={styles.shade}>
      <Text numberOfLines={2} style={styles.title}>{collection.title}</Text>
      <View style={styles.foot}>
        <Text style={styles.count}>{collection.recipeCount}</Text>
        {collection.key === FAVOURITES_KEY && <FavouriteHeart size={16} />}
        {collection.icon && <Icon source={collection.icon} size={16} color="white" />}
      </View>
    </View>
  </Pressable>
);

// White on the darkened picture, whatever the theme.
const styles = StyleSheet.create({
  tile: {flex: 1, margin: 4, borderRadius: 14, overflow: 'hidden'},
  shade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.45)',
    padding: 10,
    justifyContent: 'space-between',
  },
  title: {color: 'white', fontWeight: 'bold', fontSize: 13, lineHeight: 17},
  foot: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center'},
  count: {color: 'white'},
});
