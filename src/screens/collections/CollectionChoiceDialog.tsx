import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Checkbox, Text, TextInput} from 'react-native-paper';
import {HintText} from '../../components/QuestionSection';
import {SectionTitle} from '../../components/SectionTitle';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {CollectionToFill} from '../../helper/cookbook';
import {COLLECTION_NAME_MAX_LENGTH} from '../../helper/nameLimits';
import {useFillCollection} from '../../helper/useFillCollection';
import {withPortal} from '../../helper/withPortal';
import {useAppTheme} from '../../styles/CentralStyles';
import {Popup, PopupButton} from '../../components/Popup';
import {useCollectionChoice} from './useCollectionChoice';

interface Props {
  recipeIds: number[];
  onDone: () => void;
  onDismiss: () => void;
}

// Which collections one or several recipes are in. Nothing changes before it is confirmed.
export const CollectionChoiceDialog = withPortal(function CollectionChoiceDialog(props: Props) {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const {recipeIds} = props;
  const {own, others, statusOf, isFixed, changed, choose, create, save: saveChoice} = useCollectionChoice(recipeIds);
  const {fill} = useFillCollection();
  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<unknown>();

  const save = async () => {
    setSaving(true);
    try {
      await saveChoice(recipeIds);
      const title = newName.trim();
      if (title !== '') {
        const ownId = await create(title);
        // Should the next step fail, trying again must not create it twice.
        setNewName('');
        await fill({title, ownId}, recipeIds, []);
      }
      props.onDone();
    } catch (failure) {
      setError(failure);
      setSaving(false);
    }
  };

  const renderCollection = (collection: CollectionToFill) => {
    const status = statusOf(collection);
    return (
      <Checkbox.Item key={collection.key} mode="android" position="leading" label={collection.title}
        style={styles.collection} labelStyle={styles.label} status={status} disabled={isFixed(collection)}
        onPress={() => choose(collection.key, status !== 'checked')} />
    );
  };

  return (
    <Popup testID='collection-choice' title={t('screens.collections.choiceTitle')} busy={saving}
      dismissable={!changed && newName.trim() === ''} onDismiss={props.onDismiss}
      actions={<>
        <PopupButton disabled={saving} onPress={props.onDismiss}>{t('common.cancel')}</PopupButton>
        <PopupButton testID='save-collection-choice' mode="contained" loading={saving} disabled={saving} onPress={save}>
          {t('common.done')}
        </PopupButton>
      </>}>
      {own.length > 0 && <View>{own.map(renderCollection)}</View>}
      {others.length > 0 &&
        <View>
          <SectionTitle>{t('screens.collections.ofHousehold')}</SectionTitle>
          <HintText>{t('screens.collections.becomesYours')}</HintText>
          {others.map(renderCollection)}
        </View>}
      <TextInput
        testID='new-collection-name'
        mode="outlined"
        dense
        label={t('screens.collections.newTitle')}
        maxLength={COLLECTION_NAME_MAX_LENGTH}
        value={newName}
        onChangeText={setNewName} />
      {error !== undefined && <Text style={{color: colors.error}}>{t(errorMessageKey(error))}</Text>}
    </Popup>
  );
});

const styles = StyleSheet.create({
  collection: {paddingHorizontal: 0},
  label: {textAlign: 'left'},
});
