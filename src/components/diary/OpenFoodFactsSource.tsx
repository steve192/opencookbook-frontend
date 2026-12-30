import React from 'react';
import {Trans, useTranslation} from 'react-i18next';
import {Linking, Text as RNText} from 'react-native';
import {ODBL_URL, OPEN_FOOD_FACTS_URL} from '../../helper/diary/openFoodFacts';
import {useAppTheme} from '../../styles/CentralStyles';
import {HintText} from '../QuestionSection';

// Its licence asks for this wherever somebody chooses from the data.
export const OpenFoodFactsSource = () => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const link = (url: string) => (
    <RNText accessibilityRole="link" style={{color: colors.primaryText, textDecorationLine: 'underline'}}
      onPress={() => Linking.openURL(url)} />
  );
  return (
    <HintText>
      <Trans t={t} i18nKey="diary.openFoodFacts.source" components={{website: link(OPEN_FOOD_FACTS_URL), licence: link(ODBL_URL)}} />
    </HintText>
  );
};
