import React from 'react';
import {useTranslation} from 'react-i18next';
import {FoodOrProduct} from '../../api/types/diary';
import {MACROS} from '../../helper/diary/macros';
import {unitSymbol, useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {formatNutrient} from '../../helper/nutrition';
import {ListRow} from '../ListRow';
import {HintText} from '../QuestionSection';
import {FoodThumbnail} from './FoodThumbnail';

interface Props {
  food: FoodOrProduct;
  /** Whether to say more than its calories, for telling two alike apart. */
  withMacros?: boolean;
  testID?: string;
  onPress: () => void;
}

export const FoodRow = ({food, withMacros, testID, onPress}: Props) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const per100 = t('diary.food.per100', {energy: texts.kcal(food.nutrients.energyKcal ?? 0), unit: unitSymbol(food.unit)});
  return (
    <ListRow testID={testID} title={food.name} left={<FoodThumbnail picture={food.picture} />} onPress={onPress}
      description={[food.brand, per100].filter(Boolean).join(' · ')}
      below={withMacros &&
        <HintText>
          {MACROS.map(({key, label}) => `${t(label)} ${formatNutrient(food.nutrients[key], 'g', texts.locale)}`).join(' · ')}
        </HintText>} />
  );
};
