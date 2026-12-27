import {FontAwesome} from '@expo/vector-icons';
import React, {ReactElement} from 'react';
import {useTranslation} from 'react-i18next';
import {View} from 'react-native';
import {Button, MD3Colors, ProgressBar, Text} from 'react-native-paper';
import Spacer from 'react-spacer';
import CentralStyles, {useAppTheme} from '../styles/CentralStyles';

interface Props {
    error: boolean;
    success: boolean;
    pending: boolean;
    errorContent: string | ReactElement;
    successContent: string | ReactElement;
    pendingContent: string | ReactElement;
    /** Offers to try again below the error. */
    onRetry?: () => void;
}
export const SuccessErrorBanner = (props: Props) => {
  const theme = useAppTheme();
  const {t} = useTranslation('translation');

  const renderError =
  <>
    <FontAwesome style={{textAlign: 'center'}} name="exclamation-circle" size={30} color={theme.colors.error} />
    <Spacer height={20}/>
    <Text accessibilityRole="alert" style={{fontWeight: 'bold', color: theme.colors.error, textAlign: 'center'}}>{props.errorContent}</Text>
    {props.onRetry && <Button theme={{dark: true}} onPress={props.onRetry}>{t('common.retry')}</Button>}
  </>;
  const renderSuccess =
  <>
    <FontAwesome style={{textAlign: 'center'}} name="check-circle" size={30} color={theme.colors.success} />
    <Spacer height={20}/>
    <Text style={{fontWeight: 'bold', color: theme.colors.success, textAlign: 'center'}}>{props.successContent}</Text>
  </>;

  const renderPending =
    <>
      <Text style={{fontWeight: 'bold', color: MD3Colors.neutralVariant100, textAlign: 'center'}}>{props.pendingContent}</Text>
      <Spacer height={20}/>
      <View style={{maxWidth: 300, width: '100%', alignSelf: 'center', justifyContent: 'center'}}>
        <ProgressBar indeterminate={true} />
      </View>
    </>;

  if (!props.error && !props.success && !props.pending) {
    return <></>;
  }

  return (
    <View style={{flex: 1,
      flexDirection: 'column',
      justifyContent: 'center',
      alignItems: 'center'}}>

      <View style={[CentralStyles.contentContainer,
        {
          backgroundColor: 'rgba(0,0,0,0.47)',
        }]}>
        {props.pending && renderPending }
        {props.error && renderError }
        {props.success && renderSuccess }
      </View>
    </View>
  );
};
