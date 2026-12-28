// Both come with expo-camera. Named in package.json, they could end up as a second copy the camera does not use.
import {prepareZXingModule} from 'barcode-detector';
import {Asset} from 'expo-asset';
import readerFile from 'zxing-wasm/reader/zxing_reader.wasm';

// For browsers that can't read barcodes themselves. Without it, the camera fetches the reader from somebody else's server.
export const readBarcodesOurselves = () =>
  prepareZXingModule({overrides: {locateFile: () => Asset.fromModule(readerFile).uri}});
