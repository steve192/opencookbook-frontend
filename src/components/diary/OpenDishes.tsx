import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Button} from 'react-native-paper';
import {useGetOpenDishesQuery} from '../../api/endpoints/diary';
import {useRecipe} from '../../api/endpoints/recipes';
import {DiaryEntry, DiaryMeal, OpenDish} from '../../api/types/diary';
import {isInDiary, servingOf, total} from '../../helper/diary/dishes';
import {recipeEntry, usualMeal} from '../../helper/diary/entries';
import {useDiaryChanges} from '../../helper/diary/useDiary';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {todayKey} from '../../helper/weekplan';
import {ListGroup} from '../ListGroup';
import {ListRow} from '../ListRow';
import {FoodThumbnail} from './FoodThumbnail';
import {PortionSheet} from './PortionSheet';

interface RowProps {
  dish: OpenDish;
  onAskHowMuch: () => void;
  onAddPlate: (plate: NonNullable<OpenDish['plate']>) => void;
}

const OpenDishRow = ({dish, onAskHowMuch, onAddPlate}: RowProps) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const {data: recipe} = useRecipe(dish.recipeId);
  const energy = recipe && servingOf(recipe)?.energyKcal;
  const {plate} = dish;
  const serving = energy == null ? undefined : t('diary.open.serving', {energy: texts.kcal(energy)});
  const description = plate ?
    t('diary.open.plate', {name: plate.servedBy, amount: texts.grams(total(plate.grams))}) :
    serving;
  return (
    <ListRow title={dish.title} description={description} left={<FoodThumbnail recipeId={dish.recipeId} />}
      onPress={onAskHowMuch}
      right={plate?.nutrients ?
        <Button compact mode="contained" testID='add-plate' onPress={() => onAddPlate(plate)}>{t('diary.open.add')}</Button> :
        <Button compact mode="contained-tonal" testID='how-much' onPress={onAskHowMuch}>{t('diary.open.add')}</Button>} />
  );
};

interface Props {
  day: string;
  /** Left out, the time of day decides. */
  meal?: DiaryMeal;
  /** What is in the diary that day. */
  entries: DiaryEntry[];
}

// What was planned or cooked for a day and is not in the diary yet.
export const OpenDishes = ({day, meal, entries}: Props) => {
  const {t} = useTranslation('translation');
  const {add} = useDiaryChanges();
  const {currentData: dishes} = useGetOpenDishesQuery(day);
  const [asked, setAsked] = useState<OpenDish>();
  const open = dishes?.filter((dish) => !isInDiary(entries, dish)) ?? [];

  const addPlate = ({recipeId, title, plannedMealId}: OpenDish, {grams, nutrients}: NonNullable<OpenDish['plate']>) =>
    add(recipeEntry({recipeId, name: title, plannedMealId}, total(grams), 'GRAM', nutrients!, day,
        meal ?? usualMeal(day)));

  return (
    <>
      {open.length > 0 &&
        <ListGroup title={t(day === todayKey() ? 'diary.open.today' : 'diary.open.thatDay')}>
          {open.map((dish) => (
            <OpenDishRow key={dish.plannedMealId ?? `${dish.recipeId}-${dish.cookedOn}`} dish={dish}
              onAskHowMuch={() => setAsked(dish)} onAddPlate={(plate) => addPlate(dish, plate)} />
          ))}
        </ListGroup>}
      {asked &&
        <PortionSheet of={{...asked, plate: asked.plate?.grams}} day={day} meal={meal} onClose={() => setAsked(undefined)} />}
    </>
  );
};
