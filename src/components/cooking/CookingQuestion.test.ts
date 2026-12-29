// @vitest-environment happy-dom
import {cleanup, render, waitFor} from '@testing-library/react';
import {ComponentProps, createElement} from 'react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {CookingQuestion} from './CookingQuestion';
import {Popup} from '../Popup';

const known: {current: object | null, remembered: object | null} = {current: null, remembered: null};
const reading = {fails: false};
const startCooking = vi.fn();

vi.mock('react-native-paper', () => ({Portal: ({children}: {children: unknown}) => children, Text: () => null}));
vi.mock('react-native', () => ({View: () => null}));
vi.mock('react-i18next', () => ({useTranslation: () => ({t: (key: string) => key})}));
vi.mock('../../api/endpoints/diaryCooking', () => ({
  useGetRecipeDishesQuery: () => reading.fails ? {isError: true} : {currentData: known, isError: false},
  useStartCookingMutation: () => [startCooking],
}));
vi.mock('../../styles/CentralStyles', () => ({useAppTheme: () => ({colors: {}})}));
vi.mock('../OptionCard', () => ({OptionCard: () => null}));
vi.mock('../Popup', () => ({Popup: vi.fn(() => null)}));
vi.mock('../QuestionSection', () => ({HintText: () => null}));
vi.mock('./useDifferencesText', () => ({useDifferencesText: () => () => ''}));

const onTrack = vi.fn();
const ask = (forDiary: boolean, servings = 2) => render(createElement(CookingQuestion, {
  recipe: {id: 1}, servings, forDiary, onTrack, onJustCook: vi.fn(), onBack: vi.fn(),
} as unknown as ComponentProps<typeof CookingQuestion>));

describe('the question before cooking', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(known, {current: null, remembered: null});
    reading.fails = false;
    startCooking.mockReturnValue({unwrap: () => Promise.resolve({id: 7})});
  });
  afterEach(cleanup);

  it('is not needed for a meal from the diary nobody changed before', async () => {
    ask(true);

    await waitFor(() => expect(onTrack).toHaveBeenCalledWith(7));
    expect(startCooking).toHaveBeenCalledTimes(1);
    expect(Popup).not.toHaveBeenCalled();
  });

  it('comes back where that fails', async () => {
    startCooking.mockReturnValue({unwrap: () => Promise.reject(new Error('offline'))});
    ask(true);

    await waitFor(() => expect(Popup).toHaveBeenCalled());
    expect(startCooking).toHaveBeenCalledTimes(1);
  });

  it('is asked as well where nobody can tell what was cooked before', () => {
    reading.fails = true;
    ask(false);

    expect(Popup).toHaveBeenCalled();
  });

  it.each([[0, 1], [250, 100]])('tracks a recipe for %i as one for %i', (servings, cookedFor) => {
    ask(true, servings);

    expect(startCooking).toHaveBeenCalledWith(expect.objectContaining({servings: cookedFor}));
  });

  it.each([['whether to track', false, null], ['which way', true, {servings: 2}]])('asks %s', (_what, forDiary, remembered) => {
    known.remembered = remembered;
    ask(forDiary);

    expect(Popup).toHaveBeenCalled();
    expect(startCooking).not.toHaveBeenCalled();
  });
});
