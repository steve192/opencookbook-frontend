// @vitest-environment happy-dom
import {act, cleanup, render} from '@testing-library/react';
import {ComponentProps, createElement} from 'react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {CookingQuestion} from '../components/cooking/CookingQuestion';
import {CookingSteps} from '../components/cooking/CookingSteps';
import {JoinCooking} from '../components/cooking/JoinCooking';
import {TrackedCooking} from '../components/cooking/TrackedCooking';
import {GuidedCookingScreen} from './GuidedCookingScreen';

const account = {keepsDiary: true, asks: true, serverLevel: 9, online: true};
const askWhetherCooked = vi.fn();
const withUndo = vi.fn();

vi.mock('../api/endpoints/recipes', () => ({
  useRecipe: () => ({data: {id: 1, servings: 4, preparationSteps: ['Stir'], neededIngredients: [], lastCookedOn: null}}),
}));
vi.mock('../components/cooking/CookingQuestion', () => ({CookingQuestion: vi.fn(() => null)}));
vi.mock('../components/cooking/CookingSteps', () => ({CookingSteps: vi.fn(() => null)}));
vi.mock('../components/cooking/JoinCooking', () => ({JoinCooking: vi.fn(() => null)}));
vi.mock('../components/cooking/NothingForStep', () => ({NothingForStep: () => null}));
vi.mock('../components/cooking/TrackedCooking', () => ({TrackedCooking: vi.fn(() => null)}));
vi.mock('../components/IngredientChecklist', () => ({IngredientChecklist: () => null}));
vi.mock('../components/QueryFallback', () => ({QueryFallback: () => null}));
vi.mock('../helper/diary/useFoodDiary', () => ({useFoodDiary: () => ({on: account.keepsDiary})}));
vi.mock('../helper/useCheckedIngredients', () => ({useCheckedIngredients: () => ({checked: [], toggle: vi.fn()})}));
vi.mock('../helper/useCookedQuestion', () => ({
  useAskWhetherCooked: () => askWhetherCooked,
  useMarkAsCooked: () => ({withUndo}),
}));
vi.mock('../offline/useIsOnline', () => ({useIsOnline: () => account.online}));
vi.mock('../redux/hooks', () => ({
  useAppSelector: (select: (state: unknown) => unknown) =>
    select({diary: {askWhenCooking: account.asks}, serverApiLevel: {server: {level: account.serverLevel}}}),
}));

type Props = ComponentProps<typeof GuidedCookingScreen>;
const screen = (params: object = {}) => createElement(GuidedCookingScreen, {
  navigation: {goBack: vi.fn()}, route: {params: {recipeId: 1, ...params}},
} as unknown as Props);
const question = () => vi.mocked(CookingQuestion).mock.lastCall![0];
const finish = () => vi.mocked(CookingSteps).mock.lastCall![0].onFinish();

describe('cooking mode', () => {
  beforeEach(() => {
    Object.assign(account, {keepsDiary: true, asks: true, serverLevel: 9, online: true});
    vi.clearAllMocks();
  });
  afterEach(cleanup);

  it.each([
    ['without a diary', {keepsDiary: false}],
    ['on a server that cannot track', {serverLevel: 8}],
  ])('asks only afterwards whether it was cooked %s', (_, changed) => {
    Object.assign(account, changed);
    render(screen());
    finish();

    expect(CookingQuestion).not.toHaveBeenCalled();
    expect(askWhetherCooked).toHaveBeenCalled();
  });

  it('does not start asking once a connection comes back', () => {
    account.online = false;
    const {rerender} = render(screen());
    account.online = true;
    rerender(screen());

    expect(CookingQuestion).not.toHaveBeenCalled();
  });

  it('asks nothing at all where that is turned off', () => {
    account.asks = false;
    render(screen());
    finish();

    expect(CookingQuestion).not.toHaveBeenCalled();
    expect(askWhetherCooked).not.toHaveBeenCalled();
    expect(withUndo).toHaveBeenCalled();
  });

  it('marks the recipe as cooked after "just cook"', () => {
    render(screen());
    act(() => question().onJustCook());
    finish();

    expect(askWhetherCooked).not.toHaveBeenCalled();
    expect(withUndo).toHaveBeenCalled();
  });

  it('tracks a meal picked in the diary even where asking is turned off', () => {
    account.asks = false;
    render(screen({forDiary: true, plannedMealId: 'm1'}));
    expect(question().forDiary).toBe(true);
    act(() => question().onTrack(7));

    expect(vi.mocked(TrackedCooking).mock.lastCall![0]).toMatchObject({dishId: 7, plannedMealId: 'm1'});
  });

  it('tracks the dish it was answered with', () => {
    render(screen());
    act(() => question().onTrack(7));

    expect(vi.mocked(TrackedCooking).mock.lastCall![0].dishId).toBe(7);
  });

  it('only joins in when a timer brings somebody back to a step', () => {
    render(screen({initialStep: 2}));
    expect(CookingQuestion).not.toHaveBeenCalled();
    act(() => vi.mocked(JoinCooking).mock.lastCall![0].onTrack(7));

    expect(vi.mocked(TrackedCooking).mock.lastCall![0].dishId).toBe(7);
  });
});
