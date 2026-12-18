import React, { useEffect, useState, useRef } from "react";
import Svg, { Path, Rect } from "react-native-svg";
import { View } from "react-native";

// Hand-drawn poses. Each cel has a body origin, two boots, two mitts and a scarf.
const poses = [
  [
    4,
    1,
    "M17 28L11 36L3 32",
    "M20 28L31 31L35 40",
    "M24 20L33 23L39 17",
    "M16 20L7 21L3 28",
    "M16 16L7 13L0 15L6 18L2 21L15 20Z",
  ],
  [
    3,
    4,
    "M17 28L14 34L5 32",
    "M21 28L27 33L23 39",
    "M24 20L31 25L37 21",
    "M16 20L10 24L9 30",
    "M16 16L6 14L0 9L1 16L7 19L15 20Z",
  ],
  [
    3,
    1,
    "M17 28L26 33L16 36",
    "M20 28L18 34L12 42",
    "M24 20L30 24L35 20",
    "M16 20L20 28L26 25",
    "M16 16L7 11L0 12L4 15L1 18L15 20Z",
  ],
  [
    3,
    0,
    "M17 28L29 29L35 38",
    "M20 28L12 36L4 29",
    "M24 20L14 21L10 27",
    "M16 20L27 24L33 16",
    "M16 16L7 15L0 19L7 19L4 23L15 20Z",
  ],
  [
    3,
    4,
    "M17 28L26 33L22 39",
    "M20 28L15 35L5 32",
    "M24 20L18 25L17 31",
    "M16 20L24 26L31 22",
    "M16 16L6 14L0 10L3 17L13 21Z",
  ],
  [
    3,
    1,
    "M17 28L16 34L11 42",
    "M20 28L29 32L20 36",
    "M24 20L28 28L35 24",
    "M16 20L12 26L18 31",
    "M16 16L8 16L0 12L3 19L14 20Z",
  ],
  [
    6,
    8,
    "M17 28L11 31L8 35",
    "M20 28L30 28L24 35",
    "M24 20L13 22L4 18",
    "M16 20L8 25L1 23",
    "M16 16L5 12L0 4L1 13L11 19Z",
  ],
  [
    2,
    -7,
    "M17 28L10 37L6 44",
    "M20 28L32 24L35 32",
    "M24 20L33 17L35 7",
    "M16 20L9 26L1 25",
    "M16 16L6 21L1 29L9 25L15 20Z",
  ],
  [
    1,
    -22,
    "M17 28L10 36L2 32",
    "M20 28L32 23L38 30",
    "M24 20L35 14L37 4",
    "M16 20L7 23L0 18",
    "M16 16L6 18L0 25L12 22Z",
  ],
  [
    2,
    -33,
    "M17 28L13 34L3 30",
    "M20 28L31 24L34 33",
    "M24 20L34 15L40 9",
    "M16 20L8 20L2 14",
    "M16 16L4 15L0 19L6 18L3 22L15 20Z",
  ],
  [
    3,
    -29,
    "M17 28L12 36L4 35",
    "M20 28L31 28L39 36",
    "M24 20L33 17L40 19",
    "M16 20L8 16L3 10",
    "M16 16L7 12L0 7L3 16L14 20Z",
  ],
  [
    5,
    -14,
    "M17 28L11 36L6 39",
    "M20 28L30 33L35 42",
    "M24 20L32 22L39 18",
    "M16 20L7 18L1 12",
    "M16 16L7 10L3 3L2 12L14 20Z",
  ],
] as const;
const jump = [6, 7, 8, 9, 9, 10, 11, 6];
export function Runner({ active, taps }: { active: boolean; taps: number }) {
  const [tick, step] = useState(0),
    last = useRef(taps),
    start = useRef(-20);
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => step((n) => n + 1), 85);
    return () => clearInterval(id);
  }, [active]);
  const t = tick % 28,
    spark = useRef(-9);
  useEffect(() => {
    if (taps !== last.current) {
      last.current = taps;
      spark.current = tick;
      if ((t < 8 || t >= 22) && tick - start.current >= 7) start.current = tick;
    }
  }, [taps, tick, t]);
  const frame = jump[t - 13] ?? jump[tick - start.current] ?? t % 6;
  const [x, y, far, leg, arm, near, tail] = poses[frame];
  const limb = (d: string, color: string, shoe: string) => (
    <>
      <Path
        d={d}
        stroke="#101d38"
        strokeWidth={8}
        fill="none"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Path
        d={d}
        stroke={color}
        strokeWidth={5}
        fill="none"
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <Path
        d={"M" + d.split("L").pop() + "l3 0"}
        stroke={shoe}
        strokeWidth={6}
        strokeLinecap="round"
      />
    </>
  );
  return (
    <View style={{ position: "absolute", left: 0, top: 0 }}>
      <Svg width={250} height={94}>
        <Rect
          x={248 - t * 10}
          y={64}
          width={20}
          height={19}
          rx={3}
          fill="#a14b30"
        />
        <Path
          d={"M" + (250 - t * 10) + " 76l6 -9h5l-6 9zm10 0l5 -8v8z"}
          fill="#ffcd77"
        />
        {tick - spark.current < 4 && (
          <Path
            fill="#ffcf62"
            d="M46 21l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM35 37l2 4 4 2-4 1-2 5-1-5-5-1 5-2Z"
          />
        )}
        <Rect
          x={66}
          y={82}
          width={29}
          height={4}
          rx={2}
          fill="#5e7794"
          opacity={0.45}
        />
      </Svg>
      <View style={{ position: "absolute", left: 56 + x, top: 37 + y }}>
        <Svg width={50} height={52}>
          {limb(far, "#385486", "#dc7849")}
          {limb(arm, "#3572aa", "#ffbf66")}
          <Path
            d="M14 16H28L27 29L21 32H10Z"
            fill="#398fde"
            stroke="#122240"
            strokeWidth={2}
          />
          <Path d="M22 19L27 19L25 27H21Z" fill="#9ee5ff" />
          {limb(leg, "#497edd", "#ffb355")}
          <Path d={tail} fill="#ff744e" />
          <Rect
            x={13}
            y={1}
            width={22}
            height={18}
            rx={7}
            fill="#fff1c6"
            stroke="#142337"
            strokeWidth={2}
          />
          <Rect x={20} y={6} width={17} height={10} rx={4} fill="#162944" />
          <Path d="M27 8v4m6 -4v4" stroke="#80ffeb" strokeWidth={2} />
          <Path d="M14 18L27 19" stroke="#ff7849" strokeWidth={4} />
          {limb(near, "#60bbff", "#ffe2a8")}
        </Svg>
      </View>
    </View>
  );
}
