import {VoiceCommand} from './voiceCommands';

export type VoiceStatus =
  {state: 'off' | 'starting' | 'listening' | 'awaitingCommand' | 'reading'} |
  {state: 'downloading', percent: number};

export interface VoiceControl {
  status: VoiceStatus;
  turnOn: () => void;
  turnOff: () => void;
  read: (text: string) => void;
  stopReading: () => void;
}

type UseVoiceControl = (onCommand: (command: VoiceCommand) => void) => VoiceControl | undefined;

/**
 * Voice control works on Android only, with a server that has the voice models; see useVoiceControl.android.ts.
 *
 * @return {undefined} nothing to control
 */
export const useVoiceControl: UseVoiceControl = () => undefined;
