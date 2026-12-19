import React, { useEffect, useState } from "react";
import Svg, { Path, Circle } from "react-native-svg";

// Wing silhouette, membrane fold, tail and tucked feet, in drawing order.
const poses: [string, string, [string, string], string][] = [
  [
    "M65 22Q58 -10 24 -18L31 10Q44 2 51 14Q58 9 65 22Z",
    "M27 -15L51 13L43 -5Z",
    ["M2 13Q22 39 43 21", "Q21 43 2 13Z"],
    "M47 29Q43 43 57 40M73 27Q69 40 82 38",
  ],
  [
    "M65 22Q50 -9 12 -8L27 14Q37 6 48 17Q55 12 65 22Z",
    "M16 -6L48 16L36 0Z",
    ["M2 10Q21 36 43 21", "Q21 43 2 10Z"],
    "M47 29Q41 42 55 41M73 27Q68 41 81 39",
  ],
  [
    "M65 22Q42 1 8 9L25 24Q35 15 47 23Q55 16 65 22Z",
    "M12 10L47 22L34 9Z",
    ["M2 8Q20 32 43 21", "Q21 43 2 8Z"],
    "M47 29Q39 40 52 41M73 27Q65 40 78 40",
  ],
  [
    "M65 22Q34 14 10 30L30 37Q36 26 47 31Q54 22 65 22Z",
    "M14 30L47 30L31 23Z",
    ["M2 14Q18 29 43 21", "Q21 43 2 14Z"],
    "M47 29Q38 37 51 40M73 27Q63 38 76 39",
  ],
  [
    "M65 22Q34 22 23 49L39 46Q39 37 50 39Q53 29 65 22Z",
    "M26 46L50 38L39 32Z",
    ["M2 22Q21 30 43 21", "Q21 43 2 22Z"],
    "M47 29Q36 35 49 38M73 27Q62 36 75 37",
  ],
  [
    "M65 22Q46 25 38 47L50 42Q49 35 57 34Q58 27 65 22Z",
    "M41 44L57 33L49 33Z",
    ["M2 27Q23 32 43 21", "Q21 43 2 27Z"],
    "M47 29Q36 36 50 37M73 27Q64 36 77 36",
  ],
  [
    "M65 22Q48 11 24 24L37 33Q43 24 52 29Q56 22 65 22Z",
    "M27 24L52 28L43 21Z",
    ["M2 26Q24 38 43 21", "Q21 43 2 26Z"],
    "M47 29Q40 39 53 38M73 27Q67 37 80 36",
  ],
  [
    "M65 22Q57 -1 24 -4L32 16Q42 10 51 20Q58 14 65 22Z",
    "M27 -2L51 19L43 6Z",
    ["M2 20Q24 41 43 21", "Q21 43 2 20Z"],
    "M47 29Q42 42 56 39M73 27Q69 39 82 37",
  ],
];
export function Dragon({ active }: { active: boolean }) {
  const [frame, setFrame] = useState(0);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setFrame((i) => (i + 1) % poses.length), 95);
    return () => clearInterval(id);
  }, [active]);
  const [wing, fold, tail, feet] = poses[frame];
  return (
    <Svg width={115} height={74} viewBox="0 -21 115 74">
      <Path
        d={
          tail[0] +
          "Q60 10 77 17L82 7L78 1L90 8L98 4L96 12Q99 15 109 17Q112 25 99 26L88 25Q74 41 48 33" +
          tail[1]
        }
        fill="#43c49b"
        stroke="#143e4b"
        strokeWidth={2}
      />
      <Path
        d="M34 32Q52 28 68 29Q77 28 86 20L98 24Q87 23 80 31Q65 39 47 33Z"
        fill="#f9df97"
      />
      <Path
        d={feet}
        fill="none"
        stroke="#25846c"
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Path d="M62 17L57 7L71 15L71 6L81 14" fill="#ff9b58" />
      <Circle cx={92} cy={15} r={3.5} fill="#fff5ce" />
      <Circle cx={93} cy={15} r={2} fill="#142637" />
      <Circle cx={105} cy={19} r={1.3} fill="#142637" />
      <Path d={wing} stroke="#13625a" strokeWidth={2} fill="#69dfbc" />
      <Path d={fold} fill="#238a85" />
    </Svg>
  );
}
