import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Searchbar} from 'react-native-paper';
import XDate from 'xdate';
import {useGetEarlierDishesQuery} from '../../api/endpoints/diaryCooking';
import {EarlierDish} from '../../api/types/diaryCooking';
import {FoodThumbnail} from '../../components/diary/FoodThumbnail';
import {PortionSheet} from '../../components/diary/PortionSheet';
import {ListGroup} from '../../components/ListGroup';
import {ListRow} from '../../components/ListRow';
import {PageFrame} from '../../components/PageFrame';
import {HintText} from '../../components/QuestionSection';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useDelayed} from '../../helper/useDelayed';
import {formatWeekdayAndDate} from '../../helper/weekplan';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';

type Props = NativeStackScreenProps<MainNavigationProps, 'DiaryEarlierScreen'>;

// Everything cooked at home before a day, the latest first.
export const DiaryEarlierScreen = ({navigation, route}: Props) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const {day, meal} = route.params;
  const [typed, setTyped] = useState('');
  const [asked, setAsked] = useState<EarlierDish>();
  const query = useDelayed(typed);
  const {data: dishes, error, isFetching} = useGetEarlierDishesQuery({before: day, query});
  return (
    <PageFrame grouped>
      <Searchbar testID='earlier-search' value={typed} onChangeText={setTyped} loading={isFetching} placeholder={t('diary.earlier.search')} />
      {dishes && dishes.length > 0 &&
        <ListGroup>
          {dishes.map((dish) => (
            <ListRow key={dish.dishId ?? `${dish.recipeId}-${dish.cookedOn}`} testID='earlier-dish' title={texts.dishName(dish)}
              description={formatWeekdayAndDate(new XDate(dish.cookedOn), texts.locale)}
              left={<FoodThumbnail recipeId={dish.recipeId} picture={dish.picture} />} onPress={() => setAsked(dish)} />
          ))}
        </ListGroup>}
      {dishes?.length === 0 && <HintText>{t(query === '' ? 'diary.earlier.none' : 'diary.add.nothing')}</HintText>}
      {error && <HintText>{t(errorMessageKey(error))}</HintText>}
      {asked &&
        <PortionSheet of={{...asked, plannedMealId: null}} day={day} meal={meal} onAdded={navigation.goBack} onClose={() => setAsked(undefined)} />}
    </PageFrame>
  );
};
