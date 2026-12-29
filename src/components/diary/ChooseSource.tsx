import {useNavigation} from '@react-navigation/native';
import React, {useEffect} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';
import {FoodOrProduct} from '../../api/types/diary';
import {formatBarcode} from '../../helper/diary/barcode';
import {setAppbarOptions} from '../../navigation/appbarOptions';
import {ProductSource} from '../../navigation/NavigationRoutes';
import {ListGroup} from '../ListGroup';
import {OptionCard} from '../OptionCard';
import {PageFrame} from '../PageFrame';
import {HintText} from '../QuestionSection';
import {EnterWays} from './EnterWays';
import {FoodRow} from './FoodRow';
import {OpenFoodFactsGroup} from './OpenFoodFactsGroup';

interface Props {
  barcode: string;
  own: FoodOrProduct | undefined;
  openFoodFacts: FoodOrProduct;
  onChoose: (source: ProductSource) => void;
  onEnter: (way: {hasPhoto?: true}) => void;
  onPickFood: () => void;
}

// Which of two sources describes the package somebody holds. Both stay apart: neither fills in or corrects the other.
export const ChooseSource = ({barcode, own, openFoodFacts, onChoose, onEnter, onPickFood}: Props) => {
  const {t} = useTranslation('translation');
  const navigation = useNavigation();

  useEffect(() => setAppbarOptions(navigation, {title: t('diary.chooseSource.title')}), [navigation, t]);

  return (
    <PageFrame grouped>
      <View style={styles.question}>
        <Text variant="bodySmall">{formatBarcode(barcode)}</Text>
        <Text variant="headlineSmall">{t(own ? 'diary.chooseSource.whichFits' : 'diary.chooseSource.doesItFit')}</Text>
        <HintText>{t('diary.chooseSource.compare')}</HintText>
      </View>
      <ListGroup title="CookPal" footer={own ? undefined : t('diary.chooseSource.notInCookPal')}>
        {own ?
          <FoodRow withMacros testID='choose-own' food={own} onPress={() => onChoose('own')} /> :
          <EnterWays onOpen={onEnter} onPickFood={onPickFood} />}
      </ListGroup>
      <OpenFoodFactsGroup>
        <FoodRow withMacros testID='choose-open-food-facts' food={openFoodFacts} onPress={() => onChoose('openFoodFacts')} />
      </OpenFoodFactsGroup>
      {own &&
        <ListGroup>
          <OptionCard icon="pencil" title={t('diary.chooseSource.enter')} description={t('diary.chooseSource.enterHint')}
            onPress={() => onEnter({})} />
        </ListGroup>}
    </PageFrame>
  );
};

const styles = StyleSheet.create({
  question: {gap: 6, paddingHorizontal: 16},
});
