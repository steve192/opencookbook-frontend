import React, {useEffect} from 'react';
import {useTranslation} from 'react-i18next';
import {View} from 'react-native';
import {Portal, Text} from 'react-native-paper';
import {useGetRecipeDishesQuery, useStartCookingMutation} from '../../api/endpoints/diaryCooking';
import {Recipe} from '../../api/types/recipes';
import {MOST_COOKED_SERVINGS} from '../../helper/diary/cooking';
import {useSending} from '../../helper/useSending';
import {todayKey} from '../../helper/weekplan';
import {useAppTheme} from '../../styles/CentralStyles';
import {OptionCard} from '../OptionCard';
import {Popup} from '../Popup';
import {HintText} from '../QuestionSection';
import {useDifferencesText} from './useDifferencesText';

interface Props {
  recipe: Recipe;
  servings: number;
  /** Somebody said already that it is for the diary, so there is less to ask or nothing. */
  forDiary: boolean;
  onTrack: (dishId: number) => void;
  onJustCook: () => void;
  onBack: () => void;
}

// Where that can't be read, the question is asked all the same.
const NOTHING_KNOWN = {current: null, remembered: null};

// Asks before cooking whether it is for the diary. Joins in without asking where it is being cooked already.
export const CookingQuestion = ({recipe, servings: wanted, forDiary, onTrack, onJustCook, onBack}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const today = todayKey();
  const {currentData, isError} = useGetRecipeDishesQuery({recipeId: recipe.id!, day: today});
  const [startCooking] = useStartCookingMutation();
  const {busy: starting, failure, send} = useSending();
  const differencesOf = useDifferencesText();
  const known = currentData ?? (isError ? NOTHING_KNOWN : undefined);
  const current = known?.current;
  const servings = Math.min(Math.max(wanted, 1), MOST_COOKED_SERVINGS);

  useEffect(() => {
    if (current) {
      onTrack(current.id);
    }
  }, [current]);

  const start = (likeLastTime: boolean) => {
    if (starting) {
      return;
    }
    send(() => startCooking({recipeId: recipe.id, servings, cookedOn: today, likeLastTime}).unwrap(), ({id}) => onTrack(id));
  };
  const nothingToAsk = forDiary && known && !current && !known.remembered;

  useEffect(() => {
    if (nothingToAsk) {
      start(false);
    }
  }, [nothingToAsk]);

  // Nothing blocks the recipe while this is not known.
  if (!known || current || (nothingToAsk && !failure)) {
    return null;
  }
  const {remembered} = known;

  return (
    <Portal>
      <Popup testID='cooking-question' title={t(forDiary ? 'diary.cooking.howQuestion' : 'diary.cooking.question')} busy={starting}
        onDismiss={forDiary ? onBack : onJustCook} dismissable={false}>
        <HintText>{t('diary.cooking.questionHint')}</HintText>
        <View>
          {remembered &&
            <OptionCard icon="history" title={t(forDiary ? 'diary.portion.likeLastTime' : 'diary.cooking.likeLastTime')}
              description={differencesOf(remembered, servings / remembered.servings)} onPress={() => start(true)} />}
          <OptionCard icon="notebook-outline" title={t(forDiary ? 'diary.cooking.likeWritten' : 'diary.cooking.likeTheRecipe')}
            description={t('diary.cooking.likeTheRecipeHint')} onPress={() => start(false)} />
          {!forDiary &&
            <OptionCard icon="chef-hat" title={t('diary.cooking.justCook')} description={t('diary.cooking.justCookHint')}
              onPress={onJustCook} />}
        </View>
        {failure && <Text style={{color: colors.error}}>{failure}</Text>}
      </Popup>
    </Portal>
  );
};
