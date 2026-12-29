import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {IconButton, Text, TextInput} from 'react-native-paper';
import {
  useAddPotMutation, useChangePotMutation, useDeletePotMutation, useGetCookedDishQuery, useGetPotsQuery,
} from '../../api/endpoints/diaryCooking';
import {KitchenPot} from '../../api/types/diaryCooking';
import {useDiaryTexts} from '../../helper/diary/useDiaryTexts';
import {PromptUtil} from '../../helper/Prompt';
import {typedAmount} from '../../helper/typedNumber';
import {useSending} from '../../helper/useSending';
import {withPortal} from '../../helper/withPortal';
import {useAppTheme} from '../../styles/CentralStyles';
import {AmountField} from '../diary/AmountField';
import {ListGroup} from '../ListGroup';
import {ListRow, RadioListRow} from '../ListRow';
import {Popup, PopupButton} from '../Popup';
import {HintText} from '../QuestionSection';

// The pot a dish is in, so nobody has to weigh it empty every time.
export const PotRow = ({dishId}: {dishId: number}) => {
  const {t} = useTranslation('translation');
  const texts = useDiaryTexts();
  const {data: pots} = useGetPotsQuery();
  const {data: dish} = useGetCookedDishQuery(dishId);
  const [changePot] = useChangePotMutation();
  const [choosing, setChoosing] = useState(false);
  const potId = dish?.potId ?? null;
  const pot = pots?.find(({id}) => id === potId);
  return (
    <>
      <ListGroup>
        <ListRow opensPage testID='choose-pot' icon="pot-steam-outline" title={t('diary.pot.pot')}
          value={pot ? `${pot.name}, ${texts.grams(pot.grams)}` : t('diary.pot.choose')} onPress={() => setChoosing(true)} />
      </ListGroup>
      {choosing &&
        <PotDialog potId={potId} onChange={(chosen) => changePot({id: dishId, potId: chosen}).unwrap()} onClose={() => setChoosing(false)} />}
    </>
  );
};

interface DialogProps {
  potId: number | null;
  onChange: (potId: number | null) => Promise<unknown>;
  onClose: () => void;
}

/** The server's limit. */
const NAME_MAX_LENGTH = 60;

const PotDialog = withPortal(function PotDialog({potId, onChange, onClose}: DialogProps) {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const texts = useDiaryTexts();
  const {data: pots = []} = useGetPotsQuery();
  const [addPot] = useAddPotMutation();
  const [deletePot] = useDeletePotMutation();
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [typed, setTyped] = useState('');
  const {busy, failure, send} = useSending();
  const grams = typedAmount(typed);
  const choose = (chosen: number | null) => send(() => onChange(chosen), onClose);
  const askToDelete = (pot: KitchenPot) => PromptUtil.show({
    title: t('diary.pot.deleteTitle'),
    message: t('diary.pot.deleteMessage', {name: pot.name}),
    destructive: true,
    confirm: t('common.delete'),
    cancel: t('common.cancel'),
    onConfirm: () => send(() => deletePot(pot.id).unwrap()),
  });
  const problem = failure && <Text style={{color: colors.error}}>{failure}</Text>;

  if (adding) {
    return (
      <Popup testID='new-pot' title={t('diary.pot.new')} busy={busy} onBack={() => setAdding(false)} onDismiss={onClose}
        actions={
          <PopupButton testID='new-pot-save' mode="contained" loading={busy} disabled={busy || !grams || name.trim() === ''}
            onPress={() => send(() => addPot({name: name.trim(), grams: grams!}).unwrap().then(({id}) => onChange(id)), onClose)}>
            {t('common.save')}
          </PopupButton>}>
        <HintText>{t('diary.pot.newHint')}</HintText>
        <TextInput testID='pot-name' autoFocus mode="outlined" label={t('diary.pot.name')} value={name} maxLength={NAME_MAX_LENGTH}
          onChangeText={setName} />
        <View style={styles.fields}>
          <AmountField testID='pot-weight' label={t('diary.pot.weight')} unit="g" value={typed} onChange={setTyped} />
        </View>
        {problem}
      </Popup>
    );
  }

  return (
    <Popup testID='pots' title={t('diary.pot.title')} busy={busy} onDismiss={onClose}>
      <HintText>{t('diary.pot.hint')}</HintText>
      <ListGroup radio>
        {pots.map((pot) => (
          <View key={pot.id} style={styles.pot}>
            <View style={styles.choice}>
              <RadioListRow title={pot.name} description={texts.grams(pot.grams)} checked={pot.id === potId} disabled={busy}
                onPress={() => choose(pot.id)} />
            </View>
            <IconButton icon="delete-outline" size={20} disabled={busy} accessibilityLabel={t('common.removeNamed', {name: pot.name})}
              onPress={() => askToDelete(pot)} />
          </View>
        ))}
        <RadioListRow title={t('diary.pot.unknown')} checked={potId === null} disabled={busy} onPress={() => choose(null)} />
        <ListRow testID='add-pot' icon="plus" tone="accent" title={t('diary.pot.new')} onPress={() => setAdding(true)} />
      </ListGroup>
      {problem}
    </Popup>
  );
});

const styles = StyleSheet.create({
  // The field grows along a row.
  fields: {flexDirection: 'row'},
  pot: {flexDirection: 'row', alignItems: 'center'},
  choice: {flex: 1},
});
