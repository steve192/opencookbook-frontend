import React, {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Keyboard, StyleSheet, View} from 'react-native';
import {Button, IconButton, Searchbar, Text, TextInput} from 'react-native-paper';
import {FoodOrProduct} from '../../api/types/diary';
import {CookedIngredient, CookedIngredientChange, CookedDish} from '../../api/types/diaryCooking';
import {newClientId} from '../../helper/clientId';
import {
  asWritten, IngredientDraft, ingredientChange, missingOf, sameAmount, withFood, writtenInstead,
} from '../../helper/diary/cooking';
import {unitSymbol, useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useFoodSearch} from '../../helper/diary/useFoodSearch';
import {comparableText} from '../../helper/ingredientMatching';
import {amountLabel} from '../../helper/servings';
import {INGREDIENT_WORD_MAX_LENGTH} from '../../helper/nameLimits';
import {typedAmount} from '../../helper/typedNumber';
import {useDelayed} from '../../helper/useDelayed';
import {useSending} from '../../helper/useSending';
import {useUnitOptions} from '../../helper/useUnitOptions';
import {withPortal} from '../../helper/withPortal';
import {useAppTheme} from '../../styles/CentralStyles';
import {AppScrollView} from '../AppScrollView';
import {ChoiceChips} from '../ChoiceChips';
import {FoodGroups} from '../diary/FoodGroups';
import {OpenFoodFactsSource} from '../diary/OpenFoodFactsSource';
import {ListRow} from '../ListRow';
import {Popup, PopupButton} from '../Popup';
import {HintText} from '../QuestionSection';
import {SelectionPopup} from '../SelectionPopup';
import {CalorieLines} from './CalorieLines';

interface Props {
  /** Left out for something new. */
  ingredient?: CookedIngredient;
  /** The step something new is added in. */
  step: number | null;
  /** Hidden while the camera is open. */
  visible: boolean;
  /** What the camera found, until it is taken. */
  scanned: FoodOrProduct | undefined;
  onScannedTaken: () => void;
  onScan: () => void;
  onSave: (id: string, change: CookedIngredientChange) => Promise<CookedDish>;
  /** Only for something that is not the recipe's. */
  onRemove?: () => Promise<unknown>;
  onClose: () => void;
}

const amountText = (amount: number | null, locale: string): string =>
  amount === null ? '' : amount.toLocaleString(locale, {maximumFractionDigits: 2, useGrouping: false});

/** What one tap on a chip turns the amount into. */
interface Shortcut {
  label: string;
  draft: IngredientDraft;
}

// Says what of an ingredient goes in, and which. Something new is looked up first.
export const CookedIngredientDialog = withPortal(function CookedIngredientDialog({ingredient, visible, ...props}: Props) {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const unitOptions = useUnitOptions();
  const [draft, setDraft] = useState<IngredientDraft | undefined>(ingredient);
  const [typed, setTyped] = useState(amountText(ingredient?.amount ?? null, texts.locale));
  const [choosing, setChoosing] = useState(!ingredient);
  // The food is no longer the one whose status is known.
  const [exchanged, setExchanged] = useState(false);
  // Of something new, so sending it again adds it only once.
  const [newId, setNewId] = useState(newClientId);
  // Told once, as something else may need another unit.
  const [unclear, setUnclear] = useState(false);
  const {busy, failure, send} = useSending();

  const edit = (changed: IngredientDraft | undefined) => {
    setDraft(changed);
    setUnclear(false);
  };
  const change = (changed: IngredientDraft, isExchanged: boolean) => {
    edit(changed);
    setExchanged(isExchanged);
    setTyped(amountText(changed.amount, texts.locale));
    Keyboard.dismiss();
    setChoosing(false);
  };
  const choose = (food: FoodOrProduct) => change(withFood(draft, food, unitSymbol(food.unit)), true);

  useEffect(() => {
    if (props.scanned) {
      choose(props.scanned);
      props.onScannedTaken();
    }
  }, [props.scanned]);

  if (choosing || !draft) {
    return (
      <FoodChoice visible={visible} initial={ingredient?.name} onScan={props.onScan} onDismiss={props.onClose}
        onBack={draft && (() => setChoosing(false))} onFood={choose}
        onName={(name) => change({name, product: null, per100: null, amount: draft?.amount ?? null, unit: draft?.unit ?? null}, true)} />
    );
  }

  const isReadable = typed.trim() === '' || typedAmount(typed) !== undefined;
  const id = ingredient?.id ?? newId;
  const save = (then: () => void) => send(() => props.onSave(id, ingredientChange(draft, ingredient?.step ?? props.step)), (dish) => {
    const saved = dish.ingredients.find((each) => each.id === id);
    if (exchanged && !unclear && saved && missingOf(saved) === 'AMOUNT') {
      setUnclear(true);
    } else {
      then();
    }
  });
  const another = () => {
    setNewId(newClientId());
    edit(undefined);
    setTyped('');
    setChoosing(true);
  };

  const written = ingredient?.written;
  const current = ingredient && {...ingredient, ...draft, leftOut: false};
  const {product, per100} = draft;
  const packageSize = product?.packageSize;
  const shortcuts: Shortcut[] = [
    ...(product && packageSize ? [{
      label: `${t('diary.food.wholePackage')} (${texts.measured(packageSize, product.unit)})`,
      draft: {...draft, amount: packageSize, unit: unitSymbol(product.unit)},
    }] : []),
    ...(written && written.amount !== null && !sameAmount(draft, written) ? [{
      label: t('diary.cooking.amountLikeWritten', {amount: amountLabel(written, texts.locale)}),
      draft: {...draft, amount: written.amount, unit: written.unit},
    }] : []),
    ...(written && draft.name !== written.name ? [{
      label: t('diary.cooking.likeWritten'),
      draft: asWritten(written),
    }] : []),
  ];
  const instead = current && writtenInstead(current, texts.locale);
  const unknownFood = !product && per100 === null ? 'FOOD' : undefined;
  const missing = unclear ? 'AMOUNT' : exchanged || !ingredient ? unknownFood : missingOf(ingredient);

  return (
    <Popup testID='cooked-ingredient-dialog' visible={visible} title={draft.name} busy={busy} onDismiss={props.onClose}
      actions={<>
        {!ingredient && <PopupButton testID='next-ingredient' disabled={busy || !isReadable} onPress={() => save(another)}>
          {t('diary.cooking.nextOne')}
        </PopupButton>}
        {ingredient && props.onRemove &&
          <PopupButton testID='remove-ingredient' icon="delete-outline" disabled={busy} onPress={() => send(props.onRemove!, props.onClose)}>
            {t('diary.cooking.remove')}
          </PopupButton>}
        {ingredient && written && !ingredient.leftOut &&
          <PopupButton testID='leave-out-ingredient' icon="close" disabled={busy}
            onPress={() => send(() => props.onSave(ingredient.id, ingredientChange(asWritten(written), ingredient.step, true)), props.onClose)}>
            {t('diary.cooking.leaveOut')}
          </PopupButton>}
        <PopupButton testID='cooked-ingredient-done' mode="contained" loading={busy} disabled={busy || !isReadable}
          onPress={() => save(props.onClose)}>
          {t('common.done')}
        </PopupButton>
      </>}>
      {instead && <HintText>{t('diary.cooking.recipeSays', {written: instead})}</HintText>}
      <View style={styles.amount}>
        <TextInput testID='cooked-amount' mode="outlined" style={styles.field} label={t('diary.portion.howMuch')} value={typed}
          keyboardType="decimal-pad" selectTextOnFocus autoFocus={!ingredient} onChangeText={(text) => {
            setTyped(text);
            edit({...draft, amount: typedAmount(text) ?? null});
          }} />
        <SelectionPopup style={styles.field} label={t('screens.editRecipe.unit')} value={draft.unit ?? ''} options={unitOptions}
          onValueChanged={({value}) => edit({...draft, unit: value})} />
      </View>
      {shortcuts.length > 0 &&
        <ChoiceChips compact values={shortcuts.map(({label}) => label)} isChosen={() => false} label={(label) => label}
          onToggle={(label) => {
            const chosen = shortcuts.find((shortcut) => shortcut.label === label)!.draft;
            change(chosen, chosen.product !== draft.product || exchanged);
          }} />}
      <View style={[styles.food, {borderColor: colors.outlineVariant}]}>
        <View style={styles.texts}>
          {per100?.energyKcal != null &&
            <Text variant="bodyMedium">{t('diary.food.per100', {energy: texts.kcal(per100.energyKcal), unit: unitSymbol(per100.unit)})}</Text>}
          <CalorieLines product={product?.name} missing={missing} />
        </View>
        <IconButton testID='scan-ingredient' icon="barcode-scan" accessibilityLabel={t('diary.add.scan')} onPress={props.onScan} />
        <Button compact testID='other-food' textColor={colors.primaryText} onPress={() => setChoosing(true)}>{t('diary.cooking.otherFood')}</Button>
      </View>
      {product?.openFoodFactsBarcode && <OpenFoodFactsSource />}
      {failure && <Text style={{color: colors.error}}>{failure}</Text>}
    </Popup>
  );
});

interface FoodChoiceProps {
  visible: boolean;
  /** Looked up at once, so what is like it is there to pick. */
  initial: string | undefined;
  onScan: () => void;
  onFood: (food: FoodOrProduct) => void;
  /** For what nobody knows. */
  onName: (name: string) => void;
  onBack?: () => void;
  onDismiss: () => void;
}

const FoodChoice = ({visible, initial, onScan, onFood, onName, onBack, onDismiss}: FoodChoiceProps) => {
  const {t} = useTranslation('translation');
  const [typed, setTyped] = useState(initial ?? '');
  const text = useDelayed(typed);
  const {currentData: found, error} = useFoodSearch(text);
  const isFound = found && [...found.plainFoods, ...found.products].some(({name}) => comparableText(name) === comparableText(text));
  return (
    <Popup tall testID='food-choice' visible={visible} title={t(initial ? 'diary.cooking.whatInstead' : 'diary.cooking.whatGoesIn')}
      onBack={onBack} onDismiss={onDismiss}>
      <View style={styles.search}>
        <Searchbar testID='food-search' autoFocus={!initial} style={styles.searchField} value={typed} onChangeText={setTyped}
          maxLength={INGREDIENT_WORD_MAX_LENGTH} placeholder={t('diary.cooking.search')} />
        <IconButton testID='scan-ingredient' icon="barcode-scan" mode="contained-tonal" accessibilityLabel={t('diary.add.scan')} onPress={onScan} />
      </View>
      <AppScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.found}>
        {found && <FoodGroups found={found} onPress={onFood} />}
        {error && <HintText>{t('diary.add.offline')}</HintText>}
        {found && !isFound &&
          <ListRow testID='use-name' icon="plus" tone="accent" title={t('diary.cooking.addNamed', {name: text})}
            description={t('diary.cooking.addNamedHint')} onPress={() => onName(text)} />}
      </AppScrollView>
    </Popup>
  );
};

const styles = StyleSheet.create({
  amount: {flexDirection: 'row', gap: 12},
  field: {flex: 1},
  food: {flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1, borderRadius: 12, paddingLeft: 14, paddingRight: 6,
    paddingVertical: 6},
  texts: {flex: 1, gap: 2},
  search: {flexDirection: 'row', alignItems: 'center', gap: 4},
  searchField: {flex: 1},
  found: {gap: 16, paddingBottom: 16},
});
