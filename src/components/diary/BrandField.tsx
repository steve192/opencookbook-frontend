import {skipToken} from '@reduxjs/toolkit/query';
import React, {useRef, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Divider, Text, TextInput, TouchableRipple} from 'react-native-paper';
import {useGetDiaryBrandsQuery} from '../../api/endpoints/diary';
import {BRAND_MAX_LENGTH} from '../../helper/nameLimits';
import {textAround} from '../../helper/textAround';
import {useDelayed} from '../../helper/useDelayed';
import {useIsOnline} from '../../offline/useIsOnline';
import {useAppTheme} from '../../styles/CentralStyles';

/** One letter is in nearly every brand. */
const FEWEST_LETTERS = 2;
const MOST_SHOWN = 5;

interface SuggestionProps {
  brand: string;
  typed: string;
  onPress: () => void;
}

const Suggestion = ({brand, typed, onPress}: SuggestionProps) => {
  const {colors} = useAppTheme();
  const [before, match, after] = textAround(brand, typed);
  return (
    <TouchableRipple onPress={onPress} accessibilityRole="button">
      <View style={styles.suggestion}>
        <Text variant="bodyLarge">
          {before}
          <Text variant="bodyLarge" style={[styles.typed, {color: colors.primaryText}]}>{match}</Text>
          {after}
        </Text>
      </View>
    </TouchableRipple>
  );
};

interface Props {
  value: string;
  onChange: (brand: string) => void;
}

// Who makes a product, with the brands others already entered to pick from.
export const BrandField = ({value, onChange}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const online = useIsOnline();
  const [typing, setTyping] = useState(false);
  const list = useRef<React.ComponentRef<typeof View>>(null);
  const text = useDelayed(value);
  const {currentData = []} = useGetDiaryBrandsQuery(typing && online && text.length >= FEWEST_LETTERS ? text : skipToken);
  const brands = typing && !currentData.includes(text) ? currentData.slice(0, MOST_SHOWN) : [];
  const change = (brand: string, typed: boolean) => {
    onChange(brand);
    setTyping(typed);
  };
  return (
    <View>
      <TextInput testID='label-brand' mode="outlined" label={t('diary.label.brand')} value={value} maxLength={BRAND_MAX_LENGTH}
        outlineStyle={brands.length > 0 && styles.above} onChangeText={(typed) => change(typed, true)}
        onBlur={({nativeEvent}) => {
          // In browsers, pressing a suggestion takes the focus before it counts as pressed.
          const pressed = (nativeEvent as unknown as FocusEvent).relatedTarget;
          if (!pressed || !(list.current as unknown as HTMLElement | null)?.contains(pressed as Node)) {
            setTyping(false);
          }
        }} />
      {brands.length > 0 &&
        <View ref={list} testID='brand-suggestions' style={[styles.list, {borderColor: colors.primary, backgroundColor: colors.background}]}>
          {brands.map((brand, index) => (
            <React.Fragment key={brand}>
              {index > 0 && <Divider style={styles.divider} />}
              <Suggestion brand={brand} typed={text} onPress={() => change(brand, false)} />
            </React.Fragment>
          ))}
        </View>}
    </View>
  );
};

const styles = StyleSheet.create({
  above: {borderBottomLeftRadius: 0, borderBottomRightRadius: 0},
  list: {borderWidth: 2, borderTopWidth: 0, borderBottomLeftRadius: 10, borderBottomRightRadius: 10, overflow: 'hidden'},
  suggestion: {minHeight: 48, justifyContent: 'center', paddingHorizontal: 16, paddingVertical: 8},
  typed: {fontWeight: 'bold'},
  divider: {marginHorizontal: 16},
});
