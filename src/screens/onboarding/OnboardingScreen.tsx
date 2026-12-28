import React from 'react';
import {useTranslation} from 'react-i18next';
import {View} from 'react-native';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {DiaryQuestion} from '../../components/diary/DiaryQuestion';
import {EnergyWizard} from '../../components/diary/EnergyWizard';
import {useSaveTarget} from '../../helper/diary/useSaveTarget';
import CentralStyles, {useAppTheme} from '../../styles/CentralStyles';
import {NameQuestion} from './NameQuestion';
import {StartPageQuestion} from './StartPageQuestion';
import {OnboardingQuestion} from './useOnboarding';

interface Props {
  question: OnboardingQuestion;
  onAnswered: (question: OnboardingQuestion, goesOn?: boolean) => void;
}

const Question = ({question, onAnswered}: Props) => {
  const {t} = useTranslation('translation');
  const target = useSaveTarget(() => onAnswered('target'));
  switch (question) {
    case 'name':
      return <NameQuestion />;
    case 'startPage':
      return <StartPageQuestion onAnswered={() => onAnswered('startPage')} />;
    case 'diary':
      return <DiaryQuestion onAnswered={(wantsDiary) => onAnswered('diary', wantsDiary)} />;
    case 'target':
      return <EnergyWizard onDone={target.save} saving={target.saving} doneLabel={t('diary.wizard.start')} />;
  }
};

// What is asked before the app shows its first page, one question after the other. Without an app bar, so it keeps
// clear of the status bar itself.
export const OnboardingScreen = (props: Props) => {
  const {top} = useSafeAreaInsets();
  const {colors} = useAppTheme();
  return (
    <View style={[CentralStyles.screen, {paddingTop: top, backgroundColor: colors.groupedPage}]}>
      <Question {...props} />
    </View>
  );
};
