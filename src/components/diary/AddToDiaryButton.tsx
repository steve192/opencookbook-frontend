import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet} from 'react-native';
import {Button} from 'react-native-paper';
import {useFoodDiary} from '../../helper/diary/useFoodDiary';
import {todayKey} from '../../helper/weekplan';
import {PortionSheet} from './PortionSheet';

interface Props {
  recipeId: number;
  title: string;
}

// Only there for somebody who keeps a diary.
export const AddToDiaryButton = ({recipeId, title}: Props) => {
  const {t} = useTranslation('translation');
  const {on} = useFoodDiary();
  const [asking, setAsking] = useState(false);
  return on && (
    <>
      <Button testID='add-to-diary' icon="notebook-plus-outline" style={styles.button} onPress={() => setAsking(true)}>
        {t('diary.addRecipe')}
      </Button>
      {asking && <PortionSheet of={{recipeId, title, plannedMealId: null}} day={todayKey()} onClose={() => setAsking(false)} />}
    </>
  );
};

const styles = StyleSheet.create({
  button: {alignSelf: 'center'},
});
