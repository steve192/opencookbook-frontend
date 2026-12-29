import {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Button, Surface} from 'react-native-paper';
import {StoredDiaryTarget} from '../../api/types/diary';
import {DivisionFields} from '../../components/diary/DivisionFields';
import {LoadingScreen} from '../../components/LoadingScreen';
import {PageFrame} from '../../components/PageFrame';
import {ScreenFooter} from '../../components/ScreenFooter';
import {dividedLike, divisionOf} from '../../helper/diary/targets';
import {useDiaryTarget} from '../../helper/diary/useDiary';
import {useSaveTarget} from '../../helper/diary/useSaveTarget';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {useIsOnline} from '../../offline/useIsOnline';
import CentralStyles from '../../styles/CentralStyles';

type Props = NativeStackScreenProps<MainNavigationProps, 'DiaryDivisionScreen'>;

// How the day's target falls on the meals and the week.
export const DiaryDivisionScreen = (props: Props) => {
  const target = useDiaryTarget();
  return target ? <Division {...props} target={target} /> : <LoadingScreen />;
};

const Division = ({navigation, target}: Props & {target: StoredDiaryTarget}) => {
  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const [division, setDivision] = useState(divisionOf(target));
  const {save, saving} = useSaveTarget(() => navigation.goBack());
  return (
    <Surface style={CentralStyles.screen}>
      <PageFrame grouped><DivisionFields target={target} division={division} onChange={setDivision} /></PageFrame>
      <ScreenFooter>
        <Button testID='division-save' mode="contained" loading={saving} disabled={saving || !online}
          onPress={() => save(dividedLike(target, division))}>
          {t('common.save')}
        </Button>
      </ScreenFooter>
    </Surface>
  );
};
