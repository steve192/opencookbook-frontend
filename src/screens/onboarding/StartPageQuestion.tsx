import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Button, Surface} from 'react-native-paper';
import {useSetStartPageMutation} from '../../api/endpoints/account';
import {StartPage} from '../../api/types/account';
import {ListGroup} from '../../components/ListGroup';
import {RadioListRow} from '../../components/ListRow';
import {PageFrame} from '../../components/PageFrame';
import {QuestionSection} from '../../components/QuestionSection';
import {ScreenFooter} from '../../components/ScreenFooter';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import CentralStyles from '../../styles/CentralStyles';

interface Props {
  onAnswered: () => void;
}

// Asks somebody new what they came for, which is what the app then opens with.
export const StartPageQuestion = ({onAnswered}: Props) => {
  const {t} = useTranslation('translation');
  const [startPage, setStartPage] = useState<StartPage>('RECIPES');
  const [save, {isLoading: saving}] = useSetStartPageMutation();
  const next = () => {
    save(startPage).unwrap().then(onAnswered)
        .catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
  };
  return (
    <Surface style={CentralStyles.screen}>
      <PageFrame grouped>
        <QuestionSection title={t('screens.onboarding.startPage')} hint={t('screens.onboarding.startPageHint')}>
          <ListGroup radio footer={t('screens.onboarding.startPageLater')}>
            <RadioListRow title={t('screens.onboarding.recipes')} description={t('screens.onboarding.recipesHint')}
              checked={startPage === 'RECIPES'} onPress={() => setStartPage('RECIPES')} />
            <RadioListRow title={t('screens.onboarding.diary')} description={t('screens.onboarding.diaryHint')}
              checked={startPage === 'DIARY'} onPress={() => setStartPage('DIARY')} />
          </ListGroup>
        </QuestionSection>
      </PageFrame>
      <ScreenFooter>
        <Button testID='start-page-next' mode="contained" loading={saving} disabled={saving} onPress={next}>{t('common.next')}</Button>
      </ScreenFooter>
    </Surface>
  );
};
