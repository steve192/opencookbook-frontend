import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {DiaryMeal, MealShares} from '../../api/types/diary';
import {
  MealSplit, mostWeekendExtra, SHARE_STEP, sharedAmong, shareOf, splitAmong, splitOf, TargetDivision, usualWeekendExtra, weekOf, withShare,
} from '../../helper/diary/targets';
import {EnergyAndMacros} from '../../helper/diary/macros';
import {useDiaryMeals} from '../../helper/diary/useDiaryMeals';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {mealTypeLabel} from '../../helper/mealTypes';
import {CountStepper} from '../CountStepper';
import {ListGroup} from '../ListGroup';
import {ListRow, RadioListRow} from '../ListRow';

const SPLITS: MealSplit[] = ['EVEN', 'MORNING', 'EVENING'];

export const SPLIT_TEXTS = {
  EVEN: {title: 'diary.division.even', description: 'diary.division.evenHint'},
  MORNING: {title: 'diary.division.morning', description: 'diary.division.morningHint'},
  EVENING: {title: 'diary.division.evening', description: 'diary.division.eveningHint'},
} as const satisfies Record<MealSplit, unknown>;

interface Props {
  /** What an average day has. */
  target: EnergyAndMacros;
  division: TargetDivision;
  onChange: (division: TargetDivision) => void;
}

// How a day's calories fall on its meals and on the days of a week. Protein, carbohydrates and fat go along.
export const DivisionFields = (props: Props) => {
  const {division, onChange} = props;
  const meals = useDiaryMeals();
  return (
    <>
      {meals.length > 1 &&
        <MealFields {...props} meals={meals} shares={division.mealShares && sharedAmong(division.mealShares, meals)}
          onChange={(mealShares) => onChange({...division, mealShares})} />}
      <WeekendFields {...props} extra={division.weekendExtraPercent}
        onChange={(weekendExtraPercent) => onChange({...division, weekendExtraPercent})} />
    </>
  );
};

interface MealProps extends Pick<Props, 'target'> {
  meals: DiaryMeal[];
  shares: MealShares | null;
  onChange: (shares: MealShares | null) => void;
}

const MealFields = ({target, meals, shares, onChange}: MealProps) => {
  const {t} = useTranslation('translation');
  const [ownShares, setOwnShares] = useState(shares !== null && splitOf(shares, meals) === undefined);
  const split = shares === null || ownShares ? undefined : splitOf(shares, meals);
  const choose = (chosen: MealShares | null) => {
    setOwnShares(false);
    onChange(chosen);
  };
  return (
    <>
      <ListGroup radio title={t('diary.division.meals')} footer={t('diary.division.noRightWay')}>
        <RadioListRow title={t('diary.division.none')} description={t('diary.division.noneHint')} checked={shares === null}
          onPress={() => choose(null)} />
        {SPLITS.map((each) => (
          <RadioListRow key={each} title={t(SPLIT_TEXTS[each].title)} description={t(SPLIT_TEXTS[each].description)}
            checked={each === split} onPress={() => choose(splitAmong(each, meals))} />
        ))}
        <RadioListRow title={t('diary.division.own')} description={t('diary.division.ownHint')}
          checked={shares !== null && split === undefined} onPress={() => {
            setOwnShares(true);
            onChange(shares ?? splitAmong('EVEN', meals));
          }} />
      </ListGroup>
      {shares &&
        <ListGroup flush>
          {meals.map((meal) => (
            <ShareRow key={meal} meal={meal} rest={meals.at(-1)!} shares={shares} energyKcal={target.energyKcal ?? 0} onChange={(changed) => {
              setOwnShares(true);
              onChange(changed);
            }} />
          ))}
        </ListGroup>}
    </>
  );
};

interface ShareRowProps {
  meal: DiaryMeal;
  /** The last one, which takes what the others leave. */
  rest: DiaryMeal;
  shares: MealShares;
  energyKcal: number;
  onChange: (shares: MealShares) => void;
}

const ShareRow = ({meal, rest, shares, energyKcal, onChange}: ShareRowProps) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const name = mealTypeLabel(t, meal);
  const share = shareOf(shares, meal);
  const energy = texts.kcal(energyKcal * share / 100);
  const percent = t('diary.division.percent', {percent: share});
  if (meal === rest) {
    return <ListRow flush title={name} description={`${percent} · ${t('diary.division.rest')}`} value={energy} />;
  }
  const less = withShare(shares, meal, -SHARE_STEP, rest);
  const more = withShare(shares, meal, SHARE_STEP, rest);
  return (
    <View style={styles.stepper}>
      <CountStepper label={`${name} · ${percent}`} value={energy}
        decreaseLabel={t('diary.division.lessFor', {name})} increaseLabel={t('diary.division.moreFor', {name})}
        canDecrease={less !== undefined} canIncrease={more !== undefined}
        onDecrease={() => less && onChange(less)} onIncrease={() => more && onChange(more)} />
    </View>
  );
};

interface WeekendProps extends Pick<Props, 'target'> {
  extra: number;
  onChange: (extra: number) => void;
}

const WeekendFields = ({target, extra, onChange}: WeekendProps) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const most = mostWeekendExtra(target.energyKcal);
  const {weekday, weekend} = weekOf(target, extra);
  return (
    <>
      <ListGroup radio title={t('diary.division.weekend')} footer={most === 0 ? t('diary.division.tooLittle') : t('diary.division.sameWeek')}>
        <RadioListRow title={t('diary.division.everyDay')} checked={extra === 0} onPress={() => onChange(0)} />
        <RadioListRow title={t('diary.division.moreAtWeekend')} description={t('diary.division.moreAtWeekendHint')} disabled={most === 0}
          checked={extra > 0} onPress={() => extra === 0 && onChange(usualWeekendExtra(target.energyKcal))} />
      </ListGroup>
      {extra > 0 &&
        <ListGroup flush>
          <View style={styles.stepper}>
            <CountStepper label={t('diary.division.saturdaySunday')} value={`+${t('diary.division.percent', {percent: extra})}`}
              decreaseLabel={t('diary.portion.less')} increaseLabel={t('diary.portion.more')}
              canDecrease={extra > SHARE_STEP} canIncrease={extra + SHARE_STEP <= most}
              onDecrease={() => onChange(extra - SHARE_STEP)} onIncrease={() => onChange(extra + SHARE_STEP)} />
          </View>
          <ListRow flush title={t('diary.division.mondayToFriday')} value={texts.kcal(weekday.energyKcal ?? 0)} />
          <ListRow flush title={t('diary.division.saturdaySunday')} value={texts.kcal(weekend.energyKcal ?? 0)} />
        </ListGroup>}
    </>
  );
};

const styles = StyleSheet.create({
  stepper: {paddingHorizontal: 16, paddingVertical: 4},
});
