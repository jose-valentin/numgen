import React, { useState } from "react";
import { Pressable, Text, View, ScrollView, Switch } from "react-native";
import Animated from "react-native-reanimated";
import { useGame } from "../store";
import { accents, fonts, themes, requirement } from "./catalog";
import { Backdrop, useVisual } from "./Motion";
import { levelAt } from "../core/progress";
export function family(name: string, theme: string) {
  if (name !== "System") return name;
  if (theme === "Arcade Current") return "silkscreen";
  if (theme === "Newsprint" || theme === "Midnight ink") return "lora";
  if (theme === "Mint terminal") return "vt323";
  if (theme === "Steel") return "rajdhani";
  if (theme === "Electric tide") return "orbitron";
  return theme === "Card Table"
    ? "press-start-2p"
    : theme === "Blocky"
      ? "silkscreen"
      : undefined;
}
export function Picker({ close }: { close: () => void }) {
  const { settings: s, patch } = useGame();
  const [tab, setTab] = useState("Themes");
  const [theme, choose] = useState(s.theme);
  const [face, select] = useState(s.font);
  const [accent, tint] = useState(s.accent);
  const c = themes[s.theme],
    p = s.progress,
    d = themes[theme];
  const preview = {
    ...d,
    accent: accent || d.accent,
    reduce: s.reduce || s.discreet,
    speed: d.mode === "pulse" ? s.pulseSpeed : s.rgbSpeed,
  };
  const fx = useVisual(preview);
  const lock =
    requirement(d.rule, p) ||
    requirement(fonts[face], p) ||
    (accent && requirement(accents[accent], p));
  const items =
    tab === "Themes"
      ? Object.keys(themes)
      : tab === "Fonts"
        ? Object.keys(fonts)
        : ["", ...Object.keys(accents)];
  function chip(title: string, selected: boolean, action: () => void) {
    return (
      <Pressable
        accessibilityRole="button"
        key={title}
        onPress={action}
        style={{
          flex: 1,
          minHeight: 44,
          borderRadius: 12,
          backgroundColor: selected ? c.accent : c.surface,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Text
          style={{ fontWeight: "600", color: selected ? c.onAccent : c.text }}
        >
          {title}
        </Text>
      </Pressable>
    );
  }
  const row = {
    flexDirection: "row" as const,
    gap: 8,
    alignItems: "center" as const,
  };
  return (
    <View style={{ flex: 1, gap: 12 }}>
      <View style={row}>
        {chip("‹ Back", false, close)}
        <Text
          style={{
            flex: 2,
            textAlign: "center",
            fontSize: 17,
            color: c.text,
            fontWeight: "600",
          }}
        >
          Appearance
        </Text>
        <Text style={{ color: c.muted, flex: 1, textAlign: "right" }}>
          Lv. {levelAt(p.xp).level}
        </Text>
      </View>
      <View
        style={{
          backgroundColor: d.bg,
          minHeight: 120,
          borderRadius: d.mode === "block" ? 0 : 16,
          overflow: "hidden",
          alignItems: "center",
          justifyContent: "center",
          gap: 10,
          borderWidth: 1,
          borderColor: d.muted,
        }}
      >
        <Backdrop visual={preview} fx={fx} />
        <Animated.Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={[
            { fontFamily: family(face, theme), fontSize: 34, maxWidth: "95%" },
            fx.number,
          ]}
        >
          47 × 8
        </Animated.Text>
        <Text style={{ color: d.muted, fontSize: 12 }}>
          {theme} / {face}
        </Text>
        <Animated.View
          style={[{ height: 4, width: 55, borderRadius: 4 }, fx.bar]}
        />
      </View>
      <View style={row}>
        {["Themes", "Fonts", "Accents"].map((x) =>
          chip(x, x === tab, () => setTab(x)),
        )}
      </View>
      <ScrollView
        key={tab}
        contentContainerStyle={{ gap: 8, paddingBottom: 15 }}
      >
        {items.map((id) => {
          const t = tab === "Themes",
            f = tab === "Fonts";
          const chosen = id === (t ? theme : f ? face : accent);
          const rule = t ? themes[id].rule : f ? fonts[id] : (accents[id] ?? 1);
          const blocked = requirement(rule, p);
          const token = t ? themes[id] : c;
          return (
            <Pressable
              key={id}
              accessibilityRole="button"
              onPress={() => {
                if (t) {
                  choose(id);
                  tint("");
                } else if (f) select(id);
                else tint(id);
              }}
              style={[
                row,
                {
                  backgroundColor: token.surface,
                  borderWidth: 1,
                  borderColor: chosen ? c.accent : "transparent",
                  borderRadius: 13,
                  minHeight: 58,
                  paddingHorizontal: 12,
                },
              ]}
            >
              {!f && (
                <View
                  style={{
                    backgroundColor: t ? token.accent : id || d.accent,
                    width: 21,
                    height: 21,
                    borderRadius: 11,
                  }}
                />
              )}
              <View style={{ flex: 1 }}>
                <Text style={{ color: token.text, fontSize: 14 }}>
                  {id || "Theme default"}
                </Text>
                {!!blocked && (
                  <Text style={{ color: token.muted, fontSize: 12 }}>
                    {blocked}
                  </Text>
                )}
              </View>
              {f && (
                <Text
                  style={{
                    fontFamily: id === "System" ? undefined : id,
                    fontSize: id === "press-start-2p" ? 14 : 21,
                    color: c.text,
                  }}
                >
                  47 × 8
                </Text>
              )}
              <Text style={{ color: token.text }}>{chosen ? "✓" : "›"}</Text>
            </Pressable>
          );
        })}
        <View style={[row, { justifyContent: "space-between" }]}>
          <Text style={{ color: c.text }}>Reduce motion</Text>
          <Switch
            value={s.reduce}
            accessibilityLabel="Reduce motion"
            onValueChange={(reduce) => patch({ reduce })}
          />
        </View>
        {(["pulseSpeed", "rgbSpeed"] as const).map((k) => (
          <View style={{ gap: 7 }} key={k}>
            <Text style={{ color: c.muted }}>
              {k === "pulseSpeed" ? "Pulse speed" : "RGB speed"}
            </Text>
            <View style={row}>
              {[0.5, 1, 2].map((n) =>
                chip(n + "×", s[k] === n, () => patch({ [k]: n })),
              )}
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={row}>
        {lock
          ? chip("Locked · " + lock, false, () => {
              choose(s.theme);
              select(s.font);
              tint(s.accent);
            })
          : chip("Apply", true, () => {
              patch({ theme, font: face, accent });
              close();
            })}
      </View>
    </View>
  );
}
