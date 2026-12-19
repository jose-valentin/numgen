import React, { useEffect, useState } from "react";
import { AppState, View, Pressable, Text, ScrollView } from "react-native";
import Svg, { Path, Circle, Rect } from "react-native-svg";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withRepeat,
  Easing,
  cancelAnimation,
} from "react-native-reanimated";
import { scenes, themes, requirement } from "./catalog";
import { useGame } from "../store";

import { Runner } from "./Runner";
import { Vignette } from "./Vignettes";
function Fighter({ blue = false }: { blue?: boolean }) {
  const glove = blue ? "#50b3ff" : "#ff6755";
  return (
    <Svg width={44} height={58} viewBox="0 0 22 29">
      <Path
        fill="#171724"
        d="M5 0H14V2H16V10H13V12H16V20H13V24H17V29H10V24H7V28H0V25H2V21H4V13H7V10H4V3H5Z"
      />
      <Path
        fill={blue ? "#c78862" : "#f3bc88"}
        d="M7 4H15V9H12V11H9V9H7ZM6 12H13V18H5Z"
      />
      <Path fill="#302537" d="M12 5H14V7H12ZM7 7H9V9H7Z" />
      <Path fill="#fff5d8" d="M5 16H14V18H5ZM1 25H6V27H1ZM11 26H16V28H11Z" />
      <Path fill={glove} d="M4 18H14V22H10V20H8V22H4ZM8 9H13V14H8V13H7V10H8Z" />
    </Svg>
  );
}
function Dragon() {
  return (
    <Svg width={115} height={52} viewBox="0 0 115 52">
      <Path
        d="M2 16Q24 38 43 21Q60 10 77 17L82 7L78 1L90 8L98 4L96 12Q99 15 109 17Q112 25 99 26L88 25Q74 41 48 33Q21 43 2 16Z"
        fill="#43c49b"
        stroke="#143e4b"
        strokeWidth={2}
      />
      <Path
        d="M34 32Q52 28 68 29Q77 28 86 20L98 24Q87 23 80 31Q65 39 47 33Z"
        fill="#f9df97"
      />
      <Path
        d="M47 29Q43 43 57 40M73 27Q69 40 82 38"
        fill="none"
        stroke="#25846c"
        strokeWidth={5}
        strokeLinecap="round"
      />
      <Path d="M62 17L57 7L71 15L71 6L81 14" fill="#ff9b58" />
      <Circle cx={92} cy={15} r={3.5} fill="#fff5ce" />
      <Circle cx={93} cy={15} r={2} fill="#142637" />
      <Circle cx={105} cy={19} r={1.3} fill="#142637" />
    </Svg>
  );
}
export function Scene({
  name,
  taps,
  accent,
}: {
  name: string;
  taps: number;
  accent: string;
}) {
  const special = ["Fishing", "Campfire", "Blue orbit"].includes(name);
  const [active, activate] = useState(true);
  const phase = useSharedValue(0),
    boost = useSharedValue(0);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (s) =>
      activate(s === "active"),
    );
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (active && !special && name !== "Runner") {
      phase.value = 0;
      phase.value = withRepeat(
        withTiming(1, { duration: 2400, easing: Easing.linear }),
        -1,
        false,
      );
    }
    return () => {
      cancelAnimation(phase);
      cancelAnimation(boost);
    };
  }, [active, phase, boost, name]);
  useEffect(() => {
    if (taps && active && !special && name !== "Runner") {
      boost.value = 1;
      boost.value = withTiming(0, {
        duration: 410,
        easing: Easing.out(Easing.quad),
      });
    }
  }, [taps, active, boost]);
  const hero = useAnimatedStyle(() => {
    const rad = phase.value * 2 * Math.PI;
    return {
      transform: [
        { translateX: 48 * Math.sin(rad) + boost.value * 18 },
        { translateY: 8 * Math.sin(2 * rad) - 6 * boost.value },
        { rotate: 6 * Math.cos(2 * rad) + "deg" },
      ],
    };
  });
  const wing = useAnimatedStyle(() => ({
    transform: [
      {
        scaleY:
          0.5 + 0.42 * Math.sin(phase.value * 8 * Math.PI) + 0.27 * boost.value,
      },
      { rotate: boost.value * 14 + "deg" },
    ],
  }));
  const left = useAnimatedStyle(() => ({
    transform: [
      { translateX: 4 * Math.sin(phase.value * 4 * Math.PI) + boost.value * 8 },
      { translateY: -3 * Math.abs(Math.sin(phase.value * 8 * Math.PI)) },
    ],
  }));
  const right = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: boost.value * 16 - 3 * Math.cos(phase.value * 4 * Math.PI),
      },
      { translateY: -4 * Math.abs(Math.cos(phase.value * 8 * Math.PI)) },
      { scaleX: -1 },
    ],
  }));
  const fist = useAnimatedStyle(() => ({
    transform: [
      {
        translateX:
          Math.max(
            boost.value,
            Math.max(0, Math.sin(phase.value * 4 * Math.PI)) ** 8,
          ) * 31,
      },
    ],
  }));
  const counter = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: Math.max(0, -Math.sin(phase.value * 4 * Math.PI)) ** 8 * 36,
      },
    ],
  }));
  const flare = useAnimatedStyle(() => ({
    opacity: boost.value,
    transform: [{ scale: 0.5 + boost.value }],
  }));
  return (
    <View
      pointerEvents="none"
      style={{
        alignSelf: "center",
        width: 250,
        height: 94,
        overflow: "hidden",
      }}
    >
      {!special && name !== "Dragon" && (
        <View
          style={{
            position: "absolute",
            top: 83,
            width: 250,
            height: 2,
            backgroundColor: accent,
            opacity: 0.45,
          }}
        />
      )}
      {special ? (
        <Vignette active={active} taps={taps} name={name} />
      ) : name === "Runner" ? (
        <Runner active={active} taps={taps} />
      ) : name === "Dragon" ? (
        <Animated.View
          style={[{ position: "absolute", left: 60, top: 28 }, hero]}
        >
          <Dragon />
          <Animated.View
            style={[{ position: "absolute", left: 22, top: -23 }, wing]}
          >
            <Svg width={55} height={49}>
              <Path
                d="M43 44Q38 12 1 2L10 31Q21 22 28 36Q36 31 43 44Z"
                stroke="#13625a"
                strokeWidth={2}
                fill="#69dfbc"
              />
              <Path d="M5 5L28 34L20 14" fill="#238a85" />
            </Svg>
          </Animated.View>
          <Animated.View
            style={[{ position: "absolute", left: 108, top: 11 }, flare]}
          >
            <Svg width={26} height={20}>
              <Path fill="#ff9343" d="M0 9L19 2L15 7L26 10L15 12L21 18Z" />
            </Svg>
          </Animated.View>
        </Animated.View>
      ) : (
        <>
          {[45, 64].map((top) => (
            <View
              key={top}
              style={{
                position: "absolute",
                top,
                height: 2,
                width: 250,
                backgroundColor: accent,
                opacity: 0.2,
              }}
            />
          ))}
          {[false, true].map((blue) => (
            <Animated.View
              key={String(blue)}
              style={[
                { position: "absolute", top: 25, left: blue ? 140 : 64 },
                blue ? right : left,
              ]}
            >
              <Fighter blue={blue} />
              <Animated.View
                style={[
                  {
                    position: "absolute",
                    left: 29,
                    top: 21,
                    width: 15,
                    height: 12,
                    backgroundColor: blue ? "#50b3ff" : "#ff6755",
                    borderTopWidth: 3,
                    borderColor: "#ffe2d1",
                  },
                  blue ? counter : fist,
                ]}
              />
            </Animated.View>
          ))}
          <Animated.Text
            style={[
              {
                position: "absolute",
                left: 132,
                top: 19,
                color: "#ffd074",
                fontSize: 23,
              },
              flare,
            ]}
          >
            ✦
          </Animated.Text>
        </>
      )}
    </View>
  );
}
export function SceneMenu({ close }: { close: () => void }) {
  const { settings: s, patch } = useGame(),
    c = themes[s.discreet ? "Ink" : s.theme];
  const [name, set] = useState(s.scene === "Off" ? "Runner" : s.scene),
    [taps, tap] = useState(0);
  const locked = requirement(scenes[name], s.progress);
  return (
    <ScrollView contentContainerStyle={{ gap: 15 }}>
      <Pressable
        accessibilityRole="button"
        onPress={close}
        style={{ paddingVertical: 14 }}
      >
        <Text style={{ color: c.text }}>‹ Library</Text>
      </Pressable>
      <Text style={{ fontSize: 26, fontWeight: "600", color: c.text }}>
        Practice animations
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => tap((n) => n + 1)}
        style={{
          paddingVertical: 18,
          backgroundColor: c.surface,
          borderRadius: 20,
        }}
      >
        {!s.reduce && (!s.discreet || s.backdrop === "Animation") && (
          <Scene key={name} name={name} taps={taps} accent={c.accent} />
        )}
        <Text style={{ color: c.muted, textAlign: "center" }}>
          {s.discreet && s.backdrop !== "Animation"
            ? "Choose Animation under Discreet background in Settings to preview"
            : s.reduce
              ? "Turn off Reduce motion in Appearance to preview"
              : "Tap to try it"}
        </Text>
      </Pressable>
      {Object.entries(scenes)
        .filter(([k]) => k !== "Off")
        .map(([k, rule]) => (
          <Pressable
            accessibilityRole="button"
            key={k}
            onPress={() => {
              set(k);
              tap(0);
            }}
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              padding: 18,
              borderRadius: 14,
              borderWidth: 1,
              borderColor: k === name ? c.accent : c.surface,
            }}
          >
            <Text style={{ color: c.text }}>{k}</Text>
            <Text style={{ color: c.muted }}>
              {requirement(rule, s.progress) ||
                (k === s.scene ? "Selected" : "Available")}
            </Text>
          </Pressable>
        ))}
      <Pressable
        accessibilityRole="button"
        disabled={!!locked || s.reduce}
        onPress={() => {
          patch({ scene: name });
          close();
        }}
        style={{
          backgroundColor: c.accent,
          padding: 17,
          borderRadius: 14,
          opacity: locked || s.reduce ? 0.5 : 1,
        }}
      >
        <Text style={{ textAlign: "center", color: c.onAccent }}>
          {locked || "Use " + name}
        </Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => {
          patch({ scene: "Off" });
          close();
        }}
        style={{ padding: 16 }}
      >
        <Text style={{ color: c.text, textAlign: "center" }}>Turn off</Text>
      </Pressable>
    </ScrollView>
  );
}
