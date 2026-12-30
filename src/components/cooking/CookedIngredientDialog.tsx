import React, {useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Keyboard, StyleSheet, View} from 'react-native';
import {Button, IconButton, Searchbar, Text, TextInput} from 'react-native-paper';
import {FoodOrProduct} from '../../api/types/diary';
import {CookedIngredient, CookedIngredientChange, CookedDish} from '../../api/types/diaryCooking';
import {newClientId} from '../../helper/clientId';
import {
  asWritten, chosenFood, IngredientDraft, ingredientChange, missingOf, sameAmount, UnitTexts, withFood, withSizes, writtenInstead,
} from '../../helper/diary/cooking';
import {amountInFood, fitsFood} from '../../helper/diary/countUnits';
import {ChosenAmount, kindOfUnit, sizesOf} from '../../helper/diary/portionSizes';
import {unitSymbol, useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {useProductSizes} from '../../helper/diary/useProductSizes';
import {useFoodSearch} from '../../helper/diary/useFoodSearch';
import {comparableText} from '../../helper/ingredientMatching';
import {amountLabel} from '../../helper/servings';
import {INGREDIENT_WORD_MAX_LENGTH} from '../../helper/nameLimits';
import {typedAmount} from '../../helper/typedNumber';
import {useCountUnits} from '../../helper/useCountUnits';
import {useDelayed} from '../../helper/useDelayed';
import {useSending} from '../../helper/useSending';
import {useUnitOptions} from '../../helper/useUnitOptions';
import {withPortal} from '../../helper/withPortal';
import {useAppTheme} from '../../styles/CentralStyles';
import {AppScrollView} from '../AppScrollView';
import {AmountChips, AmountChoice, AmountChoices} from '../diary/AmountChips';
import {AmountCounter} from '../diary/AmountCounter';
import {FoodGroups} from '../diary/FoodGroups';
import {OpenFoodFactsSource} from '../diary/OpenFoodFactsSource';
import {PortionSizeLink} from '../diary/PortionSizeLink';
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
  /** The product, once its sizes were changed. */
  resized: FoodOrProduct | undefined;
  /** The way to the sizes of a product, where they can be changed. */
  openSizes: ReturnType<typeof useProductSizes>;
  onSave: (id: string, change: CookedIngredientChange) => Promise<CookedDish>;
  /** Only for something that is not the recipe's. */
  onRemove?: () => Promise<unknown>;
  onClose: () => void;
}

const amountText = (amount: number | null, locale: string): string =>
  amount === null ? '' : amount.toLocaleString(locale, {maximumFractionDigits: 2, useGrouping: false});

// Says what of an ingredient goes in, and which. Something new is looked up first.
export const CookedIngredientDialog = withPortal(function CookedIngredientDialog({ingredient, visible, ...props}: Props) {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const unitOptions = useUnitOptions();
  const countUnits = useCountUnits();
  const [draft, setDraft] = useState<IngredientDraft | undefined>(ingredient);
  const [typed, setTyped] = useState(amountText(ingredient?.amount ?? null, texts.locale));
  const [choosing, setChoosing] = useState(!ingredient);
  // The food is no longer the one whose status is known.
  const [exchanged, setExchanged] = useState(false);
  // Of something new, so sending it again adds it only once.
  const [newId, setNewId] = useState(newClientId);
  // Told once, as something else may need another unit.
  const [unclear, setUnclear] = useState(false);
  // Somebody wants another unit than those of the product.
  const [byUnit, setByUnit] = useState(false);
  const {busy, failure, send} = useSending();

  const edit = (changed: IngredientDraft | undefined) => {
    setDraft(changed);
    setUnclear(false);
  };
  const change = (changed: IngredientDraft, isExchanged: boolean) => {
    edit(changed);
    setExchanged(isExchanged);
    setByUnit(false);
    setTyped(amountText(changed.amount, texts.locale));
    Keyboard.dismiss();
    setChoosing(false);
  };
  const written = ingredient?.written;
  const units: UnitTexts = {symbol: unitSymbol, pieceWord: texts.pieceWord, countUnits};
  const choose = (food: FoodOrProduct) => change(withFood(draft, food, written, units), true);

  useEffect(() => {
    if (props.scanned) {
      choose(props.scanned);
      props.onScannedTaken();
    }
  }, [props.scanned]);

  useEffect(() => {
    if (props.resized && draft) {
      change(withSizes(draft, props.resized, written, units), true);
    }
  }, [props.resized]);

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

  const current = ingredient && {...ingredient, ...draft, leftOut: false};
  const {product, per100} = draft;
  const sizes = product ? sizesOf(product) : [];
  // Undefined for units the product has no size for.
  const countedLike = (unit: string | null): ChosenAmount | undefined => {
    if (unit === unitSymbol(product!.unit)) {
      return {typed, kind: null};
    }
    const kind = kindOfUnit(unit, sizes, texts.pieceWord);
    return kind && {typed, kind};
  };
  const counted = product ? countedLike(draft.unit) : undefined;
  const showsUnit = !counted || byUnit;
  const wayOf = (label: string, way: IngredientDraft, isChosen: boolean): AmountChoice =>
    ({label, isChosen, onChoose: () => change(way, way.product !== product || exchanged)});
  const food = chosenFood(draft);
  const writtenAmount = written && (food ? amountInFood(written, food, countUnits) : written);
  const likeWritten: AmountChoice[] = !written ? [] : [
    ...(writtenAmount && writtenAmount.amount !== null ?
      [wayOf(t('diary.cooking.amountLikeWritten', {amount: amountLabel(writtenAmount, texts.locale)}),
          {...draft, amount: writtenAmount.amount, unit: writtenAmount.unit}, sameAmount(draft, writtenAmount))] : []),
    ...(draft.name !== written.name ? [wayOf(t('diary.cooking.likeWritten'), asWritten(written), false)] : []),
  ];
  const otherUnit: AmountChoice = {
    label: t('diary.cooking.otherUnit'),
    isChosen: showsUnit && !likeWritten.some(({isChosen}) => isChosen),
    onChoose: () => setByUnit(true),
  };
  const count = ({typed: text, kind}: ChosenAmount) => {
    const amount = typedAmount(text) ?? null;
    setTyped(text);
    setByUnit(false);
    edit({...draft, amount, unit: kind === null ? unitSymbol(product!.unit) : texts.pieceWord(kind, amount ?? 1)});
  };
  const openSizes = props.openSizes(product?.id);
  const ways = likeWritten.filter(({isChosen}) => !isChosen);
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
      {showsUnit ?
        <View style={styles.amount}>
          <TextInput testID='cooked-amount' mode="outlined" style={styles.field} label={t('diary.portion.howMuch')} value={typed}
            keyboardType="decimal-pad" selectTextOnFocus autoFocus={!ingredient} onChangeText={(text) => {
              setTyped(text);
              edit({...draft, amount: typedAmount(text) ?? null});
            }} />
          <SelectionPopup style={styles.field} label={t('screens.editRecipe.unit')} value={draft.unit ?? ''}
            options={food ? unitOptions.filter(({value}) => fitsFood(value, food, countUnits)) : unitOptions}
            onValueChanged={({value}) => {
              setByUnit(true);
              edit({...draft, unit: value});
            }} />
        </View> :
        <AmountCounter testID='cooked-amount' amount={counted} sizes={sizes} unit={product!.unit} onChange={count} />}
      {product ?
        <AmountChips amount={showsUnit ? undefined : counted} sizes={sizes} unit={product.unit} onChange={count} first={likeWritten}
          last={[otherUnit]} /> :
        ways.length > 0 && <AmountChoices choices={ways} />}
      {product && openSizes && <PortionSizeLink cooking portion={product.portion} unit={product.unit} onPress={openSizes} />}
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
