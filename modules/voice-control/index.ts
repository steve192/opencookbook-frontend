import {requireNativeModule} from 'expo';

interface VoiceControlModule {
  /** Both as file URIs; the directory is created when missing. */
  unzip: (archive: string, directory: string) => Promise<void>;
}

export const {unzip} = requireNativeModule<VoiceControlModule>('VoiceControl');
