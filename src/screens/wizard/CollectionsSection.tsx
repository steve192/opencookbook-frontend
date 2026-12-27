import React from 'react';
import {useTranslation} from 'react-i18next';
import {View} from 'react-native';
import {Chip} from 'react-native-paper';
import {QuestionSection} from '../../components/QuestionSection';
import {errorMessageKey} from '../../helper/apiErrorMessage';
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

  const create = (title: string) => choice.create(title)
      .catch((error) => SnackbarUtil.show({message: t(errorMessageKey(error))}));

  return (
    <QuestionSection title={t('screens.collections.title')}>
      <View style={CentralStyles.chipRow}>
        {choice.collections.map((collection) => {
          const chosen = choice.statusOf(collection) === 'checked';
          return (
            <Chip key={collection.id} testID='edit-recipe-collection' selected={chosen} showSelectedCheck
              onPress={() => choice.choose(collection.id, !chosen)}>
              {collection.title}
            </Chip>
          );
        })}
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
    </QuestionSection>
  );
};
