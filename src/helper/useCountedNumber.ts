import {useEffect, useRef, useState} from 'react';
import {useReducedMotion} from 'react-native-reanimated';

const COUNTING_MILLIS = 700;

/**
 * Counts to a number instead of jumping there.
 *
 * @param {number} target the whole number to show in the end
 * @return {number} the one to show now
 */
export const useCountedNumber = (target: number): number => {
  const still = useReducedMotion();
  const [shown, setShown] = useState(target);
  const latest = useRef(target);

  useEffect(() => {
    const from = latest.current;
    if (still || from === target) {
      return;
    }
    let frame = requestAnimationFrame((start) => {
      const count = (now: number) => {
        const done = Math.min(1, (now - start) / COUNTING_MILLIS);
        latest.current = Math.round(from + (target - from) * (1 - (1 - done) ** 3));
        setShown(latest.current);
        if (done < 1) {
          frame = requestAnimationFrame(count);
        }
      };
      count(start);
    });
    return () => cancelAnimationFrame(frame);
  }, [still, target]);

  return still ? target : shown;
};
