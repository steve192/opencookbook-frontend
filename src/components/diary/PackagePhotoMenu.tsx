import React, {ReactElement} from 'react';
import {useTranslation} from 'react-i18next';
import {pickShrunkPhoto} from '../../helper/pickPhoto';
import {PHOTO_SIZES} from '../../helper/shrinkPhoto';
import {PhotoSourceMenu} from '../PhotoSourceChoice';

interface Props {
  renderAnchor: (open: () => void) => ReactElement;
  onPicked: (photoUri: string) => void;
}

// Lets somebody take or choose a photo of a package, large enough to read its small print.
export const PackagePhotoMenu = ({renderAnchor, onPicked}: Props) => {
  const {t} = useTranslation('translation');
  return (
    <PhotoSourceMenu renderAnchor={renderAnchor} onChoose={async (source) => {
      const uri = await pickShrunkPhoto(t, source, PHOTO_SIZES.smallPrint);
      if (uri) {
        onPicked(uri);
      }
    }} />
  );
};
