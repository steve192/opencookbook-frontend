import React, {ReactNode, useEffect, useState} from 'react';
import {useTranslation} from 'react-i18next';
import {Image, StyleProp, StyleSheet, View, ViewStyle} from 'react-native';
import {IconButton, IconButtonProps, Text} from 'react-native-paper';
import {useUploadImageMutation} from '../api/endpoints/recipes';
import {RecipeImage} from '../api/types/recipes';
import {errorMessageKey} from '../helper/apiErrorMessage';
import {SnackbarUtil} from '../helper/GlobalSnackbar';
import {PromptUtil} from '../helper/Prompt';
import {PhotoSource, pickShrunkPhoto} from '../helper/pickPhoto';
import {TITLE_IMAGE_INDEX, moveImage} from '../helper/recipeImages';
import {useIsOnline} from '../offline/useIsOnline';
import {PhotoSourceMenu} from './PhotoSourceChoice';
import {RecipeImageComponent} from './RecipeImageComponent';
import {ViewPager} from './ViewPager';

interface Props {
    onImageAdded?: (uuid: string) => void,
    /** Called with the image the user chose to remove. Only reachable when allowEdit is set. */
    onImageRemoved?: (uuid: string) => void,
    /** Called with the images in their new order. Only reachable when allowEdit is set. */
    onImagesReordered?: (images: RecipeImage[]) => void,
    images: RecipeImage[],
    allowEdit?: boolean,
    /** {@link ImageButton}s on top of the pictures. */
    buttons?: ReactNode,
    style: StyleProp<ViewStyle>
}

// Lies on a photo, so its colors do not follow the app's theme.
const IMAGE_BUTTON_THEME = {colors: {onSurfaceVariant: 'white', onSurfaceDisabled: 'rgba(255,255,255,0.4)'}};

export const ImageButton = (props: IconButtonProps) =>
  <IconButton {...props} theme={IMAGE_BUTTON_THEME} style={styles.imageButton} />;

export const RecipeImageViewPager = (props: Props) => {
  const [shownImageIndex, setShownImageIndex] = useState<number>(0);

  const {t} = useTranslation('translation');
  const online = useIsOnline();
  const [uploadImage, {isLoading: uploading}] = useUploadImageMutation();

  // Clamp the active index when the image list changes (e.g. delete, swap, or
  // navigate to a different recipe).  Without this the indicator can read
  // "5 / 2" until the user touches the pager.
  useEffect(() => {
    if (shownImageIndex > 0 && shownImageIndex >= props.images.length) {
      setShownImageIndex(Math.max(0, props.images.length - 1));
    }
  }, [props.images.length, shownImageIndex]);

  const hasImages = props.images.length > 0;
  const showBackward = hasImages && shownImageIndex > 0;
  const showForward = hasImages && shownImageIndex < props.images.length - 1;

  const addImage = async (source: PhotoSource) => {
    const uri = await pickShrunkPhoto(t, source);
    if (!uri) {
      return;
    }

    try {
      const uuid = await uploadImage(uri).unwrap();
      props.onImageAdded?.(uuid);
    } catch (error) {
      console.error('Error uploading image', error);
      SnackbarUtil.show(
          {message: t(errorMessageKey(error, 'screens.editRecipe.imageUploadFailed'))});
    }
  };

  // Only unlinks the image here. The recipe still has to be saved for it to be gone, so
  // abandoning the form leaves the image on the recipe it still belongs to.
  const removeShownImage = () => {
    const shownImage = props.images[shownImageIndex];
    if (!shownImage) {
      return;
    }

    PromptUtil.show({
      title: t('screens.editRecipe.deleteImageTitle'),
      message: t('screens.editRecipe.deleteImageMessage'),
      destructive: true,
      confirm: t('common.delete'),
      onConfirm: () => props.onImageRemoved?.(shownImage.uuid),
      cancel: t('common.cancel'),
    });
  };

  // Keeps the pager on the image that was moved, so repeated presses walk it along
  const moveShownImage = (offset: number) => {
    const reordered = moveImage(props.images, shownImageIndex, offset);
    if (reordered === props.images) {
      return;
    }

    props.onImagesReordered?.(reordered);
    setShownImageIndex(shownImageIndex + offset);
  };

  return (
    <View
      testID='recipe-image-viewpager'
      style={[styles.recipeImageContainer, props.style]}>
      <ViewPager
        selectedIndex={shownImageIndex}
        onIndexChange={setShownImageIndex}
        style={styles.recipeImage}>
        {hasImages ?
          props.images.map((image) =>
            <RecipeImageComponent
              zoomable={true}
              useThumbnail={false}
              key={image.uuid}
              uuid={image.uuid} />,
          ) :
          <Image
            source={require('../../assets/placeholder.png')}
            style={styles.recipeImage} />
        }
      </ViewPager>

      {showBackward &&
        <View style={[styles.pageButton, styles.backwardButton]}>
          <ImageButton
            testID='recipe-image-viewpager-back'
            accessibilityLabel={t('screens.recipe.previousImage')}
            onPress={() => setShownImageIndex((i) => Math.max(0, i - 1))}
            icon="chevron-left"
          />
        </View>
      }

      {showForward &&
        <View style={[styles.pageButton, styles.forwardButton]}>
          <ImageButton
            testID='recipe-image-viewpager-forward'
            accessibilityLabel={t('screens.recipe.nextImage')}
            onPress={() => setShownImageIndex((i) => Math.min(props.images.length - 1, i + 1))}
            icon="chevron-right"
          />
        </View>
      }

      {props.buttons && <View style={styles.buttonRow}>{props.buttons}</View>}

      {props.allowEdit &&
        <View style={styles.buttonRow}>
          {hasImages && <>
            <ImageButton
              testID='recipe-image-viewpager-move-back'
              accessibilityLabel={t('screens.editRecipe.moveImageEarlier')}
              onPress={() => moveShownImage(-1)}
              disabled={!showBackward}
              icon="arrow-left-bold"
            />
            <ImageButton
              testID='recipe-image-viewpager-move-forward'
              accessibilityLabel={t('screens.editRecipe.moveImageLater')}
              onPress={() => moveShownImage(1)}
              disabled={!showForward}
              icon="arrow-right-bold"
            />
            <ImageButton
              testID='recipe-image-viewpager-remove'
              accessibilityLabel={t('screens.editRecipe.removeImage')}
              onPress={removeShownImage}
              icon="delete-outline"
            />
          </>}
          <PhotoSourceMenu
            onChoose={addImage}
            renderAnchor={(open) =>
              <ImageButton
                testID='recipe-image-viewpager-add'
                accessibilityLabel={t('screens.editRecipe.addImage')}
                onPress={open}
                // Uploads at once; the rest of the editor waits for Save.
                disabled={!online || uploading}
                loading={uploading}
                icon="camera-outline"
              />} />
        </View>
      }

      {props.allowEdit && hasImages && shownImageIndex === TITLE_IMAGE_INDEX &&
        <Text
          testID='recipe-image-viewpager-title-image'
          style={[styles.badge, styles.titleImageBadge]}>
          {t('screens.editRecipe.titleImage')}
        </Text>
      }

      {hasImages &&
        <Text
          testID='recipe-image-viewpager-indicator'
          style={[styles.badge, styles.indexIndicator]}>
          {shownImageIndex + 1} / {props.images.length}
        </Text>
      }
    </View>
  );
};

const styles = StyleSheet.create({
  // As tall as the picture to centre the button, but swipes beside it still reach the pager.
  pageButton: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    pointerEvents: 'box-none',
  },
  backwardButton: {left: 4},
  forwardButton: {right: 4},
  badge: {
    position: 'absolute',
    color: 'white',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: 16,
    paddingHorizontal: 7,
    paddingVertical: 3,
    fontSize: 13,
  },
  indexIndicator: {
    bottom: 10,
    left: 10,
  },
  titleImageBadge: {
    top: 10,
    left: 10,
  },
  recipeImageContainer: {
    alignSelf: 'center',
    width: '100%',
    overflow: 'hidden',
  },
  // One row so the buttons lay themselves out instead of each carrying its own offset
  buttonRow: {
    position: 'absolute',
    bottom: 16,
    right: 16,
    flexDirection: 'row',
  },
  imageButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    borderStyle: 'solid',
    borderColor: 'grey',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  recipeImage: {
    width: '100%',
    height: '100%',
    borderRadius: 0,
  },
});
