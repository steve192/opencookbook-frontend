import React from 'react';
import Svg, {Circle, G, Path, Rect} from 'react-native-svg';
import {PortionKind} from '../../api/types/diary';
import {OwnColors, useAppTheme} from '../../styles/CentralStyles';

interface Colors {
  dark: string;
  light: string;
}

const Dots = ({at, color}: {at: number[][], color: string}) =>
  at.map(([x, y, radius]) => <Circle key={`${x} ${y}`} cx={x} cy={y} r={radius} fill={color} />);

const Cookie = ({dark}: Colors) => (
  <>
    <Path d="M24 6A18 18 0 1 0 42 24A7 7 0 0 1 33.5 15A7 7 0 0 1 24 6Z" fill={OwnColors.drawnFood} />
    <Dots color={dark} at={[[16, 18, 2.8], [24.5, 21, 2.2], [14.5, 28, 2.3], [23, 33, 3], [32, 28, 2.6]]} />
  </>
);

const Bread = ({dark}: Colors) => (
  <>
    <Path d="M10 24A8.5 8.5 0 0 1 14 7H34A8.5 8.5 0 0 1 38 24V37A4 4 0 0 1 34 41H14A4 4 0 0 1 10 37Z" fill={dark} />
    <Path d="M14 21.5A5 5 0 0 1 14.5 11H33.5A5 5 0 0 1 34 21.5V35.5A1.5 1.5 0 0 1 32.5 37H15.5A1.5 1.5 0 0 1 14 35.5Z" fill={OwnColors.drawnFood} />
    <Dots color={dark} at={[[20, 18, 1.3], [28, 20, 1.3], [22, 27, 1.3], [29, 30, 1.3]]} />
  </>
);

const Bar = ({dark, light}: Colors) => (
  <G transform="rotate(-35 24 24)">
    <Rect x={3} y={16} width={26} height={16} rx={3} fill={OwnColors.drawnFood} />
    <Path d="M12 16V32M21 16V32" stroke={dark} strokeWidth={2.4} />
    <Path d="M25 14L28.5 18L25 21L28.5 24L25 27L28.5 30L25 34H42A3 3 0 0 0 45 31V17A3 3 0 0 0 42 14Z" fill={dark} />
    <Rect x={33} y={20} width={7} height={8} rx={2} fill={light} />
  </G>
);

const Bowl = ({dark}: Colors) => (
  <>
    <Path d="M31 21L39 7" stroke={dark} strokeWidth={4} strokeLinecap="round" />
    <Path d="M9 23C11 14 18 15 21 16C25 11 34 14 37 23Z" fill={OwnColors.drawnFood} />
    <Path d="M5 22H43A2 2 0 0 1 45 24C44 33 38 38 33 39V40A2 2 0 0 1 31 42H17A2 2 0 0 1 15 40V39C10 38 4 33 3 24A2 2 0 0 1 5 22Z" fill={dark} />
  </>
);

const Can = ({dark, light}: Colors) => (
  <>
    <Rect x={10} y={8} width={28} height={34} rx={6} fill={dark} />
    <Rect x={8} y={6} width={32} height={6} rx={3} fill={dark} />
    <Rect x={10} y={17} width={28} height={16} fill={OwnColors.drawnFood} />
    <Circle cx={24} cy={25} r={5} fill={light} />
  </>
);

const Scale = ({dark, light}: Colors) => (
  <>
    <Path d="M15 17A9 9 0 0 1 33 17Z" fill={OwnColors.drawnFood} />
    <Rect x={6} y={16} width={36} height={5} rx={2.5} fill={dark} />
    <Rect x={21} y={20} width={6} height={5} fill={dark} />
    <Rect x={9} y={24} width={30} height={18} rx={6} fill={dark} />
    <Rect x={15} y={29} width={18} height={8} rx={3} fill={light} />
    <Path d="M20 33H28" stroke={dark} strokeWidth={2.4} strokeLinecap="round" />
  </>
);

const PICTURES = {PIECE: Cookie, SLICE: Bread, BAR: Bar, PORTION: Bowl, PACKAGE: Can, WEIGHED: Scale} as const satisfies
  Record<PortionKind, React.ComponentType<Colors>>;

// What people have such a product as, drawn like the pot on the scale.
export const PortionPicture = ({kind, size}: {kind: PortionKind, size: number}) => {
  const {colors} = useAppTheme();
  const Picture = PICTURES[kind];
  return (
    <Svg aria-hidden width={size} height={size} viewBox="0 0 48 48">
      <Picture dark={colors.onSurfaceVariant} light={colors.surfaceVariant} />
    </Svg>
  );
};
