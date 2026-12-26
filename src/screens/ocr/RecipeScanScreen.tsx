import {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ImageManipulator} from 'expo-image-manipulator';
import React, {useEffect, useReducer, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Image, StyleSheet, View} from 'react-native';
import {ActivityIndicator, Button, Card, IconButton, Surface, Text} from 'react-native-paper';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import AppPersistence from '../../AppPersistence';
import {PhotoSourceButtons} from '../../components/PhotoSourceChoice';
import {QuadCropper} from '../../components/QuadCropper';
import {useDetectPageEdgesMutation, useRefineRecipeScanMutation, useScanRecipeMutation} from '../../api/endpoints/scan';
import {ScanJob} from '../../api/types/scan';
import {SnackbarUtil} from '../../helper/GlobalSnackbar';
import {PhotoSource, pickPhoto} from '../../helper/pickPhoto';
import {PromptUtil} from '../../helper/Prompt';
import {holdDraft} from '../../helper/recipeDraftHandover';
import {BlockAnswer, BlockAreas, buildCorrections, confirmedAreas, hasCorrections} from '../../helper/recipeScanBlocks';
import {buildScanPayload, Crop, cropFromDetection} from '../../helper/recipeScanCrop';
import {editedPage, MAX_SCAN_PAGES, pagesOf, scanPagesReducer} from '../../helper/recipeScanPages';
import {rotationDegrees, Turn} from '../../helper/recipeScanRotation';
import {jobsAhead, progressMessageKey} from '../../helper/scanJob';
import {useScanJob} from '../../helper/useScanJob';
import {MainNavigationProps} from '../../navigation/NavigationRoutes';
import {useIsOnline} from '../../offline/useIsOnline';
import {BlockConfirmation} from './BlockConfirmation';
import {AppScrollView} from '../../components/AppScrollView';
import {shownLanguage} from '../../i18n/languages';

type Props = NativeStackScreenProps<MainNavigationProps, 'RecipeScanScreen'>;

/**
 * Reading a recipe from photographs.
 *
 * @param {Props} props the navigation props for this screen
 * @return {JSX.Element} the screen
 */
export const RecipeScanScreen = (props: Props) => {
  const {t, i18n} = useTranslation('translation');
  const insets = useSafeAreaInsets();

  const [{pages, editing}, dispatch] = useReducer(scanPagesReducer, props.route.params?.photoUris, pagesOf);
  const online = useIsOnline();
  const [scanRecipe] = useScanRecipeMutation();
  const [detectPageEdges] = useDetectPageEdgesMutation();
  const [refineRecipeScan] = useRefineRecipeScanMutation();
  const {scan, start} = useScanJob();
  const [correcting, setCorrecting] = useState(false);
  // Rewriting the file takes a moment on a large photograph, and turning it twice at once
  // would race two rewrites of the same page against each other.
  const [turning, setTurning] = useState(false);

  useEffect(() => {
    props.navigation.setOptions({
      title: `${t('screens.recipeScan.screenTitle')} (${t('common.experimental')})`,
    });
  }, [props.navigation, t]);

  const page = editedPage({pages, editing});

  const addPage = async (source: PhotoSource) => {
    const uri = await pickPhoto(t, source);
    if (uri) {
      dispatch({type: 'added', uri});
      void findThePage(uri);
    }
  };

  // Asks the server where the page is, and moves that page's crop onto it.
  const findThePage = async (uri: string) => {
    try {
      const detection = await detectPageEdges(uri).unwrap();
      if (detection.detected) {
        dispatch({type: 'detected', uri, crop: cropFromDetection(detection)});
      }
    } catch {
      // The crop still works by hand, which is all this was saving.
    }
  };

  // Shared photos get their page found like picked ones.
  useEffect(() => {
    pages.forEach((entry) => findThePage(entry.uri));
  }, []);

  const turnPage = async (turn: Turn) => {
    if (!page || turning) {
      return;
    }
    // Named rather than indexed, because the file is rewritten while somebody could be
    // selecting or reordering the pages.
    const uri = page.uri;
    setTurning(true);
    try {
      const context = ImageManipulator.manipulate(uri);
      context.rotate(rotationDegrees(turn));
      const rendered = await context.renderAsync();
      const turned = await rendered.saveAsync({compress: 0.9});
      dispatch({type: 'turned', uri, turnedUri: turned.uri, turn});
    } catch {
      SnackbarUtil.show({message: t('screens.recipeScan.rotationFailed')});
    } finally {
      setTurning(false);
    }
  };

  // Asks, once, whether the photographs may be kept.
  const askAboutKeepingPhotos = async (): Promise<boolean> => {
    const stored = await AppPersistence.getScanTrainingConsent();
    if (stored !== undefined) {
      return stored;
    }
    const answer = await PromptUtil.ask({
      title: t('screens.recipeScan.consent.title'),
      message: t('screens.recipeScan.consent.message'),
      confirm: t('screens.recipeScan.consent.yes'),
      cancel: t('screens.recipeScan.consent.no'),
    });
    await AppPersistence.setScanTrainingConsent(answer);
    return answer;
  };

  const startScan = async () => {
    const consent = await askAboutKeepingPhotos();
    await start(() => scanRecipe({
      imageUris: pages.map((entry) => entry.uri),
      payload: buildScanPayload(pages, {language: shownLanguage(i18n), trainingConsent: consent}),
      trainingConsent: consent,
    }).unwrap());
  };

  const openInWizard = async (finished: ScanJob, confirmed: BlockAreas) => {
    if (!finished.recipe) {
      return;
    }
    // Handed over rather than saved: nothing reaches the cookbook until somebody presses save.
    const donated = await AppPersistence.getScanTrainingConsent();
    holdDraft(finished.recipe, donated ? {jobId: finished.id, confirmed} : undefined);
    props.navigation.replace('RecipeWizardScreen', {hasDraft: true});
  };

  // Applies the answers to the block questions, then opens the wizard.
  const applyCorrections = async (job: ScanJob, answers: BlockAnswer[]) => {
    const confirmed = confirmedAreas(answers, job.blocks ?? {});
    if (!hasCorrections(answers)) {
      await openInWizard(job, confirmed);
      return;
    }

    setCorrecting(true);
    try {
      const corrected = await refineRecipeScan({jobId: job.id, corrections: buildCorrections(answers)}).unwrap();
      await openInWizard(corrected.recipe ? corrected : job, confirmed);
    } catch {
      // The reading itself succeeded; a failed correction should not throw that away.
      SnackbarUtil.show({message: t('screens.recipeScan.correctionFailed')});
      await openInWizard(job, confirmed);
    }
  };

  const renderPages = () => (
    <View style={styles.screen}>
      {page ?
        <QuadCropper
          imageUri={page.uri}
          crop={page.crop}
          onCropChange={(crop: Crop) => dispatch({type: 'cropped', crop})}
          style={styles.cropper} /> :
        <View style={styles.empty}>
          <Text style={styles.hint}>{t('screens.recipeScan.introduction')}</Text>
        </View>
      }

      <View style={[styles.panel, {paddingBottom: insets.bottom + 16}]}>
        {page &&
          <>
            <Text style={styles.hint}>{t('screens.recipeScan.cropHint')}</Text>
            <View style={styles.turns}>
              <IconButton icon="rotate-left" mode="contained-tonal" disabled={turning}
                accessibilityLabel={t('screens.recipeScan.rotateLeft')}
                onPress={() => turnPage('left')} />
              <IconButton icon="rotate-right" mode="contained-tonal" disabled={turning}
                accessibilityLabel={t('screens.recipeScan.rotateRight')}
                onPress={() => turnPage('right')} />
            </View>
            {renderPageStrip()}
          </>
        }

        <View style={styles.actions}>
          <PhotoSourceButtons disabled={pages.length >= MAX_SCAN_PAGES} onChoose={addPage} />
        </View>

        {pages.length >= MAX_SCAN_PAGES &&
          <Text style={styles.hint}>{t('screens.recipeScan.pageLimit', {count: MAX_SCAN_PAGES})}</Text>}

        {renderFailure()}

        <Button mode="contained" icon="text-recognition"
          disabled={!online || pages.length === 0} onPress={startScan}>
          {t('screens.recipeScan.startScan')}
        </Button>
      </View>
    </View>
  );

  const renderPageStrip = () => (
    <AppScrollView horizontal style={styles.strip}>
      {pages.map((entry, index) => (
        <View key={entry.uri} style={styles.thumbnailWrapper}>
          <IconButton
            icon={index === editing ? 'image-edit' : 'image'}
            selected={index === editing}
            onPress={() => dispatch({type: 'selected', index})} />
          <Image source={{uri: entry.uri}} style={styles.thumbnail} />
          <Text variant="labelSmall">{t('screens.recipeScan.page', {number: index + 1})}</Text>
          <View style={styles.thumbnailActions}>
            <IconButton icon="arrow-left" size={16} disabled={index === 0}
              onPress={() => dispatch({type: 'moved', from: index, to: index - 1})} />
            <IconButton icon="delete-outline" size={16}
              onPress={() => dispatch({type: 'removed', index})} />
            <IconButton icon="arrow-right" size={16} disabled={index === pages.length - 1}
              onPress={() => dispatch({type: 'moved', from: index, to: index + 1})} />
          </View>
        </View>
      ))}
    </AppScrollView>
  );

  const renderScanning = (job?: ScanJob) => {
    const ahead = jobsAhead(job?.status ?? 'QUEUED', job?.queuePosition);
    return (
      <View style={styles.waiting}>
        <ActivityIndicator size="large" />
        <Text variant="titleMedium" style={styles.waitingTitle}>
          {t(progressMessageKey('screens.recipeScan', job?.status ?? 'QUEUED'))}
        </Text>
        {ahead !== undefined &&
          <Text style={styles.hint}>
            {t('scan.queuedBehind', {count: ahead})}
          </Text>
        }
        <Text style={styles.hint}>
          {t(job?.readingHandwriting ? 'screens.recipeScan.readingHandwriting' : 'screens.recipeScan.takesAMoment')}
        </Text>
      </View>
    );
  };

  // On the page it sends people back to, rather than in a snackbar: the reasons run to a
  // sentence or two, and several of them are asking for a different photograph.
  const renderFailure = () => scan.state === 'failed' && (
    <Card style={styles.status}>
      <Card.Content>
        <Text variant="titleSmall">{t('scan.failed')}</Text>
        <Text>{t(scan.failure.messageKey)}</Text>
        {scan.failure.retryable &&
          <Button disabled={!online} onPress={startScan}>{t('screens.recipeScan.tryAgain')}</Button>}
      </Card.Content>
    </Card>
  );

  return (
    <Surface style={styles.screen}>
      {(scan.state === 'idle' || scan.state === 'failed') && renderPages()}
      {scan.state === 'running' && renderScanning(scan.job)}
      {scan.state === 'read' && (correcting ?
        renderScanning(scan.job) :
        <BlockConfirmation
          pages={pages}
          blocks={scan.job.blocks ?? {}}
          onDone={(answers) => applyCorrections(scan.job, answers)} />)
      }
    </Surface>
  );
};

const styles = StyleSheet.create({
  // flex rather than a percentage height: the app bar is a sibling above this, so a full
  // window height would push the panel below the bottom of the screen.
  screen: {flex: 1},
  cropper: {flex: 1},
  empty: {flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24},
  panel: {padding: 16, gap: 8},
  hint: {textAlign: 'center', opacity: 0.75},
  strip: {flexGrow: 0},
  turns: {flexDirection: 'row', justifyContent: 'center'},
  thumbnailWrapper: {alignItems: 'center', marginRight: 12},
  thumbnail: {width: 56, height: 72, borderRadius: 4},
  thumbnailActions: {flexDirection: 'row'},
  actions: {flexDirection: 'row', justifyContent: 'space-evenly', gap: 8, flexWrap: 'wrap'},
  status: {marginVertical: 4},
  waiting: {flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24},
  waitingTitle: {marginTop: 8},
});
