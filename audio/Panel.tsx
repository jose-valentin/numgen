import React, { useState, useEffect } from "react";
import {
  View,
  ScrollView,
  Text,
  Pressable,
  Switch,
  AppState,
} from "react-native";
import { requirement, sounds } from "../appearance/catalog";
import { sound, type Cue, packs, trackNames } from "./engine";
import { useGame, themes } from "../store";
const samples: Cue[] = [
  "tap",
  "correct",
  "wrong",
  "streak",
  "countdown",
  "end",
  "tick",
  "finalTick",
  "best",
  "level",
  "unlock",
];
export function AudioPanel({
  close,
  library,
}: {
  close: () => void;
  library: boolean;
}) {
  const { settings: s, patch } = useGame();
  const p = s.audio,
    c = s.discreet ? { ...themes.Ink, accent: "#c6c8ca" } : themes[s.theme];
  const [playing, setPlaying] = useState(false);
  const set = (v: Partial<typeof p>) => patch({ audio: { ...p, ...v } });
  const off = s.discreet || p.pack === "silent" || p.master === 0;
  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active") setPlaying(false);
    });
    return () => {
      sub.remove();
      sound.stopMusic();
    };
  }, []);
  useEffect(() => {
    if (off || !p.musicOn || !p.music) {
      sound.stopMusic();
      setPlaying(false);
    }
  }, [off, p.musicOn, p.music]);
  function choice(
    title: string,
    action: () => void,
    on = false,
    disabled = false,
  ) {
    return (
      <Pressable
        key={title}
        accessibilityRole="button"
        disabled={disabled}
        onPress={action}
        style={({ pressed }) => ({
          flex: 1,
          backgroundColor: on ? c.accent : c.surface,
          borderRadius: 13,
          minHeight: 48,
          paddingHorizontal: 8,
          alignItems: "center",
          justifyContent: "center",
          opacity: disabled ? 0.42 : pressed ? 0.68 : 1,
        })}
      >
        <Text style={{ fontWeight: "500", color: on ? c.bg : c.text }}>
          {title}
        </Text>
      </Pressable>
    );
  }
  function toggle(
    k: "effectsOn" | "musicOn" | "pressure" | "mix" | "haptic",
    title: string,
  ) {
    return (
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          minHeight: 45,
        }}
      >
        <Text style={{ color: c.text, fontSize: 16 }}>{title}</Text>
        <Switch
          accessibilityLabel={title}
          value={p[k]}
          onValueChange={(v) => set({ [k]: v })}
          trackColor={{ true: c.accent, false: c.surface }}
          thumbColor={p[k] ? c.bg : c.muted}
        />
      </View>
    );
  }
  function slider(
    k: "master" | "effects" | "music" | "intensity",
    title: string,
  ) {
    const adjust = (n: number) => set({ [k]: Math.max(0, Math.min(100, n)) });
    return (
      <View>
        <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
          <Text style={{ color: c.text, fontSize: 15 }}>{title}</Text>
          <Text style={{ color: c.muted }}>{p[k]}%</Text>
        </View>
        <Bar
          name={title}
          value={p[k]}
          change={adjust}
          color={c.accent}
          track={c.surface}
        />
      </View>
    );
  }
  return (
    <View style={{ flex: 1 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingBottom: 10,
        }}
      >
        <Text style={{ fontSize: 26, fontWeight: "600", color: c.text }}>
          {library ? "Music & sounds" : "Audio"}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={close}
          style={{ padding: 14 }}
        >
          <Text style={{ fontSize: 16, color: c.accent }}>Done</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ gap: 14, paddingBottom: 32 }}>
        {library &&
          (Object.keys(packs) as (keyof typeof packs)[]).map((pack) => {
            const lock = requirement(sounds[pack], s.progress);
            return (
              <View key={pack} style={{ flexDirection: "row", gap: 6 }}>
                {choice(
                  packs[pack].name + (lock ? " · " + lock : ""),
                  () => {
                    sound.stopMusic();
                    setPlaying(false);
                    set({ pack, track: 0 });
                  },
                  p.pack === pack,
                  !!lock,
                )}
                {trackNames(pack).length > 0 && (
                  <Pressable
                    accessibilityRole="button"
                    disabled={off || !p.musicOn || !p.music}
                    onPress={() => {
                      setPlaying(false);
                      sound.preview(pack, pack === p.pack ? p.track : 0);
                    }}
                    style={{ justifyContent: "center", paddingHorizontal: 10 }}
                  >
                    <Text style={{ color: off ? c.muted : c.accent }}>
                      Try 6s
                    </Text>
                  </Pressable>
                )}
              </View>
            );
          })}
        <Text style={{ color: c.muted }}>
          {s.discreet
            ? "Discreet mode mutes all sounds and haptics."
            : p.pack === "silent"
              ? "Silent mutes all audio. Choose another pack in Library."
              : p.pack === "clean"
                ? "Soft clicks and short tones. No background music."
                : "Choose music and sound packs in Library."}
        </Text>
        {library && trackNames(p.pack).length > 0 && (
          <View style={{ flexDirection: "row", gap: 5, flexWrap: "wrap" }}>
            {choice("Shuffle", () => set({ shuffle: true }), !!p.shuffle)}
            {trackNames(p.pack).map((_, i) =>
              choice(
                String(i + 1),
                () => {
                  set({ track: i, shuffle: false });
                  sound.preview(p.pack, i);
                },
                !p.shuffle && p.track === i,
              ),
            )}
          </View>
        )}
        {!library && (
          <>
            {slider("master", "Master volume")}
            {toggle("effectsOn", "Sound effects")}
            {slider("effects", "Effects volume")}
            {toggle("musicOn", "Music")}
            {slider("music", "Music volume")}
            {slider("intensity", "Effect intensity")}
            {toggle("pressure", "Time pressure audio")}
            {toggle("mix", "Mix with other apps")}
            {toggle("haptic", "Haptics")}
          </>
        )}
        <Text style={{ fontSize: 19, fontWeight: "600", color: c.text }}>
          Sound check
        </Text>
        <Text style={{ color: c.muted, lineHeight: 20 }}>
          Start the test loop and tap a sound to hear how it changes the music.
          The loop only plays here.
        </Text>
        <View style={{ flexDirection: "row" }}>
          {choice(
            playing ? "Stop loop" : "Play test loop",
            () => setPlaying(sound.demo()),
            playing,
            off || !p.musicOn || !p.music,
          )}
        </View>
        {Array.from({ length: Math.ceil(samples.length / 3) }, (_, i) => (
          <View style={{ flexDirection: "row", gap: 8 }} key={i}>
            {samples
              .slice(3 * i, 3 * i + 3)
              .map((x) =>
                choice(
                  x === "finalTick"
                    ? "Final tick"
                    : x[0].toUpperCase() + x.slice(1),
                  () => sound.play(x, true),
                  false,
                  off || !p.effectsOn || !p.effects,
                ),
              )}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
function Bar({
  name,
  value,
  change,
  color,
  track,
}: {
  name: string;
  value: number;
  change: (n: number) => void;
  color: string;
  track: string;
}) {
  const [width, measure] = useState(0);
  const move = (x: number) => {
    if (width > 0) change(Math.round((100 * x) / width));
  };
  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={name}
      accessibilityValue={{ min: 0, max: 100, now: value }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={(e) =>
        change(value + (e.nativeEvent.actionName === "increment" ? 5 : -5))
      }
      onLayout={(e) => measure(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onResponderGrant={(e) => move(e.nativeEvent.locationX)}
      onResponderMove={(e) => move(e.nativeEvent.locationX)}
      style={{ height: 42, justifyContent: "center", marginHorizontal: 10 }}
    >
      <View
        pointerEvents="none"
        style={{ height: 5, borderRadius: 4, backgroundColor: track }}
      >
        <View
          style={{
            width: (value + "%") as `${number}%`,
            height: 5,
            borderRadius: 4,
            backgroundColor: color,
          }}
        />
        <View
          style={{
            position: "absolute",
            left: (value + "%") as `${number}%`,
            top: -7,
            marginLeft: -9,
            width: 19,
            height: 19,
            borderRadius: 10,
            backgroundColor: color,
          }}
        />
      </View>
    </View>
  );
}
