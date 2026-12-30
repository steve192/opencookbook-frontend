import {useNavigation} from '@react-navigation/native';
import React from 'react';
import {useTranslation} from 'react-i18next';
import {holdLabelPhoto} from '../../helper/diary/labelPhoto';
import {useInstanceFeatures} from '../../helper/useInstanceFeatures';
import {OptionCard} from '../OptionCard';
import {PackagePhotoMenu} from './PackagePhotoMenu';

interface Props {
  /** Whether the first one is what most people should do. */
  recommended?: boolean;
  /** Opens the form, which reads the photo that is held for it. */
  onOpen: (way: {hasPhoto?: true}) => void;
  onPickFood: () => void;
}

// Saying what a package is that nobody entered yet.
export const EnterWays = ({onPickFood, ...props}: Props) => {
  const {t} = useTranslation('translation');
  return (
    <>
      <FromPackage {...props} />
      <OptionCard icon="food-apple-outline" title={t('diary.product.plainFood')} description={t('diary.product.plainFoodHint')}
        onPress={onPickFood} />
    </>
  );
};

const FromPackage = ({recommended, onOpen}: Omit<Props, 'onPickFood'>) => {
  const {t} = useTranslation('translation');
  const navigation = useNavigation();
  const {nutritionLabelScanEnabled} = useInstanceFeatures();
  if (!nutritionLabelScanEnabled) {
    return <OptionCard icon="text-box-outline" title={t('diary.product.fromPackage')} description={t('diary.product.fromPackageHint')}
      onPress={() => onOpen({})} />;
  }
  return (
    <>
      <PackagePhotoMenu onPicked={(photo) => {
        if (!navigation.isFocused()) {
          return;
        }
        holdLabelPhoto(photo);
        onOpen({hasPhoto: true});
      }} renderAnchor={(open) => (
        <OptionCard recommended={recommended} icon="camera" title={t('diary.labelPhoto.take')}
          description={t('diary.labelPhoto.takeHint')} onPress={open} />
      )} />
      <OptionCard icon="pencil" title={t('diary.labelPhoto.type')} description={t('diary.labelPhoto.typeHint')}
        onPress={() => onOpen({})} />
    </>
  );
};
