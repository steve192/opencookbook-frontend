import {useEffect} from 'react';
import {useGetOpenDishesQuery} from '../../api/endpoints/diary';
import {todayKey} from '../../helper/weekplan';

interface Props {
  recipeId: number;
  onTrack: (dishId: number) => void;
}

// Goes on with the dish somebody comes back to, whenever it was started. Asks nothing.
export const JoinCooking = ({recipeId, onTrack}: Props) => {
  const {currentData: dishes} = useGetOpenDishesQuery(todayKey());
  const dishId = dishes?.find((dish) => dish.recipeId === recipeId && dish.state === 'COOKING')?.dishId;

  useEffect(() => {
    if (dishId != null) {
      onTrack(dishId);
    }
  }, [dishId]);

  return null;
};
