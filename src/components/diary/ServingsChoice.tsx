import React from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {MOST_SERVINGS, SERVING_STEP} from '../../helper/diary/dishes';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {ChoiceChips} from '../ChoiceChips';
import {CountStepper} from '../CountStepper';

interface Props {
  servings: number;
  onChange: (servings: number) => void;
  /** Amounts to tap, with what to call them. */
  shortcuts?: {servings: number, label: string}[];
}

export const ServingsChoice = ({servings, onChange, shortcuts}: Props) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const step = (steps: number) => () => onChange(servings + steps * SERVING_STEP);
  return (
    <View style={styles.choice}>
      {shortcuts &&
        <ChoiceChips values={shortcuts.map((shortcut) => shortcut.servings)} isChosen={(value) => value === servings}
          label={(value) => shortcuts.find((shortcut) => shortcut.servings === value)!.label} onToggle={onChange} />}
      <CountStepper label={t('diary.portion.servingsLabel')} value={texts.servingsShort(servings)}
        decreaseLabel={t('diary.portion.less')} increaseLabel={t('diary.portion.more')}
        canDecrease={servings > SERVING_STEP} canIncrease={servings < MOST_SERVINGS}
        onDecrease={step(-1)} onIncrease={step(1)} />
    </View>
  );
};

const styles = StyleSheet.create({
  choice: {gap: 8},
});
