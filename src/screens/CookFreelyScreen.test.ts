// @vitest-environment happy-dom
import {cleanup, render} from '@testing-library/react';
import {ComponentProps, createElement} from 'react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {useCookedDish} from '../helper/diary/useCookedDish';
import {CookFreelyScreen} from './CookFreelyScreen';

const meal = {dishId: 7, plannedMealId: 'meal', state: 'COOKING'};
const setParams = vi.fn();

vi.mock('../api/endpoints/diary', () => ({useGetOpenDishesQuery: () => ({currentData: [meal]})}));
vi.mock('../api/endpoints/diaryCooking', () => ({}));
vi.mock('../helper/diary/useCookedDish', () => ({useCookedDish: vi.fn(() => ({}))}));
vi.mock('../components/QueryFallback', () => ({QueryFallback: () => null}));
vi.mock('../components/cooking/CookedIngredients', () => ({}));
vi.mock('../components/cooking/DishTotal', () => ({}));
vi.mock('../components/cooking/FinishedDish', () => ({}));
vi.mock('../components/cooking/useIngredientDialog', () => ({}));
vi.mock('../components/cooking/WeighDish', () => ({}));
vi.mock('../components/CountStepper', () => ({}));
vi.mock('../components/PageFrame', () => ({}));
vi.mock('../components/QuestionSection', () => ({}));
vi.mock('../components/ScreenFooter', () => ({}));
vi.mock('../helper/GlobalSnackbar', () => ({}));
vi.mock('../styles/CentralStyles', () => ({default: {}}));
vi.mock('react-native', () => ({StyleSheet: {create: (styles: unknown) => styles}}));
vi.mock('react-native-paper', () => ({}));

const screen = (params: object) => createElement(CookFreelyScreen, {
  navigation: {setParams}, route: {params: {plannedMealId: 'meal', ...params}},
} as unknown as ComponentProps<typeof CookFreelyScreen>);

describe('cooking a planned meal without a recipe', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    meal.state = 'COOKING';
  });
  afterEach(cleanup);

  it('joins the dish somebody else started, and stays with it once that is eaten from', () => {
    const {rerender} = render(screen({}));
    expect(setParams).toHaveBeenCalledWith({dishId: 7});

    meal.state = 'FINISHED';
    rerender(screen({dishId: 7}));
    expect(useCookedDish).toHaveBeenLastCalledWith(7);
  });
});
