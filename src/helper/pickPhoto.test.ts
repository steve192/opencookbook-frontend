import * as ImagePicker from 'expo-image-picker';
import {TFunction} from 'i18next';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {SnackbarUtil} from './GlobalSnackbar';
import {pickPhoto, pickShrunkPhoto} from './pickPhoto';
import {shrinkPhoto} from './shrinkPhoto';

vi.mock('expo-image-picker', () => ({
  requestCameraPermissionsAsync: vi.fn(),
  launchCameraAsync: vi.fn(),
  launchImageLibraryAsync: vi.fn(),
}));
vi.mock('./GlobalSnackbar', () => ({SnackbarUtil: {show: vi.fn()}}));
vi.mock('./shrinkPhoto', () => ({shrinkPhoto: vi.fn(), PHOTO_SIZES: {picture: 1600}}));

const t = ((key: string) => key) as unknown as TFunction;
const picked = {canceled: false, assets: [{uri: 'photo.jpg', width: 1, height: 1}]} as ImagePicker.ImagePickerResult;
const canceled = {canceled: true, assets: null} as ImagePicker.ImagePickerResult;

const allowCamera = (granted: boolean) => vi.mocked(ImagePicker.requestCameraPermissionsAsync)
    .mockResolvedValue({granted} as ImagePicker.CameraPermissionResponse);

describe('picking a photo', () => {
  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('chooses from the gallery without asking for permission', async () => {
    vi.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue(picked);
    expect(await pickPhoto(t, 'library')).toBe('photo.jpg');
    expect(ImagePicker.requestCameraPermissionsAsync).not.toHaveBeenCalled();
  });

  it('takes one once the camera is allowed', async () => {
    allowCamera(true);
    vi.mocked(ImagePicker.launchCameraAsync).mockResolvedValue(picked);
    expect(await pickPhoto(t, 'camera')).toBe('photo.jpg');
  });

  it('says so when the camera is refused', async () => {
    allowCamera(false);
    expect(await pickPhoto(t, 'camera')).toBeUndefined();
    expect(ImagePicker.launchCameraAsync).not.toHaveBeenCalled();
    expect(SnackbarUtil.show).toHaveBeenCalledExactlyOnceWith({message: 'photo.cameraRefused'});
  });

  it('says so when the picker fails', async () => {
    vi.mocked(ImagePicker.launchImageLibraryAsync).mockRejectedValue(new Error('no such app'));
    expect(await pickPhoto(t, 'library')).toBeUndefined();
    expect(SnackbarUtil.show).toHaveBeenCalledExactlyOnceWith({message: 'photo.failed'});
  });

  it('stays quiet when nobody picks one', async () => {
    vi.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue(canceled);
    expect(await pickShrunkPhoto(t, 'library')).toBeUndefined();
    expect(shrinkPhoto).not.toHaveBeenCalled();
    expect(SnackbarUtil.show).not.toHaveBeenCalled();
  });

  it('hands over the smaller copy', async () => {
    vi.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue(picked);
    vi.mocked(shrinkPhoto).mockResolvedValue('small.jpg');
    expect(await pickShrunkPhoto(t, 'library')).toBe('small.jpg');
    expect(shrinkPhoto).toHaveBeenLastCalledWith('photo.jpg', 1600);
    await pickShrunkPhoto(t, 'library', 2600);
    expect(shrinkPhoto).toHaveBeenLastCalledWith('photo.jpg', 2600);
  });

  it('says so when the photo cannot be shrunk', async () => {
    vi.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValue(picked);
    vi.mocked(shrinkPhoto).mockRejectedValue(new Error('not an image'));
    expect(await pickShrunkPhoto(t, 'library')).toBeUndefined();
    expect(SnackbarUtil.show).toHaveBeenCalledExactlyOnceWith({message: 'photo.failed'});
  });
});
