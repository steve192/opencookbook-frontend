import {useIsFocused} from '@react-navigation/native';
import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {CameraView, useCameraPermissions} from 'expo-camera';
import React, {useEffect, useRef, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Platform, StyleSheet, View} from 'react-native';
import {Button, Icon, IconButton, Surface, Text, TextInput} from 'react-native-paper';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {Popup, PopupButton} from '../../components/Popup';
import {HintText} from '../../components/QuestionSection';
import {typedBarcode} from '../../helper/diary/barcode';
import {readBarcodesOurselves} from '../../helper/diary/ownBarcodeReader';
import {withPortal} from '../../helper/withPortal';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import CentralStyles, {useAppTheme} from '../../styles/CentralStyles';

type Props = NativeStackScreenProps<MainNavigationProps, 'DiaryScanScreen'>;

const BARCODES = {barcodeTypes: ['ean13' as const, 'ean8' as const, 'upc_a' as const]};

// "on" keeps focusing in browsers, where "off" means focusing by hand. In the app it is the other way round.
const AUTOFOCUS = Platform.OS === 'web' ? 'on' : 'off';

readBarcodesOurselves();

const TypeBarcodeDialog = withPortal(function TypeBarcodeDialog(props: {onDismiss: () => void, onTyped: (barcode: string) => void}) {
  const {t} = useTranslation('translation');
  const [typed, setTyped] = useState('');
  const barcode = typedBarcode(typed);
  const done = () => barcode && props.onTyped(barcode);
  return (
    <Popup title={t('diary.scan.typeNumber')} onDismiss={props.onDismiss}
      actions={
        <PopupButton testID='barcode-typed' mode="contained" disabled={!barcode} onPress={done}>{t('diary.scan.find')}</PopupButton>}>
      <TextInput testID='barcode-field' mode="outlined" autoFocus keyboardType="number-pad" label={t('diary.scan.number')}
        value={typed} onChangeText={setTyped} onSubmitEditing={done} />
      <HintText>{t(typed.replace(/\s/g, '').length === 13 && !barcode ? 'diary.scan.wrongNumber' : 'diary.scan.numberHint')}</HintText>
    </Popup>
  );
});

export const DiaryScanScreen = ({navigation, route}: Props) => {
  const {t} = useTranslation('translation');
  const {colors} = useAppTheme();
  const {bottom} = useSafeAreaInsets();
  const [permission, askPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [typing, setTyping] = useState(false);
  const [broken, setBroken] = useState(false);
  const focused = useIsFocused();
  // The camera reports the same barcode several times a second.
  const found = useRef(false);

  useEffect(() => {
    if (permission && !permission.granted && permission.canAskAgain) {
      askPermission().catch(() => setBroken(true));
    }
  }, [permission?.granted]);

  const open = (barcode: string) => {
    if (!found.current) {
      found.current = true;
      navigation.replace('DiaryProductScreen', {...route.params, barcode});
    }
  };

  const seeing = permission?.granted && !broken;
  return (
    <Surface style={CentralStyles.screen}>
      {seeing && focused &&
        <CameraView style={StyleSheet.absoluteFill} facing="back" autofocus={AUTOFOCUS} enableTorch={torch} barcodeScannerSettings={BARCODES}
          onBarcodeScanned={typing ? undefined : ({data}) => {
            const barcode = typedBarcode(data);
            if (barcode) {
              open(barcode);
            }
          }}
          onMountError={() => setBroken(true)} />}
      <View style={styles.middle}>
        {seeing ?
          <View style={styles.frame} /> :
          <>
            <Icon source="camera-off-outline" size={48} color={colors.onSurfaceVariant} />
            {permission && <Text style={styles.noCamera}>{t('diary.scan.noCamera')}</Text>}
          </>}
      </View>
      <Surface elevation={2} style={[styles.below, {paddingBottom: bottom + 16}]}>
        <Text variant="bodyMedium" style={styles.hint}>{seeing && t('diary.scan.hint')}</Text>
        {seeing &&
          <IconButton icon={torch ? 'flashlight-off' : 'flashlight'} accessibilityLabel={t('diary.scan.light')}
            onPress={() => setTorch(!torch)} />}
        <Button mode="contained-tonal" testID='type-barcode' onPress={() => setTyping(true)}>{t('diary.scan.typeNumber')}</Button>
      </Surface>
      {typing && <TypeBarcodeDialog onDismiss={() => setTyping(false)} onTyped={(barcode) => {
        setTyping(false);
        open(barcode);
      }} />}
    </Surface>
  );
};

const styles = StyleSheet.create({
  middle: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24},
  frame: {width: '86%', maxWidth: 420, aspectRatio: 1.6, borderRadius: 20, borderWidth: 3, borderColor: 'white'},
  noCamera: {textAlign: 'center', maxWidth: 360},
  below: {flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, padding: 16},
  hint: {flex: 1, minWidth: 140},
});
