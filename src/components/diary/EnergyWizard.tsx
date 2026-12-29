import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Portal, Surface, Text} from 'react-native-paper';
import {StoredDiaryTarget} from '../../api/types/diary';
import {typedAmount} from '../../helper/typedNumber';
import {
  ACTIVITIES, Activity, ACTIVITY_FACTORS, ADULT_AGE, Body, Goal, goalsFor, isAdultBody, KCAL_STEP, kcalFor, LOWEST_KCAL,
  proteinPerKg, RESTING_ENERGY, Sex, targetWithProtein,
} from '../../helper/diary/energyNeed';
import {MOST_KCAL} from '../../helper/diary/entries';
import {EnergyAndMacros} from '../../helper/diary/macros';
import {dividedLike, divisionOf, TargetDivision} from '../../helper/diary/targets';
import {useDiaryTarget} from '../../helper/diary/useDiary';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useServerWithFirstDiary} from '../../helper/diary/useServerWithFirstDiary';
import CentralStyles, {useAppTheme} from '../../styles/CentralStyles';
import {ChoiceChips} from '../ChoiceChips';
import {CountStepper} from '../CountStepper';
import {ListGroup} from '../ListGroup';
import {RadioListRow} from '../ListRow';
import {Notice} from '../Notice';
import {PageFrame} from '../PageFrame';
import {Popup} from '../Popup';
import {HintText} from '../QuestionSection';
import {ScreenFooter} from '../ScreenFooter';
import {StepProgressBar} from '../StepProgressBar';
import {AmountField} from './AmountField';
import {DivisionFields} from './DivisionFields';
import {typedEnergyOf} from './EnergyFields';
import {TargetFields, targetFrom} from './TargetFields';

type Step = 'you' | 'day' | 'goal' | 'result' | 'division' | 'ownNumber';

const STEPS: Step[] = ['you', 'day', 'goal', 'result', 'division'];

const SEXES: Sex[] = ['FEMALE', 'MALE'];

const SEX_TEXTS = {FEMALE: 'diary.wizard.female', MALE: 'diary.wizard.male'} as const;

const DAY_TEXTS = {
  SITTING: {title: 'diary.wizard.sitting', description: 'diary.wizard.sittingHint'},
  OUT_AND_ABOUT: {title: 'diary.wizard.outAndAbout', description: 'diary.wizard.outAndAboutHint'},
  ON_THE_MOVE: {title: 'diary.wizard.onTheMove', description: 'diary.wizard.onTheMoveHint'},
  VERY_ACTIVE: {title: 'diary.wizard.veryActive', description: 'diary.wizard.veryActiveHint'},
} as const;

const GOAL_TEXTS = {KEEP: 'diary.wizard.keep', LOSE: 'diary.wizard.lose', TRACK: 'diary.wizard.track'} as const;

const RESULT_TEXTS = {KEEP: 'diary.wizard.toKeep', LOSE: 'diary.wizard.toLose', TRACK: 'diary.wizard.track'} as const;

const NO_TARGET: StoredDiaryTarget = {energyKcal: null, protein: null, carbohydrates: null, fat: null};

interface Props {
  /** Called with the finished target; without numbers for somebody who just keeps track. */
  onDone: (target: StoredDiaryTarget) => void;
  doneLabel: string;
  saving: boolean;
}

// Works out the calories somebody needs. What they say about their body stays in here.
export const EnergyWizard = ({onDone, doneLabel, saving}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const [step, setStep] = useState<Step>('you');
  const [sex, setSex] = useState<Sex>();
  const [typed, setTyped] = useState({age: '', heightCm: '', weightKg: ''});
  const [activity, setActivity] = useState<Activity>();
  const [chosenGoal, setChosenGoal] = useState<Goal>('KEEP');
  const [adjusted, setAdjusted] = useState<number>();
  const [ownNumber, setOwnNumber] = useState(typedEnergyOf(undefined));
  const [undivided, setUndivided] = useState<{amounts: EnergyAndMacros, from: Step}>();
  const [chosenDivision, setChosenDivision] = useState<TargetDivision>();
  const current = useDiaryTarget();
  const serverCannotDivide = useServerWithFirstDiary();
  const steps = serverCannotDivide ? STEPS.filter((each) => each !== 'division') : STEPS;
  const [formulaShown, setFormulaShown] = useState(false);

  const age = typedAmount(typed.age);
  const body: Partial<Body> = {sex, age, heightCm: typedAmount(typed.heightCm), weightKg: typedAmount(typed.weightKg)};
  const tooYoung = age !== undefined && age >= 6 && age < ADULT_AGE;
  const adult = isAdultBody(body) ? body : undefined;

  const back = {you: undefined, day: 'you', goal: 'day', result: 'goal', ownNumber: 'you',
    division: undivided?.from} as const satisfies Record<Step, Step | undefined>;
  const previous = back[step];

  const layout = (content: React.ReactNode, next: {label: string, disabled?: boolean, onPress: () => void}) => (
    <Surface style={[CentralStyles.screen, {backgroundColor: colors.groupedPage}]}>
      {step !== 'ownNumber' && <StepProgressBar progress={(steps.indexOf(step) + 1) / steps.length} />}
      <PageFrame grouped>{content}</PageFrame>
      <ScreenFooter>
        {previous && <Button disabled={saving} onPress={() => setStep(previous)}>{t('common.back')}</Button>}
        <Button testID='wizard-next' mode="contained" loading={saving} disabled={saving || next.disabled} onPress={next.onPress}>
          {next.label}
        </Button>
      </ScreenFooter>
    </Surface>
  );
  const heading = (title: string, hint?: string) => (
    <View style={styles.heading}>
      <Text variant="headlineSmall" accessibilityRole="header">{title}</Text>
      {hint && <Text variant="bodyMedium" style={{color: colors.onSurfaceVariant}}>{hint}</Text>}
    </View>
  );

  const divide = (amounts: EnergyAndMacros) => {
    setUndivided({amounts, from: step});
    setStep('division');
  };
  const nextWith = (amounts: EnergyAndMacros) => serverCannotDivide ?
    {label: doneLabel, onPress: () => onDone(amounts)} :
    {label: t('common.next'), onPress: () => divide(amounts)};

  if (step === 'division' && undivided) {
    const {amounts} = undivided;
    const division = chosenDivision ?? divisionOf(current);
    return layout(<>
      {heading(t('diary.division.question'), t('diary.division.questionHint'))}
      <DivisionFields target={amounts} division={dividedLike(amounts, division)} onChange={setChosenDivision} />
    </>, {label: doneLabel, onPress: () => onDone(dividedLike(amounts, division))});
  }

  if (step === 'ownNumber') {
    const target = targetFrom(ownNumber);
    return layout(<>
      {heading(t('diary.wizard.ownNumber'))}
      <TargetFields typed={ownNumber} onChange={setOwnNumber} />
    </>, {...nextWith(target!), disabled: !target});
  }

  if (step === 'you' || !adult) {
    const field = (key: keyof typeof typed, label: string, unit: string) => (
      <AmountField testID={`wizard-${key}`} label={label} unit={unit} value={typed[key]}
        onChange={(text) => setTyped({...typed, [key]: text})} />
    );
    return layout(<>
      {heading(t('diary.wizard.aboutYou'), t('diary.wizard.staysHere'))}
      <ChoiceChips title={t('diary.wizard.sex')} hint={t('diary.wizard.sexHint')} values={SEXES}
        isChosen={(value) => value === sex} label={(value) => t(SEX_TEXTS[value])} onToggle={setSex} />
      <View style={styles.fields}>
        {field('age', t('diary.wizard.age'), t('diary.wizard.years'))}
        {field('heightCm', t('diary.wizard.height'), 'cm')}
        {field('weightKg', t('diary.wizard.weight'), 'kg')}
      </View>
      {tooYoung ?
        <Notice icon="information-outline" tone="information">{t('diary.wizard.tooYoung')}</Notice> :
        <HintText>{t('diary.wizard.askYourDoctor')}</HintText>}
      {!tooYoung &&
        <Button testID='wizard-own-number' style={styles.link} onPress={() => setStep('ownNumber')}>{t('diary.wizard.knowMyNumber')}</Button>}
    </>, tooYoung ?
      {label: t('diary.wizard.withoutTarget'), onPress: () => onDone(NO_TARGET)} :
      {label: t('common.next'), disabled: !adult, onPress: () => setStep('day')});
  }

  if (step === 'day' || !activity) {
    return layout(<>
      {heading(t('diary.wizard.normalDay'), t('diary.wizard.normalDayHint'))}
      <ListGroup radio footer={t('diary.wizard.notSure')}>
        {ACTIVITIES.map((each) => (
          <RadioListRow key={each} title={t(DAY_TEXTS[each].title)} description={t(DAY_TEXTS[each].description)}
            checked={each === activity} onPress={() => setActivity(each)} />
        ))}
      </ListGroup>
    </>, {label: t('common.next'), disabled: !activity, onPress: () => setStep('goal')});
  }

  const goals = goalsFor(adult);
  // Going back to correct the weight may have taken the chosen one away.
  const goal = goals.includes(chosenGoal) ? chosenGoal : 'KEEP';

  if (step === 'goal') {
    return layout(<>
      {heading(t('diary.wizard.goal'))}
      <ListGroup radio>
        {goals.map((each) => {
          const kcal = kcalFor(adult, activity, each);
          return <RadioListRow key={each} title={t(GOAL_TEXTS[each])} checked={each === goal} onPress={() => setChosenGoal(each)}
            description={kcal === null ? t('diary.wizard.trackHint') : t('diary.wizard.aDay', {energy: texts.kcal(kcal)})} />;
        })}
      </ListGroup>
    </>, goal === 'TRACK' ?
      {label: doneLabel, onPress: () => onDone(NO_TARGET)} :
      {label: t('common.next'), onPress: () => {
        setAdjusted(undefined);
        setStep('result');
      }});
  }

  const energyKcal = adjusted ?? kcalFor(adult, activity, goal) ?? LOWEST_KCAL;
  const perKg = proteinPerKg(adult.age);
  const target = targetWithProtein(energyKcal, perKg * adult.weightKg);
  const nutrients = [
    {label: t('diary.macros.protein'), value: target.protein,
      why: t('diary.wizard.proteinWhy', {grams: perKg.toLocaleString(texts.locale)})},
    {label: t('diary.macros.fat'), value: target.fat, why: t('diary.wizard.fatWhy')},
    {label: t('diary.macros.carbohydrates'), value: target.carbohydrates, why: t('diary.wizard.carbohydratesWhy')},
  ];
  const adjust = (steps: number) => () => setAdjusted(energyKcal + steps * KCAL_STEP);
  const number = (value: number) => value.toLocaleString(texts.locale);
  const {base, perKg: kcalPerKg, perCm, perYear} = RESTING_ENERGY;
  const sexBase = base[adult.sex];

  return layout(<>
    <View style={[styles.result, {backgroundColor: colors.groupedCard}]}>
      <Text variant="bodyMedium">{t(RESULT_TEXTS[goal])}</Text>
      <Text variant="displaySmall" testID='wizard-result' style={styles.energy}>{texts.kcal(energyKcal)}</Text>
      <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{t('diary.wizard.perDay')}</Text>
      <CountStepper label={t('diary.wizard.adjust')} value={texts.number(energyKcal)}
        decreaseLabel={t('diary.portion.less')} increaseLabel={t('diary.portion.more')}
        canDecrease={energyKcal - KCAL_STEP >= LOWEST_KCAL} canIncrease={energyKcal + KCAL_STEP <= MOST_KCAL}
        onDecrease={adjust(-1)} onIncrease={adjust(1)} />
    </View>
    <View style={[styles.nutrients, {backgroundColor: colors.groupedCard}]}>
      {nutrients.map(({label, value, why}) => (
        <View key={label} style={styles.nutrient}>
          <View style={styles.why}>
            <Text variant="bodyLarge">{label}</Text>
            <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>{why}</Text>
          </View>
          <Text variant="titleMedium">{texts.grams(value ?? 0)}</Text>
        </View>
      ))}
    </View>
    <View style={styles.heading}>
      <Text variant="titleSmall">{t('diary.wizard.whereFrom')}</Text>
      <HintText>{t('diary.wizard.whereFromText')}</HintText>
      <Button compact style={styles.link} onPress={() => setFormulaShown(true)}>{t('diary.wizard.showFormula')}</Button>
      <HintText>{t('diary.wizard.startingPoint')}</HintText>
    </View>
    <Portal>
      <Popup visible={formulaShown} title={t('diary.wizard.formula')} onDismiss={() => setFormulaShown(false)}>
        <Text variant="bodyMedium">
          {`(${number(kcalPerKg)} × ${number(adult.weightKg)} + ${number(perCm)} × ${number(adult.heightCm)} − ` +
            `${number(perYear)} × ${number(adult.age)} ${sexBase < 0 ? '−' : '+'} ${number(Math.abs(sexBase))}) × ` +
            number(ACTIVITY_FACTORS[activity])}
        </Text>
        <Text variant="bodyMedium">{t('diary.wizard.formulaText')}</Text>
      </Popup>
    </Portal>
  </>, nextWith(target));
};

const styles = StyleSheet.create({
  heading: {gap: 8},
  fields: {flexDirection: 'row', flexWrap: 'wrap', gap: 12},
  link: {alignSelf: 'flex-start'},
  result: {borderRadius: 16, padding: 16, alignItems: 'center', gap: 4},
  energy: {fontWeight: 'bold'},
  nutrients: {borderRadius: 16, padding: 16, gap: 14},
  nutrient: {flexDirection: 'row', alignItems: 'center', gap: 12},
  why: {flex: 1, gap: 2},
});
