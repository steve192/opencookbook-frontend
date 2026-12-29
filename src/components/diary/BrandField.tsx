import {skipToken} from '@reduxjs/toolkit/query';
import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {View} from 'react-native';
import {TextInput} from 'react-native-paper';
import {useGetDiaryBrandsQuery} from '../../api/endpoints/diary';
import {BRAND_MAX_LENGTH} from '../../helper/nameLimits';
import {useDelayed} from '../../helper/useDelayed';
import {useIsOnline} from '../../offline/useIsOnline';
import {ChoiceChips} from '../ChoiceChips';

/** One letter is in nearly every brand. */
const FEWEST_LETTERS = 2;

interface Props {
  value: string;
  onChange: (brand: string) => void;
}

// Who makes a product, with the brands others already entered to pick from.
export const BrandField = ({value, onChange}: Props) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const [typing, setTyping] = useState(false);
  const text = useDelayed(value);
  const {currentData: brands = []} = useGetDiaryBrandsQuery(typing && online && text.length >= FEWEST_LETTERS ? text : skipToken);
  const change = (brand: string, typed: boolean) => {
    onChange(brand);
    setTyping(typed);
  };
  return (
    <View style={{gap: 8}}>
      <TextInput testID='label-brand' mode="outlined" label={t('diary.label.brand')} value={value} maxLength={BRAND_MAX_LENGTH}
        onChangeText={(typed) => change(typed, true)} />
      {typing && brands.length > 0 && !brands.includes(text) &&
        <ChoiceChips values={brands} isChosen={() => false} label={(brand) => brand} onToggle={(brand) => change(brand, false)} />}
    </View>
  );
};
