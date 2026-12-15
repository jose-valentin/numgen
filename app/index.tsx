import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  StyleSheet,
  Keyboard,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { useSQLiteContext } from "expo-sqlite";
import * as Haptics from "expo-haptics";
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSequence,
} from "react-native-reanimated";
import {
  ops,
  generate,
  issue,
  scoreAfter,
  verdict,
  type Settings,
  type Range,
  type Op,
} from "../core/game";
import { themes, useGame } from "../store";

const names = {
  "+": "Addition",
  "−": "Subtraction",
  "×": "Multiplication",
  "÷": "Division",
};
type Run = {
  end: number;
  score: number;
  current: ReturnType<typeof generate>;
  next: ReturnType<typeof generate>;
  input: string;
};
export default function Home() {
  const { settings: s, patch } = useGame();
  const db = useSQLiteContext();
  const [ready, setReady] = useState(false);
  const [editing, edit] = useState<Op | null>(null);
  const [negative, setNegative] = useState(false);
  const [draft, setDraft] = useState<string[]>([]);
  const [duration, setDuration] = useState("");
  const [custom, setCustom] = useState(false);
  const [last, setLast] = useState<number | null>(null);
  const [run, setRun] = useState<Run | null>(null);
  const live = useRef<Run | null>(null);
  const [left, setLeft] = useState(0);
  const shake = useSharedValue(0);
  const motion = useAnimatedStyle(() => ({
    transform: [{ translateX: shake.value }],
  }));
  useEffect(() => {
    const row = db.getFirstSync<{ data: string }>(
      "SELECT data FROM settings WHERE profile_id=?",
      "local",
    );
    if (row) {
      const saved: Settings = JSON.parse(row.data);
      patch(saved);
      setCustom(![30, 60, 120].includes(saved.seconds));
      setDuration(String(saved.seconds));
    }
    setReady(true);
  }, [db, patch]);
  useEffect(() => {
    if (ready)
      db.runSync(
        "INSERT OR REPLACE INTO settings VALUES(?,?)",
        "local",
        JSON.stringify(s),
      );
  }, [ready, s, db]);
  function update(r: Run | null) {
    live.current = r;
    setRun(r);
  }
  function finish() {
    if (live.current) setLast(live.current.score);
    update(null);
  }
  useEffect(() => {
    if (!run?.end) return;
    const clock = setInterval(() => {
      if (!live.current) return;
      const ms = live.current.end - Date.now();
      if (ms <= 0) finish();
      else setLeft(Math.ceil(ms / 1000));
    }, 100);
    return () => clearInterval(clock);
  }, [run?.end]);
  function start() {
    Keyboard.dismiss();
    setLeft(s.seconds);
    update({
      end: Date.now() + 1000 * s.seconds,
      score: 0,
      current: generate(s),
      next: generate(s),
      input: "",
    });
  }
  function press(key: string, shown: Run) {
    const r = live.current;
    if (!r || shown.current !== r.current) return;
    if (Date.now() >= r.end) return finish();
    const input = !s.typed
      ? key
      : key === "⌫"
        ? r.input.slice(0, -1)
        : key === "±"
          ? r.input.startsWith("-")
            ? r.input.slice(1)
            : "-" + r.input
          : r.input + key;
    const state = s.typed
      ? verdict(input, r.current.answer)
      : Number(key) === r.current.answer
        ? "right"
        : "wrong";
    if (state === "wait") return update({ ...r, input });
    if (state === "wrong") {
      shake.value = withSequence(
        ...[-9, 8, -5, 3, 0].map((n) => withTiming(n, { duration: 42 })),
      );
      void Haptics.notificationAsync(
        Haptics.NotificationFeedbackType.Error,
      ).catch(() => {});
    }
    update({
      ...r,
      score: scoreAfter(r.score, state === "right"),
      current: r.next,
      next: generate(s),
      input: "",
    });
  }
  const c = themes[s.theme];
  const label = (v: string) => (
    <Text style={{ color: c.muted, fontSize: 14, fontWeight: "600" }}>{v}</Text>
  );
  function button(
    title: string,
    action: () => void,
    on = false,
    size = 16,
    height = 52,
    disabled = false,
  ) {
    return (
      <Pressable
        key={title}
        accessibilityRole="button"
        accessibilityState={{ selected: on, disabled }}
        disabled={disabled}
        onPress={action}
        style={({ pressed }) => ({
          flex: 1,
          minHeight: height,
          justifyContent: "center",
          alignItems: "center",
          borderRadius: 18,
          backgroundColor: on ? c.accent : c.surface,
          opacity: disabled ? 0.38 : pressed ? 0.68 : 1,
        })}
      >
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            maxWidth: "92%",
            fontWeight: "600",
            fontSize: size,
            color: on ? c.onAccent : c.text,
          }}
        >
          {title}
        </Text>
      </Pressable>
    );
  }
  const row = (...children: React.ReactNode[]) => (
    <View style={st.row}>{children}</View>
  );
  const field = {
    backgroundColor: c.surface,
    color: c.text,
    borderRadius: 14,
    fontSize: 20,
    flex: 1,
    padding: 14,
  };
  const range = draft.map((n) => (n === "" ? NaN : Number(n))) as Range;
  const pending = editing
    ? { ...s, negatives: negative, ranges: { ...s.ranges, [editing]: range } }
    : s;
  const error = editing ? issue(pending, editing) : undefined;
  const valid =
    !custom ||
    (+duration >= 1 && +duration <= 9999 && Number.isInteger(+duration));
  function toggle(op: Op) {
    if (!s.enabled.includes(op)) patch({ enabled: [...s.enabled, op] });
    else if (s.enabled.length > 1)
      patch({ enabled: s.enabled.filter((o) => o !== op) });
  }
  const q = run?.current;
  const signed = s.negatives && s.enabled.includes("−");
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <StatusBar style={s.theme === "Paper" ? "dark" : "light"} />
      <View style={st.page}>
        {!ready ? null : run && q ? (
          <View style={st.fill}>
            <View
              style={[
                st.row,
                { justifyContent: "space-between", alignItems: "center" },
              ]}
            >
              {label(
                Math.floor(left / 60) +
                  ":" +
                  String(left % 60).padStart(2, "0"),
              )}
              {label(run.score + " pts")}
            </View>
            <Animated.View style={[st.center, motion]}>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={{
                  color: c.text,
                  fontSize: 78,
                  letterSpacing: -3,
                  fontWeight: "600",
                }}
              >
                {q.x} {q.op} {q.y}
              </Text>
              {s.typed && (
                <Text
                  adjustsFontSizeToFit
                  numberOfLines={1}
                  style={{ color: c.accent, fontSize: 40 }}
                >
                  {run.input || "_"}
                </Text>
              )}
            </Animated.View>
            <View style={{ gap: 10 }}>
              {(s.typed
                ? [
                    ["1", "2", "3"],
                    ["4", "5", "6"],
                    ["7", "8", "9"],
                    [signed ? "±" : "", "0", "⌫"],
                  ]
                : [
                    q.choices.slice(0, 2).map(String),
                    q.choices.slice(2).map(String),
                  ]
              ).map((keys, i) => (
                <View key={i} style={st.row}>
                  {keys.map((k) =>
                    k ? (
                      button(
                        k,
                        () => press(k, run),
                        false,
                        s.typed ? 28 : 36,
                        s.typed ? 62 : 96,
                      )
                    ) : (
                      <View key="gap" style={st.fill} />
                    ),
                  )}
                </View>
              ))}
            </View>
          </View>
        ) : editing ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={st.stack}
          >
            <Text style={[st.title, { color: c.text }]}>{names[editing]}</Text>
            {label("Quick ranges")}
            {row(
              ...[10, 20, 100, 1000].map((n) =>
                button(
                  "0–" + n,
                  () => setDraft(["0", String(n), "0", String(n)]),
                  false,
                  14,
                ),
              ),
            )}
            {row(
              button("Times tables  ·  2–12", () =>
                setDraft(["2", "12", "2", "12"]),
              ),
            )}
            {(editing === "÷"
              ? ["Divisor (zero excluded)", "Quotient"]
              : editing === "×"
                ? ["First factor", "Second factor"]
                : ["First number", "Second number"]
            ).map((name, i) => (
              <View key={name} style={{ gap: 10 }}>
                {label(name + "   ·   min / max")}
                <View style={st.row}>
                  {[2 * i, 2 * i + 1].map((j) => (
                    <TextInput
                      key={j}
                      accessibilityLabel={
                        name + (j % 2 ? " maximum" : " minimum")
                      }
                      style={field}
                      keyboardType="number-pad"
                      selectTextOnFocus
                      maxLength={4}
                      value={draft[j]}
                      onChangeText={(v) =>
                        setDraft(
                          draft.map((old, k) =>
                            k === j ? v.replace(/\D/g, "") : old,
                          ),
                        )
                      }
                    />
                  ))}
                </View>
              </View>
            ))}
            {editing === "−" &&
              row(
                button(
                  "Allow negatives  " + (negative ? "✓" : ""),
                  () => setNegative(!negative),
                  negative,
                ),
              )}
            {error && <Text style={{ color: c.wrong }}>{error}</Text>}
            {row(
              button("Cancel", () => edit(null)),
              button(
                "Save",
                () => {
                  patch({ ranges: pending.ranges, negatives: negative });
                  edit(null);
                },
                true,
                17,
                54,
                !!error,
              ),
            )}
          </ScrollView>
        ) : (
          <>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={st.stack}
            >
              <View
                style={[
                  st.row,
                  { alignItems: "center", justifyContent: "space-between" },
                ]}
              >
                <Text style={[st.title, { color: c.text }]}>
                  numgen<Text style={{ color: c.accent }}>.</Text>
                </Text>
                {last !== null && label("Last score  " + last)}
              </View>
              {label("Duration")}
              {row(
                ...[30, 60, 120].map((n) =>
                  button(
                    n + "s",
                    () => {
                      patch({ seconds: n });
                      setCustom(false);
                    },
                    !custom && s.seconds === n,
                  ),
                ),
                button(
                  "Custom",
                  () => {
                    setCustom(true);
                    setDuration(String(s.seconds));
                  },
                  custom,
                ),
              )}
              {custom &&
                row(
                  <TextInput
                    style={field}
                    keyboardType="number-pad"
                    maxLength={4}
                    selectTextOnFocus
                    value={duration}
                    placeholder="Seconds"
                    placeholderTextColor={c.muted}
                    accessibilityLabel="Seconds"
                    onChangeText={(v) => {
                      const n = v.replace(/\D/g, "");
                      setDuration(n);
                      if (+n > 0) patch({ seconds: +n });
                    }}
                  />,
                  label("sec"),
                )}
              {label("Operations")}
              {row(
                ...ops.map((op) =>
                  button(op, () => toggle(op), s.enabled.includes(op), 30, 60),
                ),
              )}
              <View>
                {ops
                  .filter((op) => s.enabled.includes(op))
                  .map((op) => {
                    const [a, b, d, e] = s.ranges[op];
                    return (
                      <Pressable
                        key={op}
                        style={st.line}
                        onPress={() => {
                          setNegative(s.negatives);
                          setDraft(s.ranges[op].map(String));
                          edit(op);
                        }}
                      >
                        <Text style={{ color: c.text, fontSize: 16 }}>
                          {names[op]}
                        </Text>
                        {label(a + "–" + b + "   /   " + d + "–" + e + "    ›")}
                      </Pressable>
                    );
                  })}
              </View>
              {label("Answer with")}
              {row(
                button("4 choices", () => patch({ typed: false }), !s.typed),
                button("Keypad", () => patch({ typed: true }), s.typed),
              )}
              {label("Theme")}
              {row(
                ...(Object.keys(themes) as Settings["theme"][]).map((t) =>
                  button(t, () => patch({ theme: t }), s.theme === t),
                ),
              )}
            </ScrollView>
            <View style={{ paddingTop: 12 }}>
              {row(
                button(
                  "Start practice   →",
                  start,
                  true,
                  20,
                  64,
                  !valid || s.enabled.some((o) => !!issue(s, o)),
                ),
              )}
            </View>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}
const st = StyleSheet.create({
  fill: { flex: 1 },
  page: {
    flex: 1,
    width: "100%",
    maxWidth: 560,
    alignSelf: "center",
    paddingHorizontal: 22,
    paddingVertical: 16,
  },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  title: { fontSize: 40, fontWeight: "700", letterSpacing: -2 },
  stack: { gap: 15, paddingBottom: 20 },
  row: { flexDirection: "row", gap: 9 },
  line: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    minHeight: 43,
  },
});
