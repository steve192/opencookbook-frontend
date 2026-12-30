import {useIsFocused} from '@react-navigation/native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect, useMemo, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, Icon, IconButton, Searchbar, Surface, Text, TouchableRipple} from 'react-native-paper';
import {useGetOftenQuery} from '../../api/endpoints/diary';
import {FoodOrProduct, DiaryMeal} from '../../api/types/diary';
import {EntryDialog} from '../../components/diary/EntryDialog';
import {EntryRow} from '../../components/diary/EntryRow';
import {FoodAmountDialog} from '../../components/diary/FoodAmountDialog';
import {FoodGroups} from '../../components/diary/FoodGroups';
import {FoodThumbnail} from '../../components/diary/FoodThumbnail';
import {JustCaloriesDialog} from '../../components/diary/JustCaloriesDialog';
import {OpenDishes} from '../../components/diary/OpenDishes';
import {PortionOf, PortionSheet} from '../../components/diary/PortionSheet';
import {ListGroup} from '../../components/ListGroup';
import {ListRow} from '../../components/ListRow';
import {PageFrame} from '../../components/PageFrame';
import {HintText} from '../../components/QuestionSection';
import {ScreenFooter} from '../../components/ScreenFooter';
import {addDays} from '../../helper/diary/days';
import {hadAgain, NewDiaryEntry} from '../../helper/diary/entries';
import {useDiaryChanges, useDiaryDay} from '../../helper/diary/useDiary';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useFoodSearch} from '../../helper/diary/useFoodSearch';
import {useProductSizes} from '../../helper/diary/useProductSizes';
import {useTracksCooking} from '../../helper/diary/useTracksCooking';
import {searchRecipes} from '../../helper/recipeSearch';
import {useReadableRecipes} from '../../helper/useCookbook';
import {useDelayed} from '../../helper/useDelayed';
import {todayKey} from '../../helper/weekplan';
import {setAppbarOptions} from '../../navigation/appbarOptions';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {useIsOnline} from '../../offline/useIsOnline';
import CentralStyles, {useAppTheme} from '../../styles/CentralStyles';

type Props = NativeStackScreenProps<MainNavigationProps, 'DiaryAddScreen'>;

/** More of one kind would push the others off the page. */
const MOST_RECIPES = 5;

const COPY_TEXTS = {
  BREAKFAST: 'diary.add.copy.breakfast',
  LUNCH: 'diary.add.copy.lunch',
  DINNER: 'diary.add.copy.dinner',
  SNACK: 'diary.add.copy.snack',
} as const satisfies Record<DiaryMeal, string>;

interface WayProps {
  icon: string;
  label: string;
  testID: string;
  onPress: () => void;
}

const WayButton = ({icon, label, testID, onPress}: WayProps) => {
  const {colors} = useAppTheme();
  return (
    <TouchableRipple borderless testID={testID} accessibilityRole="button" onPress={onPress}
      style={[styles.way, {backgroundColor: colors.groupedCard}]}>
      <View style={styles.wayContent}>
        <Icon source={icon} size={28} color={colors.primary} />
        <Text variant="labelLarge" style={styles.wayLabel}>{label}</Text>
      </View>
    </TouchableRipple>
  );
};

type Asked = {kind: 'food', food: FoodOrProduct} | {kind: 'recipe', of: PortionOf} | {kind: 'calories'} | {kind: 'again', entry: NewDiaryEntry};

// Of a dish somebody may weigh the plate, of anything else only the amount can differ.
const askedAgain = (entry: NewDiaryEntry): Asked => {
  const {recipeId, dishId, name, unit} = entry;
  return unit === null || (recipeId === null && dishId === null) ? {kind: 'again', entry} :
    {kind: 'recipe', of: {recipeId, dishId, title: name, plannedMealId: null, last: entry}};
};

export const DiaryAddScreen = ({navigation, route}: Props) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const {day, meal} = route.params;
  const {add} = useDiaryChanges();
  const {entries = []} = useDiaryDay(day);
  const yesterday = useDiaryDay(addDays(day, -1)).entries?.filter((entry) => entry.meal === meal) ?? [];
  const {data: often = []} = useGetOftenQuery(todayKey());
  const tracksCooking = useTracksCooking();
  const online = useIsOnline();
  const [typed, setTyped] = useState('');
  const [asked, setAsked] = useState<Asked>();
  const text = useDelayed(typed);
  const searching = typed.trim() !== '';

  useEffect(() => setAppbarOptions(navigation, {title: texts.addTo(meal)}), [navigation, texts, meal]);

  const close = () => setAsked(undefined);
  const openSizes = useProductSizes((food) => setAsked({kind: 'food', food}));
  const focused = useIsFocused();

  return (
    <Surface style={CentralStyles.screen}>
      <PageFrame grouped>
        <Searchbar testID='diary-search' value={typed} onChangeText={setTyped} placeholder={t('diary.add.search')} />
        {searching ?
          <Results text={text} onAsk={setAsked} /> :
          <>
            <View style={styles.ways}>
              <WayButton testID='way-scan' icon="barcode-scan" label={t('diary.add.scan')}
                onPress={() => navigation.navigate('DiaryScanScreen', {day, meal})} />
              <WayButton testID='way-recipes' icon="book-open-variant" label={t('diary.add.recipes')}
                onPress={() => navigation.navigate('DiaryRecipesScreen', {day, meal})} />
              <WayButton testID='way-calories' icon="fire" label={t('diary.calories.just')}
                onPress={() => setAsked({kind: 'calories'})} />
            </View>
            {tracksCooking &&
              <ListGroup>
                <ListRow opensPage testID='way-cook' icon="pot-steam-outline" title={t('diary.cooking.withoutRecipe')} disabled={!online}
                  description={t('diary.cooking.withoutRecipeHint')} onPress={() => navigation.navigate('CookFreelyScreen', {day, meal})} />
                <ListRow opensPage testID='way-earlier' icon="history" title={t('diary.earlier.title')} disabled={!online}
                  description={t('diary.earlier.hint')} onPress={() => navigation.navigate('DiaryEarlierScreen', {day, meal})} />
              </ListGroup>}
            <OpenDishes day={day} meal={meal} entries={entries} />
            {yesterday.length > 0 &&
              <ListGroup>
                <ListRow testID='copy-yesterday' icon="content-copy" tone="accent" title={t(COPY_TEXTS[meal])}
                  description={yesterday.map(({name}) => name).join(', ')}
                  onPress={() => add(yesterday.map((entry) => hadAgain(entry, day, meal)), yesterday.length > 1 ? 'undoable' : 'told')} />
              </ListGroup>}
            {often.length > 0 &&
              <ListGroup title={t('diary.add.often')}>
                {often.map(({last}) => {
                  const again = () => setAsked(askedAgain(hadAgain(last, day, meal)));
                  return (
                    <EntryRow key={last.id} entry={last} onPress={again}
                      right={<IconButton icon="plus" size={20} style={styles.again}
                        accessibilityLabel={t('diary.add.again', {name: last.name})} onPress={again} />} />
                  );
                })}
              </ListGroup>}
          </>}
        {asked?.kind === 'food' &&
          <FoodAmountDialog food={asked.food} day={day} meal={meal} visible={focused} onSizes={openSizes(asked.food.diaryFoodId)} onClose={close} />}
        {asked?.kind === 'recipe' && <PortionSheet of={asked.of} day={day} meal={meal} onClose={close} />}
        {asked?.kind === 'again' && <EntryDialog entry={asked.entry} onDismiss={close} />}
        {asked?.kind === 'calories' && <JustCaloriesDialog day={day} meal={meal} onClose={close} />}
      </PageFrame>
      <ScreenFooter>
        <Button testID='diary-add-done' mode="contained" onPress={navigation.goBack}>{t('common.done')}</Button>
      </ScreenFooter>
    </Surface>
  );
};

interface ResultsProps {
  text: string;
  onAsk: (asked: Asked) => void;
}

// Your own recipes first, then foods.
const Results = ({text, onAsk}: ResultsProps) => {
  const {t} = useTranslation('translation');
  const readable = useReadableRecipes();
  const recipes = useMemo(() => text === '' ? [] : searchRecipes(readable, text).byName.slice(0, MOST_RECIPES), [readable, text]);
  const search = useFoodSearch(text);
  const foods = search.currentData;
  const nothing = recipes.length === 0 && foods?.plainFoods.length === 0 && foods.products.length === 0 &&
    !foods.openFoodFacts?.length;
  return (
    <>
      {recipes.length > 0 &&
        <ListGroup title={t('diary.add.recipes')}>
          {recipes.map(({recipe}) => (
            <ListRow key={recipe.id} title={recipe.title} left={<FoodThumbnail recipeId={recipe.id} />}
              onPress={() => onAsk({kind: 'recipe', of: {recipeId: recipe.id!, title: recipe.title, plannedMealId: null}})} />
          ))}
        </ListGroup>}
      {foods && <FoodGroups found={foods} onPress={(food) => onAsk({kind: 'food', food})} />}
      {search.error && !foods && <HintText>{t('diary.add.offline')}</HintText>}
      {nothing && <HintText>{t('diary.add.nothing')}</HintText>}
    </>
  );
};

const styles = StyleSheet.create({
  ways: {flexDirection: 'row', gap: 10},
  way: {flex: 1, borderRadius: 16},
  wayContent: {alignItems: 'center', gap: 6, paddingVertical: 14, paddingHorizontal: 6},
  wayLabel: {textAlign: 'center'},
  again: {margin: 0},
});
