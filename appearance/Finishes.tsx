import React from "react";
import { View, StyleSheet } from "react-native";
import Svg, { Path } from "react-native-svg";
const lines = Array.from(
  { length: 44 },
  (_, i) => "M0 " + (i * 1.37).toFixed(2) + "h300",
).join("");
export function Grain({ panel = false }: { panel?: boolean }) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg
        width="100%"
        height="100%"
        viewBox="0 0 300 60"
        preserveAspectRatio="none"
      >
        {!panel && (
          <>
            <Path d="M0 0H300V12H0Z" fill="#ffffff" opacity={0.08} />
            <Path d="M0 0H300V4H0Z" fill="#ffffff" opacity={0.13} />
            <Path d="M0 40H300V60H0Z" fill="#090f19" opacity={0.12} />
            <Path d="M0 54H300V60H0Z" fill="#090f19" opacity={0.13} />
            <Path d={lines} stroke="#fff" strokeWidth={0.45} opacity={0.11} />
          </>
        )}
        <Path
          fill="#edf6ff"
          opacity={panel ? 0.025 : 0.1}
          d="M33 0H94L31 60H0ZM232 0H248L183 60H167Z"
        />
      </Svg>
    </View>
  );
}
export function Whirlpool() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 500 500">
      {["#1eaebd", "#ee5076", "#8f62ee", "#26aaa4", "#ff903d", "#3c6adc"].map(
        (color, i) => (
          <Path
            key={i}
            transform={"rotate(" + i * 60 + " 250 250)"}
            fill={color}
            d="M250 250C196 174 345 213 350 85Q354 14 248 0H410C513 169 236 169 250 250Z"
          />
        ),
      )}
    </Svg>
  );
}
