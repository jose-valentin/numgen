import React, { useEffect, useRef, useState } from "react";
import { View, Text, ScrollView, Pressable } from "react-native";
import Svg, { Path, Rect, Circle } from "react-native-svg";
import { collection, openBox, goals, prizes } from "../core/rewards";
import { useGame, themes } from "../store";
import { Scene } from "./Scenes";
import { Backdrop, useVisual } from "./Motion";
import { family } from "./Picker";
const frames = [
  [0, 0, 0, 0],
  [-3, 2, -3, 0],
  [4, 1, 4, 0],
  [-4, 2, -4, 0],
  [0, 5, 0, 0],
  [0, -5, -2, 4],
  [0, -10, -7, 13],
  [0, -8, -11, 24],
  [0, -4, -12, 38],
  [0, 0, -9, 48],
  [0, 2, -7, 44],
  [0, 0, -7, 42],
];
function Chest({ step }: { step: number }) {
  const [x, y, angle, lift] = frames[step];
  const gold = "#ffd16f";
  return (
    <View
      style={{
        width: 210,
        height: 165,
        alignSelf: "center",
        transform: [
          { translateX: x },
          { translateY: y },
          { rotate: angle + "deg" },
        ],
      }}
    >
      <Svg width={210} height={165}>
        <Rect
          x={36}
          y={143}
          width={139}
          height={7}
          rx={4}
          fill="#000"
          opacity={0.28}
        />
        {lift > 0 && (
          <Path
            d={
              "M58 94L31 " +
              (86 - lift) +
              "L89 68L98 " +
              (82 - lift * 1.6) +
              "L121 60L181 " +
              (90 - lift) +
              "L146 96Z"
            }
            fill={gold}
            opacity={0.65}
          />
        )}
        <Rect x={48} y={87} width={114} height={56} rx={9} fill="#172047" />
        <Rect x={53} y={92} width={104} height={43} rx={5} fill="#6154b6" />
        <Path d="M54 118H157V135H54Z" fill="#45358c" />
        <Path d="M65 91V138M145 91V138" stroke="#d79b48" strokeWidth={10} />
        <Rect
          x={44}
          y={49 - lift}
          width={122}
          height={43}
          rx={11}
          fill="#1b2047"
        />
        <Rect
          x={49}
          y={54 - lift}
          width={112}
          height={31}
          rx={8}
          fill="#8879dc"
        />
        <Path
          d={"M52 " + (65 - lift) + "h106"}
          stroke="#b9a5ff"
          strokeWidth={4}
        />
        {[65, 145].map((i) => (
          <Rect
            key={i}
            x={i - 5}
            y={53 - lift}
            width={10}
            height={33}
            fill={gold}
          />
        ))}
        <Rect x={47} y={82 - lift} width={116} height={6} fill={gold} />
        <Rect
          x={91}
          y={78}
          width={28}
          height={31}
          rx={6}
          fill="#ffda78"
          stroke="#482f43"
          strokeWidth={3}
        />
        <Circle cx={105} cy={90} r={5} fill="#482f43" />
        <Rect x={102} y={93} width={6} height={8} fill="#482f43" />
        {lift > 5 &&
          [
            [24, 84],
            [68, 47],
            [173, 77],
            [122, 70],
            [191, 115],
            [34, 125],
          ].map(([a, b], i) => (
            <Path
              key={i}
              d={
                "M" +
                a +
                " " +
                (b - lift * 0.48) +
                "l3 8 7 3 -7 2 -3 8 -3 -8 -7 -2 7 -3Z"
              }
              fill={i % 2 ? gold : "#9cffeb"}
            />
          ))}
      </Svg>
    </View>
  );
}
export function Vault({ close }: { close: () => void }) {
  const { settings: s, patch } = useGame();
  const c = themes[s.discreet ? "Ink" : s.theme],
    items = collection(s.progress);
  const [prize, show] = useState<(typeof prizes)[number] | null>(null);
  const [step, frame] = useState(0);
  const busy = useRef(false);
  const still = s.discreet || s.reduce;
  const done = step === frames.length - 1;
  useEffect(() => {
    if (!prize || done) return;
    const timer = setTimeout(() => frame((x) => x + 1), step === 4 ? 155 : 85);
    return () => clearTimeout(timer);
  }, [step, prize, done]);
  const theme = prize?.kind === "Theme" ? themes[prize.name] : c;
  const visual = { ...theme, reduce: still, speed: 1 };
  const fx = useVisual(visual);
  const note = (v: string) => (
    <Text style={{ color: c.muted, fontSize: 14, lineHeight: 21 }}>{v}</Text>
  );
  const title = (v: string) => (
    <Text
      style={{ color: c.text, fontSize: 21, fontWeight: "600", marginTop: 12 }}
    >
      {v}
    </Text>
  );
  function action(text: string, press: () => void, primary = false) {
    return (
      <Pressable
        accessibilityRole="button"
        onPress={press}
        style={{
          backgroundColor: primary ? c.accent : c.surface,
          borderRadius: 14,
          padding: 17,
        }}
      >
        <Text
          style={{
            color: primary ? c.onAccent : c.text,
            textAlign: "center",
            fontWeight: "600",
            fontSize: 16,
          }}
        >
          {text}
        </Text>
      </Pressable>
    );
  }
  function open() {
    if (busy.current) return;
    const found = openBox(useGame.getState().settings.progress);
    if (!found) return;
    busy.current = true;
    patch({ progress: found.progress });
    frame(still ? frames.length - 1 : 1);
    show(found.prize);
  }
  function back() {
    show(null);
    frame(0);
    busy.current = false;
  }
  function equip(name: string, kind: string) {
    patch(
      kind === "Theme"
        ? { theme: name, accent: "", font: "System" }
        : { scene: name },
    );
    close();
  }
  return (
    <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 30 }}>
      <Pressable
        accessibilityRole="button"
        onPress={close}
        style={{ paddingVertical: 15 }}
      >
        <Text style={{ color: c.text }}>‹ Library</Text>
      </Pressable>
      {prize ? (
        <>
          {done ? (
            <>
              {title(prize.name)}
              {note(prize.tier + " · " + prize.kind + " · Added to Library")}
              <View
                style={{
                  height: 164,
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: theme.bg,
                  borderRadius: 18,
                  overflow: "hidden",
                }}
              >
                {prize.kind === "Theme" ? (
                  <>
                    <Backdrop visual={visual} fx={fx} />
                    <Text
                      style={{
                        fontFamily: family("System", prize.name),
                        color: theme.accent,
                        fontSize: 30,
                      }}
                    >
                      17 + 19
                    </Text>
                  </>
                ) : still ? (
                  note("Animation preview paused")
                ) : (
                  <Scene name={prize.name} taps={0} accent={c.accent} />
                )}
              </View>
              {action(
                "Equip " + prize.name,
                () => equip(prize.name, prize.kind),
                true,
              )}
              {action("Keep current look", back)}
            </>
          ) : (
            <>
              <Chest step={step} />
              {action("Skip reveal", () => frame(frames.length - 1))}
            </>
          )}
        </>
      ) : (
        <>
          {title("Reward boxes")}
          {!!items.boxes && (
            <>
              <Chest step={0} />
              {action("Open box · " + items.boxes + " available", open, true)}
            </>
          )}
          {note(
            items.owned.length === prizes.length
              ? "Collection complete."
              : "Your first box is a gift. Earn a box by leveling up or completing a new achievement. One per session, no duplicates.",
          )}
          {title("Achievements")}
          {(Object.keys(goals) as (keyof typeof goals)[]).map((id) => (
            <View key={id} style={{ gap: 3, paddingVertical: 6 }}>
              <Text
                style={{
                  color: items.badges.includes(id) ? c.accent : c.text,
                  fontWeight: "600",
                }}
              >
                {items.badges.includes(id) ? "✓  " : ""}
                {id}
              </Text>
              {note(goals[id])}
            </View>
          ))}
          {title("Collection · " + items.owned.length + " / " + prizes.length)}
          {prizes.map((item) => (
            <Pressable
              key={item.name}
              accessibilityRole="button"
              disabled={!items.owned.includes(item.name)}
              onPress={() => equip(item.name, item.kind)}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                minHeight: 54,
              }}
            >
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 7,
                  backgroundColor:
                    item.kind === "Theme" ? themes[item.name].accent : c.muted,
                }}
              />
              <View style={{ flex: 1 }}>
                <Text style={{ color: c.text }}>{item.name}</Text>
                {note(item.kind + " · " + item.tier)}
              </View>
              {note(
                items.owned.includes(item.name)
                  ? s.theme === item.name || s.scene === item.name
                    ? "Equipped"
                    : "Equip"
                  : "Locked",
              )}
            </Pressable>
          ))}
          {title("How boxes work")}
          {note(
            "Beat a personal best for a 50% chance. Match Quick hands for 35%, or do both for 70%. Finish the session to qualify. Daily practice replays only qualify by leveling up.",
          )}
          {note(
            "Each remaining common item has weight 6, rare 3 and epic 1. Opened items leave the pool. Theme equip resets font and accent to the theme defaults.",
          )}
        </>
      )}
    </ScrollView>
  );
}
