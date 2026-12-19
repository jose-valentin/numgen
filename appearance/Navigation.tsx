import React from "react";
import { View, Text, Pressable } from "react-native";
import Svg, { Path, Circle } from "react-native-svg";
import { themes } from "./catalog";
type Palette = typeof themes.Ink;
const icons = {
  Home: "M3 10L12 3L21 10V21H15V14H9V21H3Z",
  Stats: "M4 20V13M12 20V4M20 20V9",
  Library: "M4 4V20M9 4V20M14 5L19 20M14 5L18 4L23 19L19 20",
  Settings:
    "M10 2H14L15 5L17 6L20 5L22 9L20 11V13L22 15L20 19L17 18L15 19L14 22H10L9 19L7 18L4 19L2 15L4 13V11L2 9L4 5L7 6L9 5Z",
  Practice: "M2 6H6M10 6H22M2 12H14M18 12H22M2 18H6M10 18H22",
  Next: "M9 6L15 12L9 18",
  Close: "M6 6L18 18M18 6L6 18",
};
export function Icon({
  name,
  color,
}: {
  name: keyof typeof icons;
  color: string;
}) {
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24">
      <Path
        d={icons[name]}
        stroke={color}
        strokeWidth={name === "Stats" ? 2.6 : 1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      {name === "Settings" && (
        <Circle
          cx={12}
          cy={12}
          r={3.5}
          stroke={color}
          strokeWidth={1.8}
          fill="none"
        />
      )}
      {name === "Practice" &&
        [6, 12, 18].map((y) => (
          <Circle
            key={y}
            cx={y === 12 ? 16 : 8}
            cy={y}
            r={2.2}
            stroke={color}
            strokeWidth={1.7}
            fill="none"
          />
        ))}
    </Svg>
  );
}
export function Tabs({
  active,
  go,
  c,
  quiet,
}: {
  active: string;
  go: (v: string) => void;
  c: Palette;
  quiet: boolean;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        borderTopWidth: 1,
        borderColor: c.surface,
        paddingTop: 6,
      }}
    >
      {(["Home", "Stats", "Library"] as const).map((v) => {
        const on = active === v,
          color = on ? (quiet ? c.text : c.accent) : c.muted;
        return (
          <Pressable
            key={v}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => go(v)}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: quiet ? 46 : 58,
              alignItems: "center",
              justifyContent: "center",
              gap: 5,
              opacity: pressed ? 0.55 : 1,
            })}
          >
            {!quiet && <Icon name={v} color={color} />}
            <Text
              style={{
                fontWeight: on ? "700" : "400",
                fontSize: quiet ? 14 : 13,
                color,
              }}
            >
              {v}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
import { Grain } from "./Finishes";
export function Split({
  title,
  c,
  quiet,
  start,
  change,
  disabled,
}: {
  c: Palette;
  quiet: boolean;
  start: () => void;
  change: () => void;
  title?: string;
  disabled: boolean;
}) {
  return (
    <View
      style={{
        backgroundColor: c.accent,
        borderRadius: quiet ? 9 : c.mode === "block" ? 0 : 20,
        flexDirection: "row",
        alignItems: "center",
        overflow: "hidden",
        minHeight: quiet ? 54 : 68,
      }}
    >
      {c.mode === "steel" && <Grain />}
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        accessibilityLabel={title ?? (quiet ? "Start" : "Start practice")}
        onPress={start}
        style={({ pressed }) => ({
          flex: 1,
          alignSelf: "stretch",
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.45 : pressed ? 0.65 : 1,
        })}
      >
        <Text
          style={{
            fontSize: quiet ? 17 : 21,
            fontWeight: "700",
            color: c.onAccent,
          }}
        >
          {title ?? (quiet ? "Start" : "Start practice  →")}
        </Text>
      </Pressable>
      {!title && (
        <>
          <View
            style={{
              height: 30,
              width: 1,
              backgroundColor: c.onAccent,
              opacity: 0.32,
            }}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Change practice"
            accessibilityHint="Choose a preset or edit your practice"
            onPress={change}
            style={({ pressed }) => ({
              alignSelf: "stretch",
              alignItems: "center",
              justifyContent: "center",
              width: "20%",
              minWidth: 54,
              opacity: pressed ? 0.55 : 1,
            })}
          >
            <Icon name="Practice" color={c.onAccent} />
          </Pressable>
        </>
      )}
    </View>
  );
}
export function Library({
  c,
  rows,
}: {
  c: Palette;
  rows: [string, string, () => void][];
}) {
  return (
    <View>
      {rows.map(([name, detail, press]) => (
        <Pressable
          key={name}
          accessibilityRole="button"
          accessibilityLabel={name}
          onPress={press}
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
            paddingVertical: 19,
            borderBottomWidth: 1,
            borderColor: c.surface,
            opacity: pressed ? 0.6 : 1,
          })}
        >
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ fontSize: 18, color: c.text, fontWeight: "600" }}>
              {name}
            </Text>
            <Text style={{ fontSize: 14, color: c.muted }}>{detail}</Text>
          </View>
          <Icon name="Next" color={c.muted} />
        </Pressable>
      ))}
    </View>
  );
}
