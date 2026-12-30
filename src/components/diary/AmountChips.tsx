import React from 'react';
import {useTranslation} from 'react-i18next';
import {FoodUnit} from '../../api/types/diary';
import {capitalised} from '../../helper/capitalised';
import {ChosenAmount, countedIn, isLiquid, Size} from '../../helper/diary/portionSizes';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {ChoiceChips} from '../ChoiceChips';

/** Another way to say how much, beside pieces and weight. */
export interface AmountChoice {
  label: string;
  isChosen: boolean;
  onChoose: () => void;
}

interface Props {
  /** Left out while it is said another way. */
  amount?: ChosenAmount;
  sizes: Size[];
  unit: FoodUnit;
  onChange: (amount: ChosenAmount) => void;
  first?: AmountChoice[];
  last?: AmountChoice[];
}

// What the amount is counted in. Nothing where there is only the weight.
export const AmountChips = ({amount, sizes, unit, onChange, first = [], last = []}: Props) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const count = (kind: ChosenAmount['kind']) => () => onChange(countedIn(amount ?? {kind: null, typed: ''}, kind, sizes, texts.locale));
  const otherChosen = [...first, ...last].some(({isChosen}) => isChosen);
  const choices: AmountChoice[] = [
    ...first,
    ...sizes.map((size) => ({
      label: `${capitalised(texts.pieceWord(size.kind, 1))} (${texts.exact(size.amount, unit)})`,
      isChosen: !otherChosen && amount?.kind === size.kind,
      onChoose: count(size.kind),
    })),
    {
      label: t(isLiquid(unit) ? 'diary.size.millilitres' : 'diary.size.grams'),
      isChosen: !otherChosen && amount?.kind === null,
      onChoose: count(null),
    },
    ...last,
  ];
  return choices.length > 1 && <AmountChoices choices={choices} />;
};

export const AmountChoices = ({choices}: {choices: AmountChoice[]}) => (
  <ChoiceChips compact values={choices.map(({label}) => label)} label={(label) => label}
    isChosen={(label) => choices.some((choice) => choice.label === label && choice.isChosen)}
    onToggle={(label) => choices.find((choice) => choice.label === label)!.onChoose()} />
);
