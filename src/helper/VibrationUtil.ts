import {Platform, Vibration} from 'react-native';


// Android waits first, browsers vibrate first.
const TWICE = Platform.OS === 'web' ? [60, 80, 60] : [0, 60, 80, 60];

export class VibrationUtils {
  public static readonly tap = () => {
    Vibration.vibrate(10);
  };

  public static readonly thud = () => {
    Vibration.vibrate(30);
  };

  public static readonly warn = () => {
    Vibration.vibrate(TWICE);
  };
}
