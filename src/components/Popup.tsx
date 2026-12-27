import React, {ReactNode} from 'react';
import {useTranslation} from 'react-i18next';
import {StyleSheet, View} from 'react-native';
import {Button, ButtonProps, IconButton, Modal, Text} from 'react-native-paper';
import Animated, {Easing, FadeIn, FadeOut, Keyframe, SlideInDown, SlideOutDown} from 'react-native-reanimated';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {useWindowSize} from '../helper/useWindowSize';
import {useAppTheme} from '../styles/CentralStyles';
import {AppScrollView} from './AppScrollView';
import {KeyboardAvoidingScreen} from './KeyboardAvoidingScreen';

interface Props {
  title: string;
  /** Shown before the title. */
  icon?: ReactNode;
  visible?: boolean;
  /** Without it, only one of the actions closes the popup. */
  onDismiss?: () => void;
  /** Goes one step back inside the popup. */
  onBack?: () => void;
  /** Whether a tap beside it closes it too, which must not throw away anything typed. */
  dismissable?: boolean;
  /** Keeps the popup open while its answer is being saved. */
  busy?: boolean;
  /** For content that scrolls by itself and needs a height to do so. */
  tall?: boolean;
  /** For a picture that gains from the room of a large window. */
  wide?: boolean;
  /** One or more {@link PopupButton}, the one that goes ahead last. */
  actions?: ReactNode;
  testID?: string;
  children: ReactNode;
}

/**
 * The one way anything pops up: from the bottom on a phone, in the middle of a larger window.
 *
 * Needs a portal around it. One holding a text field gets it from withPortal.
 *
 * @param {Props} props what it shows and how it closes
 * @return {JSX.Element | null} the popup, while visible
 */
export const Popup = ({visible = true, onDismiss, dismissable = onDismiss !== undefined, busy = false, ...props}: Props) => {
  const {t} = useTranslation('translation');
  const {colors, dark} = useAppTheme();
  const {bottom} = useSafeAreaInsets();
  const atBottom = useWindowSize() === 'narrow';

  if (!visible) {
    return null;
  }

  return (
    <KeyboardAvoidingScreen>
      <Animated.View {...BACKDROP_ANIMATIONS} style={[StyleSheet.absoluteFill, styles.backdrop, {backgroundColor: colors.backdrop}]} />
      <View style={styles.aboveKeyboard}>
        <Modal
          visible
          testID={props.testID}
          dismissable={dismissable && !busy}
          onDismiss={onDismiss}
          theme={OWN_BACKDROP}
          style={atBottom && styles.atBottom}
          contentContainerStyle={[
            styles.frame,
            atBottom ? styles.bottomFrame : [styles.centredFrame, props.wide && styles.wideFrame],
            props.tall && (atBottom ? styles.tallAtBottom : styles.tallCentred),
          ]}>
          <Animated.View
            {...(atBottom ? SHEET_ANIMATIONS : CENTRED_ANIMATIONS)}
            style={[
              styles.surface,
              {backgroundColor: dark ? colors.elevation.level5 : colors.background},
              atBottom ? [styles.bottomSurface, {paddingBottom: bottom + 16}] : styles.centredSurface,
              props.tall && styles.fill,
            ]}>
            <View style={styles.header}>
              {props.onBack &&
                <IconButton icon="arrow-left" style={styles.back} accessibilityLabel={t('common.back')} onPress={props.onBack} />}
              {props.icon}
              <Text variant="titleLarge" accessibilityRole="header" style={styles.title}>{props.title}</Text>
              {onDismiss &&
                <IconButton icon="close" style={styles.close} disabled={busy} accessibilityLabel={t('common.close')}
                  onPress={onDismiss} />}
            </View>
            {props.tall ?
              <View style={[styles.fill, styles.tallContent]}>{props.children}</View> :
              <AppScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                {props.children}
              </AppScrollView>}
            {props.actions && <View style={styles.actions}>{props.actions}</View>}
          </Animated.View>
        </Modal>
      </View>
    </KeyboardAvoidingScreen>
  );
};

/**
 * An answer to a {@link Popup}: "contained" for the one that goes ahead.
 *
 * @param {ButtonProps} props as for any button
 * @return {JSX.Element} the button, sharing the popup's width with the others
 */
export const PopupButton = (props: Omit<ButtonProps, 'style'>) => {
  const {colors} = useAppTheme();
  return <Button mode="outlined" textColor={props.mode === 'contained' ? undefined : colors.primaryText} {...props} style={styles.action} />;
};

const RADIUS = 28;

const OPENING = 400;
const CLOSING = 220;
// Starts fast and settles softly, leaves the other way round.
const SETTLE = Easing.bezier(0.05, 0.7, 0.1, 1);
const LEAVE = Easing.bezier(0.3, 0, 0.8, 0.15);

const BACKDROP_ANIMATIONS = {entering: FadeIn.duration(OPENING / 2), exiting: FadeOut.duration(CLOSING)};
const SHEET_ANIMATIONS = {
  entering: SlideInDown.duration(OPENING).easing(SETTLE),
  exiting: SlideOutDown.duration(CLOSING).easing(LEAVE),
};
// The web ignores a custom easing in keyframes, hence the step in between.
const CENTRED_ANIMATIONS = {
  entering: new Keyframe({
    from: {opacity: 0, transform: [{translateY: 24}, {scale: 0.92}]},
    35: {opacity: 1, transform: [{translateY: 5}, {scale: 0.985}]},
    to: {opacity: 1, transform: [{translateY: 0}, {scale: 1}]},
  }).duration(OPENING),
  exiting: new Keyframe({
    from: {opacity: 1, transform: [{scale: 1}]},
    to: {opacity: 0, transform: [{scale: 0.95}]},
  }).duration(CLOSING),
};

// Paper's own backdrop appears and vanishes at once.
const OWN_BACKDROP = {colors: {backdrop: 'transparent'}};

const styles = StyleSheet.create({
  fill: {flex: 1},
  backdrop: {pointerEvents: 'none'},
  // Paper's modal fills its parent but ignores its padding, so the parent itself has to shrink.
  aboveKeyboard: {flex: 1},
  atBottom: {justifyContent: 'flex-end', marginBottom: 0},
  // The surface inside is what slides and is seen.
  frame: {alignSelf: 'center', justifyContent: 'flex-end', maxHeight: '90%', elevation: 0, boxShadow: 'none'},
  bottomFrame: {width: '100%'},
  centredFrame: {width: '90%', maxWidth: 520},
  wideFrame: {maxWidth: 960},
  tallAtBottom: {height: '90%'},
  tallCentred: {height: '80%', maxHeight: 800, maxWidth: 600},
  surface: {flexShrink: 1, overflow: 'hidden'},
  bottomSurface: {borderTopLeftRadius: RADIUS, borderTopRightRadius: RADIUS},
  centredSurface: {borderRadius: RADIUS, paddingBottom: 20},
  header: {flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48, paddingTop: 12, paddingBottom: 4, paddingLeft: 24, paddingRight: 12},
  back: {margin: 0, marginLeft: -12},
  title: {flex: 1},
  close: {margin: 0},
  scroll: {flexGrow: 0, flexShrink: 1},
  content: {gap: 12, paddingHorizontal: 24, paddingTop: 4, paddingBottom: 8},
  tallContent: {gap: 12, paddingHorizontal: 16},
  // As many beside each other as fit with their whole text.
  actions: {flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 24, paddingTop: 12},
  action: {flexGrow: 1, minWidth: '40%'},
});
