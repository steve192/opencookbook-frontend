import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {View} from 'react-native';
import {Chip} from 'react-native-paper';
import {QuestionSection} from '../../components/QuestionSection';
import {FAVOURITES_KEY} from '../../helper/cookbook';
import {useCookbook, useServerWithoutCollections} from '../../helper/useCookbook';
import {useIsOnline} from '../../offline/useIsOnline';
import CentralStyles from '../../styles/CentralStyles';
import {CollectionChoiceDialog} from './CollectionChoiceDialog';

interface Props {
  recipeId: number;
  onOpen: (collection: string) => void;
}

// Which of your collections a recipe is in, also those that fill themselves, and the way to change that.
export const RecipeCollections = ({recipeId, onOpen}: Props) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const withoutCollections = useServerWithoutCollections();
  const [choosing, setChoosing] = useState(false);
  // The heart already says that it is a favourite.
  const shown = useCookbook().cookbook?.collections.filter(({key, recipes}) =>
    key !== FAVOURITES_KEY && recipes.some(({recipe}) => recipe.id === recipeId)) ?? [];
  const inOneByHand = shown.some(({collections}) => collections.some(({rule}) => !rule));

  if (withoutCollections && shown.length === 0) {
    return null;
  }
  return (
    <QuestionSection title={t('screens.collections.title')}>
      <View style={CentralStyles.chipRow}>
        {shown.map(({key, title}) =>
          <Chip key={key} testID='recipe-collection' compact icon="folder-outline" onPress={() => onOpen(key)}>{title}</Chip>)}
        {!withoutCollections &&
          <Chip testID='choose-collections' compact mode="outlined" disabled={!online}
            icon={inOneByHand ? 'pencil-outline' : 'plus'} onPress={() => setChoosing(true)}>
            {t(inOneByHand ? 'common.change' : 'screens.collections.addTo')}
          </Chip>}
      </View>
      {choosing &&
        <CollectionChoiceDialog recipeIds={[recipeId]} onDone={() => setChoosing(false)}
          onDismiss={() => setChoosing(false)} />}
    </QuestionSection>
  );
};
