import React, {useCallback, useMemo, useState} from 'react';
import {newClientId} from '../../helper/clientId';
import {PageRect} from '../../helper/measureView';
import {Flight, FlyingTile} from './FlyingTile';
import {useTilePositions} from './tilePositions';

const nextFrame = () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));

const samePlace = (first: PageRect | undefined, second: PageRect | undefined) =>
  first !== undefined && first.x === second?.x && first.y === second?.y;

// How long a target may take to be laid out: longer on a phone, where layout comes back from the native side.
const MAX_FRAMES_TO_PLACE = 20;

/** Where a copy flies, and what it looks like. */
type FlightRoute = Pick<Flight, 'sourceKey' | 'targetKey' | 'tile' | 'shrunk'>;

/** Scrolls a target into view if need be; resolves to where it is then. */
export type Reveal = (target: PageRect) => Promise<PageRect>;

// Copies of tiles flying from one registered view to another, e.g. onto the list or into recently bought.
export const useTileFlights = () => {
  const [flights, setFlights] = useState<Flight[]>([]);
  const positions = useTilePositions();
  const moving = useMemo(() => new Set(flights.flatMap((flight) => [flight.sourceKey, flight.targetKey])),
      [flights]);

  const land = useCallback((id: string) =>
    setFlights((current) => current.filter((flight) => flight.id !== id)), []);

  const heading = (id: string, to: Flight['to']) =>
    setFlights((current) => current.map((flight) => flight.id === id ? {...flight, to} : flight));

  // Where the change put the target: the first place that holds for a frame. One that was there before has to move
  // first, unless it is a header, which a change may leave in place.
  const placed = async (key: string, before: PageRect | undefined, mayStay: boolean) => {
    let last: PageRect | undefined;
    for (let frame = 0; frame < MAX_FRAMES_TO_PLACE; frame++) {
      await nextFrame();
      const rect = await positions.measure(key);
      if (samePlace(rect, last) && (mayStay || !samePlace(rect, before))) {
        return rect;
      }
      last = rect;
    }
    return last;
  };

  // The flight is shown a frame before the change, so a source the change removes is hidden instead of animating out.
  const launch = async (route: FlightRoute, change: () => void, reveal: Reveal = (target) => Promise.resolve(target)) => {
    const from = await positions.measure(route.sourceKey);
    if (!from) {
      change();
      return;
    }
    const before = await positions.measure(route.targetKey);
    const flight: Flight = {...route, id: newClientId(), from};
    setFlights((current) => [...current, flight]);
    await nextFrame();
    change();
    const target = await placed(route.targetKey, before, route.shrunk === 'to');
    if (target) {
      heading(flight.id, await reveal(target));
    } else {
      land(flight.id);
    }
  };

  return {
    launch,
    register: positions.register,
    // Hidden and placed without animating while its copy flies from or to it.
    isMoving: (key: string) => moving.has(key),
    copies: flights.map((flight) => <FlyingTile key={flight.id} flight={flight} onLanded={land} />),
  };
};
