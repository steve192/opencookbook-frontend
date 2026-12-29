/**
 * Hands something to the next screen, out of band: what is passed as a navigation param lands in the address bar.
 *
 * @return {{hold: Function, take: Function}} the ways to leave something and to take it. Taking leaves nothing behind,
 *   so a reload does not bring it back.
 */
export const handover = <T>() => {
  let waiting: T | undefined;
  return {
    hold: (value: T): void => {
      waiting = value;
    },
    take: (): T | undefined => {
      const value = waiting;
      waiting = undefined;
      return value;
    },
  };
};
