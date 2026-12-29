import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {TFunction} from 'i18next';
import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {useGetUserInfoQuery, useSetFoodDiaryMutation, useSetHiddenDiaryMealsMutation, useSetStartPageMutation} from '../../api/endpoints/account';
import {useDeleteDiaryMutation, useExportDiaryMutation, useGetMyDiaryProductsQuery} from '../../api/endpoints/diary';
import {StartPage} from '../../api/types/account';
import {DiaryMeal, StoredDiaryTarget} from '../../api/types/diary';
import {SPLIT_TEXTS} from '../../components/diary/DivisionFields';
import {typedEnergyOf} from '../../components/diary/EnergyFields';
import {TargetFields, targetFrom} from '../../components/diary/TargetFields';
import {ListGroup} from '../../components/ListGroup';
import {ListRow, RadioListRow, SwitchListRow} from '../../components/ListRow';
import {PageFrame} from '../../components/PageFrame';
import {Popup, PopupButton} from '../../components/Popup';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {DIARY_MEALS} from '../../helper/diary/entries';
import {MACROS} from '../../helper/diary/macros';
import {dividedLike, divisionOf, splitOf} from '../../helper/diary/targets';
import {useDiaryTarget} from '../../helper/diary/useDiary';
import {useDiaryMeals} from '../../helper/diary/useDiaryMeals';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useFoodDiary} from '../../helper/diary/useFoodDiary';
import {useSaveTarget} from '../../helper/diary/useSaveTarget';
import {useServerWithFirstDiary} from '../../helper/diary/useServerWithFirstDiary';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {mealTypeLabel} from '../../helper/mealTypes';
import {PromptUtil} from '../../helper/Prompt';
import {saveTextFile} from '../../helper/saveTextFile';
import {todayKey} from '../../helper/weekplan';
import {withPortal} from '../../helper/withPortal';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {useIsOnline} from '../../offline/useIsOnline';
import {askWhenCookingChosen, caloriesInWeekplanChosen, diaryEmptied} from '../../redux/features/diarySlice';
import {useAppDispatch, useAppSelector} from '../../redux/hooks';

type Props = NativeStackScreenProps<MainNavigationProps, 'DiarySettingsScreen'>;

const TargetDialog = withPortal(function TargetDialog({target, onClose}: {target: StoredDiaryTarget | undefined, onClose: () => void}) {
  const {t} = useTranslation('translation');
  const [typed, setTyped] = useState(typedEnergyOf(target));
  const {save, saving} = useSaveTarget(onClose);
  const changed = targetFrom(typed);
  return (
    <Popup title={t('diary.settings.target')} busy={saving} onDismiss={onClose}
      actions={
        <PopupButton testID='target-save' mode="contained" loading={saving} disabled={!changed || saving} onPress={() => save(dividedLike(changed!, divisionOf(target)))}>
          {t('common.save')}
        </PopupButton>}>
      <TargetFields typed={typed} onChange={setTyped} />
    </Popup>
  );
});

export const DiarySettingsScreen = ({navigation}: Props) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const {on} = useFoodDiary();
  const [setFoodDiary, {isLoading: switching}] = useSetFoodDiaryMutation();
  const dispatch = useAppDispatch();
  const [deleteDiary] = useDeleteDiaryMutation();
  const [exportDiary] = useExportDiaryMutation();

  const failed = (error: unknown) => SnackbarUtil.show({message: t(errorMessageKey(error))});

  const change = (wanted: boolean) => {
    if (wanted) {
      navigation.navigate('DiarySetupScreen');
      return;
    }
    setFoodDiary(false).unwrap().catch(failed);
  };

  const download = () => {
    exportDiary().unwrap()
        .then((csv) => saveTextFile(`cookpal-${todayKey()}.csv`, 'text/csv', csv))
        .catch(failed);
  };

  const askToDelete = () => PromptUtil.show({
    title: t('diary.settings.delete'),
    message: t('diary.settings.deleteHint'),
    cancel: t('common.cancel'),
    confirm: t('common.delete'),
    destructive: true,
    onConfirm: () => {
      deleteDiary().unwrap()
          .then(() => {
            dispatch(diaryEmptied());
            SnackbarUtil.show({message: t('diary.settings.deleted')});
          })
          .catch(failed);
    },
  });

  return (
    <PageFrame grouped>
      <ListGroup>
        <SwitchListRow icon="notebook-outline" title={t('diary.settings.keep')} description={t('diary.settings.keepHint')}
          value={on} disabled={!online || switching} onChange={change} />
      </ListGroup>
      {on && <Choices {...{navigation}} />}
      <ListGroup title={t('diary.settings.data')} footer={t('diary.settings.dataHint')}>
        {on && <ProductsRow onPress={() => navigation.navigate('DiaryProductsScreen')} />}
        <ListRow icon="download-outline" title={t('diary.settings.download')} disabled={!online} onPress={download} />
        <ListRow testID='delete-diary' icon="delete-outline" tone="destructive" title={t('diary.settings.delete')} disabled={!online}
          onPress={askToDelete} />
      </ListGroup>
    </PageFrame>
  );
};

const ProductsRow = ({onPress}: {onPress: () => void}) => {
  const {t} = useTranslation('translation');
  const {data} = useGetMyDiaryProductsQuery();
  return <ListRow opensPage icon="barcode" title={t('diary.products.title')} value={data && String(data.length)} onPress={onPress} />;
};

const describeDivision = (t: TFunction, target: StoredDiaryTarget, meals: DiaryMeal[]): string => {
  const {mealShares, weekendExtraPercent} = divisionOf(target);
  const split = mealShares && splitOf(mealShares, meals);
  const own = mealShares ? 'diary.division.own' : 'diary.division.none';
  return [
    t(split ? SPLIT_TEXTS[split].title : own),
    ...(weekendExtraPercent > 0 ? [t('diary.division.extra', {percent: weekendExtraPercent})] : []),
  ].join(' · ');
};

// The meals somebody eats; the diary leaves out the others.
const MealSwitches = () => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const meals = useDiaryMeals();
  const [setHiddenMeals, {isLoading: saving}] = useSetHiddenDiaryMealsMutation();
  const show = (meal: DiaryMeal, shown: boolean) => {
    const hidden = DIARY_MEALS.filter((each) => each === meal ? !shown : !meals.includes(each));
    setHiddenMeals(hidden).unwrap().catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
  };
  return (
    <ListGroup flush title={t('diary.settings.meals')} footer={t('diary.settings.mealsHint')}>
      {DIARY_MEALS.map((meal) => {
        const shown = meals.includes(meal);
        return <SwitchListRow flush key={meal} title={mealTypeLabel(t, meal)} value={shown} onChange={(value) => show(meal, value)}
          disabled={!online || saving || (shown && meals.length === 1)} />;
      })}
    </ListGroup>
  );
};

// Only for somebody who keeps the diary.
const Choices = ({navigation}: Pick<Props, 'navigation'>) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const online = useIsOnline();
  const dispatch = useAppDispatch();
  const {data: userInfo} = useGetUserInfoQuery();
  const [setStartPage] = useSetStartPageMutation();
  const {caloriesInWeekplan, askWhenCooking} = useAppSelector((state) => state.diary);
  const target = useDiaryTarget();
  const meals = useDiaryMeals();
  const serverWithFirstDiary = useServerWithFirstDiary();
  const [editing, setEditing] = useState(false);

  const startWith = (startPage: StartPage) => () => {
    setStartPage(startPage).unwrap().catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));
  };
  return (
    <>
      <ListGroup title={t('diary.settings.target')}>
        <ListRow testID='edit-target' icon="fire" title={t('diary.calories.label')} disabled={!online}
          value={target?.energyKcal != null ? texts.kcal(target.energyKcal) : t('diary.settings.noTarget')}
          description={target && MACROS.every(({key}) => target[key] !== null) ? texts.macros(target) : undefined}
          onPress={() => setEditing(true)} />
        {target?.energyKcal != null && !serverWithFirstDiary &&
          <ListRow opensPage testID='divide-target' icon="chart-donut" title={t('diary.division.title')} description={describeDivision(t, target, meals)}
            disabled={!online} onPress={() => navigation.navigate('DiaryDivisionScreen')} />}
        <ListRow opensPage icon="calculator-variant-outline" title={t('diary.settings.calculate')} disabled={!online}
          onPress={() => navigation.navigate('DiarySetupScreen')} />
      </ListGroup>
      {!serverWithFirstDiary && <MealSwitches />}
      <ListGroup radio title={t('diary.settings.startPage')}>
        <RadioListRow title={t('screens.overview.myRecipes')} checked={userInfo?.startPage !== 'DIARY'} disabled={!online}
          onPress={startWith('RECIPES')} />
        <RadioListRow title={t('diary.title')} checked={userInfo?.startPage === 'DIARY'} disabled={!online}
          onPress={startWith('DIARY')} />
      </ListGroup>
      <ListGroup title={t('diary.settings.show')}>
        <SwitchListRow icon="calendar" title={t('diary.settings.inWeekplan')} description={t('diary.weekplan.onlyYou')}
          value={caloriesInWeekplan} onChange={(shown) => dispatch(caloriesInWeekplanChosen(shown))} />
        <SwitchListRow icon="pot-steam-outline" title={t('diary.settings.whenCooking')} description={t('diary.settings.whenCookingHint')}
          value={askWhenCooking} onChange={(asks) => dispatch(askWhenCookingChosen(asks))} />
      </ListGroup>
      {editing && <TargetDialog target={target} onClose={() => setEditing(false)} />}
    </>
  );
};
