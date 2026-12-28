import {Vibration} from 'react-native';


export class VibrationUtils {
  public static readonly tap = () => {
    Vibration.vibrate(10);
  };

  public static readonly warn = () => {
    Vibration.vibrate([0, 60, 80, 60]);
  };
}
