import React from 'react';
import {useTranslation} from 'react-i18next';
import {View} from 'react-native';
import {Chip} from 'react-native-paper';
import {HintText, QuestionSection} from '../../components/QuestionSection';
import {errorMessageKey} from '../../helper/apiErrorMessage';
import {CollectionToFill} from '../../helper/cookbook';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {COLLECTION_NAME_MAX_LENGTH} from '../../helper/nameLimits';
import {TextPromptUtil} from '../../helper/TextPrompt';
import {useIsOnline} from '../../offline/useIsOnline';
import CentralStyles from '../../styles/CentralStyles';
import {CollectionChoice} from '../collections/useCollectionChoice';

// The collections a recipe is to be in once it is saved. A new one is there at once, still empty.
export const CollectionsSection = ({choice}: {choice: CollectionChoice}) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();

  const create = (title: string) => choice.add(title)
      .catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));

  const isChosen = (collection: CollectionToFill) => choice.statusOf(collection) === 'checked';

  const renderCollection = (collection: CollectionToFill, icon?: string, label?: string) => {
    const chosen = isChosen(collection);
    return (
      <Chip key={collection.key} testID='edit-recipe-collection' icon={chosen ? undefined : icon} selected={chosen} accessibilityLabel={label}
        showSelectedCheck disabled={choice.isFixed(collection)} onPress={() => choice.choose(collection.key, !chosen)}>
        {collection.title}
      </Chip>
    );
  };

  return (
    <QuestionSection title={t('screens.collections.title')}>
      <View style={CentralStyles.chipRow}>
        {choice.own.map((collection) => renderCollection(collection))}
        {choice.others.map((collection) => renderCollection(collection, 'account-group-outline',
            `${collection.title}, ${t('screens.collections.ofHousehold')}`))}
        <Chip testID='add-collection' mode="outlined" icon="plus" disabled={!online} onPress={() => TextPromptUtil.show({
          title: t('screens.collections.newTitle'),
          label: t('screens.collections.name'),
          maxLength: COLLECTION_NAME_MAX_LENGTH,
          confirm: t('common.create'),
          cancel: t('common.cancel'),
          onConfirm: create,
        })}>
          {t('screens.collections.newTitle')}
        </Chip>
      </View>
      {choice.others.some((collection) => isChosen(collection) && !choice.isFixed(collection)) &&
        <HintText>{t('screens.collections.becomesYours')}</HintText>}
    </QuestionSection>
  );
};
