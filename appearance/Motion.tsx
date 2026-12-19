import React, { useEffect, useState } from "react";
import { AppState, View, StyleSheet } from "react-native";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
  Easing,
  cancelAnimation,
  interpolateColor,
} from "react-native-reanimated";
import type { Mode } from "./catalog";
export type Visual = {
  mode: Mode;
  accent: string;
  text: string;
  reduce: boolean;
  speed: number;
};
import { Whirlpool, Grain } from "./Finishes";
const rainbow = [
  "#ff7299",
  "#ffc26b",
  "#cefa76",
  "#69efcb",
  "#65caff",
  "#ba9aff",
  "#ff7299",
];
export function useVisual(v: Visual) {
  const [active, setActive] = useState(AppState.currentState !== "background");
  const phase = useSharedValue(0);
  const { mode, accent, text, reduce, speed } = v;
  const moving =
    active &&
    !reduce &&
    mode !== "static" &&
    mode !== "block" &&
    mode !== "steel";
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) =>
      setActive(s === "active"),
    );
    return () => sub.remove();
  }, []);
  useEffect(() => {
    phase.value = 0;
    if (moving)
      phase.value = withRepeat(
        withTiming(1, {
          duration:
            (mode === "arcade"
              ? 42000
              : mode === "felt"
                ? 28000
                : mode === "pulse"
                  ? 3000
                  : 8000) / speed,
          easing: Easing.linear,
        }),
        -1,
        false,
      );
    return () => cancelAnimation(phase);
  }, [moving, mode, speed, phase]);
  const tint = (offset: number) => {
    "worklet";
    const x = (phase.value + offset) % 1;
    if (!moving) return accent;
    if (mode === "pulse")
      return interpolateColor(x, [0, 0.5, 1], [accent, "#ffffff", accent]);
    return interpolateColor(
      x,
      [0, 1 / 6, 2 / 6, 0.5, 4 / 6, 5 / 6, 1],
      rainbow,
    );
  };
  const colorful = ["pulse", "rgb", "wave"].includes(mode);
  const number = useAnimatedStyle(() => ({ color: colorful ? tint(0) : text }));
  const bar = useAnimatedStyle(() => ({
    backgroundColor: colorful ? tint(0) : accent,
  }));
  const frame = useAnimatedStyle(() => ({
    borderTopColor: tint(0),
    borderRightColor: tint(mode === "wave" ? 0.25 : 0),
    borderBottomColor: tint(mode === "wave" ? 0.5 : 0),
    borderLeftColor: tint(mode === "wave" ? 0.75 : 0),
  }));
  const spin = useAnimatedStyle(() => ({
    transform: [{ rotate: phase.value * 360 + "deg" }],
  }));
  return { number, bar, frame, spin };
}
export function Backdrop({
  visual,
  fx,
}: {
  visual: Visual;
  fx: ReturnType<typeof useVisual>;
}) {
  const mode = visual.mode;
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}
    >
      {mode === "arcade" ? (
        <Animated.View
          style={[
            {
              position: "absolute",
              width: 950,
              height: 950,
              left: "50%",
              top: "50%",
              marginLeft: -475,
              marginTop: -475,
              opacity: 0.18,
            },
            fx.spin,
          ]}
        >
          <Whirlpool />
        </Animated.View>
      ) : mode === "steel" ? (
        <Grain panel />
      ) : mode === "felt" ? (
        <>
          <Animated.View
            style={[
              {
                position: "absolute",
                top: "16%",
                left: "-15%",
                width: "130%",
                aspectRatio: 1,
              },
              fx.spin,
            ]}
          >
            {[0, 1, 2, 3, 4].map((i) => (
              <View
                key={i}
                style={{
                  position: "absolute",
                  width: "88%",
                  height: "43%",
                  borderRadius: 300,
                  top: "20%",
                  left: "5%",
                  borderColor: "#42bb8420",
                  borderWidth: 22,
                  transform: [{ rotate: i * 72 + "deg" }],
                }}
              />
            ))}
          </Animated.View>
          {Array.from({ length: 100 }, (_, i) => (
            <View
              key={i}
              style={{
                position: "absolute",
                top: (i + "%") as `${number}%`,
                height: 1,
                width: "100%",
                backgroundColor: "#001e1940",
              }}
            />
          ))}
        </>
      ) : mode === "block" ? (
        <View
          style={{
            height: 10,
            backgroundColor: "#75ab47",
            borderBottomColor: "#9c7146",
            borderBottomWidth: 4,
          }}
        />
      ) : ["pulse", "wave", "rgb"].includes(mode) ? (
        <Animated.View
          style={[StyleSheet.absoluteFill, { borderWidth: 3 }, fx.frame]}
        />
      ) : null}
    </View>
  );
}
export function Card({
  children,
  tilt,
  reduce,
}: {
  children: React.ReactNode;
  tilt: number;
  reduce: boolean;
}) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({
    transform: [{ rotate: tilt + "deg" }, { scale: scale.value }],
  }));
  return (
    <Animated.View
      style={[{ flex: 1 }, style]}
      onTouchStart={() => {
        if (!reduce)
          scale.value = withSequence(
            withTiming(0.93, { duration: 65 }),
            withTiming(1.025, { duration: 85 }),
            withTiming(1, { duration: 85 }),
          );
      }}
    >
      {children}
    </Animated.View>
  );
}
