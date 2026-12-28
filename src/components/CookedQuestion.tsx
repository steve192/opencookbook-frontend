import React, {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Portal, Text} from 'react-native-paper';
import {useRecipe} from '../api/endpoints/recipes';
import {useFoodDiary} from '../helper/diary/useFoodDiary';
import {SnackbarUtil} from '../helper/GlobalSnackbar';
import {lastCookedText} from '../helper/lastCooked';
import {titleImageUuid} from '../helper/recipeImages';
import {todayKey} from '../helper/weekplan';
import {selectLoggedIn} from '../redux/features/authSlice';
import {cookedAnswered, cookedQuestionClosed, CookingState} from '../redux/features/cookingSlice';
import {useAppDispatch, useAppSelector} from '../redux/hooks';
import {useAppTheme} from '../styles/CentralStyles';
import {PortionOf, PortionSheet} from './diary/PortionSheet';
import {HintText} from './QuestionSection';
import {RecipeImageComponent} from './RecipeImageComponent';
import {Popup, PopupButton} from './Popup';

// Asks whether a recipe was cooked, on top of whatever screen comes after cooking.
export const CookedQuestion = () => useAppSelector(selectLoggedIn) ? <SignedInQuestion /> : null;

const SignedInQuestion = () => {
  const asking = useAppSelector((state) => state.cooking.asking);
  const {on: keepsDiary} = useFoodDiary();
  const asksForPortion = useAppSelector((state) => state.diary.askAfterCooking) && keepsDiary;
  const [cooked, setCooked] = useState<PortionOf>();
  if (cooked) {
    return <PortionSheet of={cooked} day={todayKey()} onClose={() => setCooked(undefined)} />;
  }
  return asking ? <Question {...asking} onCooked={asksForPortion ? setCooked : undefined} /> : null;
};

interface QuestionProps extends NonNullable<CookingState['asking']> {
  /** For somebody who is then asked how much they had. */
  onCooked?: (dish: PortionOf) => void;
}

const Question = ({recipeId, day, onCooked}: QuestionProps) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const dispatch = useAppDispatch();
  const {data: recipe, notFound} = useRecipe(recipeId);
  // Somebody else of the household may have said so already.
  const pointless = notFound || recipe?.lastCookedOn === day;
  const close = () => dispatch(cookedQuestionClosed());

  useEffect(() => {
    if (pointless) {
      close();
    }
  }, [pointless]);

  if (!recipe || pointless) {
    return null;
  }

  const confirm = () => {
    dispatch(cookedAnswered({recipeId, day, cooked: true, lastCookedOn: day}));
    if (onCooked) {
      onCooked({recipeId, title: recipe.title, plannedMealId: null, cookedOn: day});
      return;
    }
    SnackbarUtil.show({
      message: t('cooked.remembered'),
      action: t('common.undo'),
      onAction: () => dispatch(cookedAnswered({recipeId, day, cooked: false, lastCookedOn: recipe.lastCookedOn ?? null})),
    });
  };

  return (
    <Portal>
      <Popup testID='cooked-question' title={t('cooked.question')} onDismiss={close}
        actions={<>
          <PopupButton onPress={close}>{t('cooked.no')}</PopupButton>
          <PopupButton testID='cooked-yes' mode="contained" icon="check" onPress={confirm}>{t('cooked.yes')}</PopupButton>
        </>}>
        <View style={styles.recipe}>
          <View style={styles.photo}><RecipeImageComponent useThumbnail uuid={titleImageUuid(recipe)} /></View>
          <View style={styles.text}>
            <Text variant="titleMedium" numberOfLines={2}>{recipe.title}</Text>
            <Text variant="bodySmall" style={{color: colors.onSurfaceVariant}}>
              {lastCookedText(t, recipe.lastCookedOn, todayKey())}
            </Text>
          </View>
        </View>
        {onCooked && <HintText>{t('diary.portion.nextQuestion')}</HintText>}
      </Popup>
    </Portal>
  );
};

const styles = StyleSheet.create({
  recipe: {flexDirection: 'row', alignItems: 'center', gap: 16},
  photo: {width: 72, height: 72, borderRadius: 12, overflow: 'hidden'},
  text: {flex: 1, gap: 2},
});
