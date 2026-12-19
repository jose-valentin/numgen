import { Vault } from "../appearance/Vault";
import { Grain } from "../appearance/Finishes";
import { collection, rewards } from "../core/rewards";
import { Data } from "../appearance/Data";
import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  StyleSheet,
  Keyboard,
  useWindowDimensions,
  AppState,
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

import { metrics, sql, type Summary } from "../core/session";
import { sound } from "../audio/engine";
import { AudioPanel } from "../audio/Panel";
import { useFonts } from "expo-font";
import { Scene, SceneMenu } from "../appearance/Scenes";
import { faces } from "../appearance/files";
import { family, Picker } from "../appearance/Picker";
import { Backdrop, useVisual, Card } from "../appearance/Motion";
import { available, contrast } from "../appearance/catalog";
import { answerXP, award, levelAt, dayNumber, streaks } from "../core/progress";
const quick: [string, Op[]][] = [
  ["Addition only", ["+"]],
  ["Subtraction only", ["−"]],
  ["Add and subtract", ["+", "−"]],
  ["Multiplication only", ["×"]],
  ["Division only", ["÷"]],
  ["Everything", [...ops]],
];
const names = {
  "+": "Addition",
  "−": "Subtraction",
  "×": "Multiplication",
  "÷": "Division",
};
import {
  advance,
  challenge,
  clockText,
  initialRun,
  milestones,
  startingTime,
} from "../core/infinite";
import { adaptiveSet, rating } from "../core/adaptive";
import { dailySet, dailyDone } from "../core/daily";
import type { Answer } from "../core/history";
import { analyze, reviewSet, type Attempt } from "../core/review";
import {
  advancedSet,
  editAnswer,
  parseAnswer,
  topics,
  units,
  title as courseName,
  type Course,
  type Question,
  type Detail,
} from "../core/advanced";
import {
  drills,
  weeklySet,
  skillName,
  monday,
  type Skill,
} from "../core/training";
const modes = [undefined, "daily", "adaptive", "review"] as const;
type Challenge = Exclude<(typeof modes)[number], undefined>;
type Run = Summary & {
  task?: Challenge | "advanced" | "training" | "weekly";
  skill?: Skill;
  course?: Course;
  mistakes: Detail[];
  reviewTargets?: Set<string>;
  questions?: Question[];
  ratings?: ReturnType<typeof adaptiveSet>["ratings"];
  logMode: string;
  pace: typeof initialRun;
  completed: number;
  lastMiss: string;
  breaks: number;
  points: number;
  id: string;
  started: number;
  since: number;
  config: Settings;
  end: number;

  current: Question;
  next: Question;
  input: string;
};
import { Stats, Goal } from "../appearance/Stats";
import { Icon, Split, Tabs, Library } from "../appearance/Navigation";
import { packs } from "../audio/engine";
import { Reading, pages } from "../appearance/Reading";
import { queries, qualifying, Round } from "../core/history";
export default function Home() {
  const { settings: s, patch } = useGame();
  const db = useSQLiteContext();
  const [tab, go] = useState("Home"),
    [choosing, sheet] = useState(false),
    [books, showBooks] = useState(false);
  const [todayCount, setCount] = useState(0);
  const refreshCount = () =>
    setCount(db.getAllSync<{ n: number }>(queries.today)[0]?.n || 0);
  useEffect(() => {
    refreshCount();
    const sub = AppState.addEventListener("change", (v) => {
      if (v === "active") refreshCount();
    });
    return () => sub.remove();
  }, [db]);
  function minimum(n: number) {
    const days = qualifying(db.getAllSync<Round>(queries.sessions), n);
    patch({ minimum: n, progress: { ...s.progress, days } });
  }
  const [planOpen, openPlan] = useState(false);
  const [advanced, showAdvanced] = useState(false);
  const [course, setCourse] = useState<Course>("mix");
  const [vault, showVault] = useState(false);
  const [dataOpen, openData] = useState(false);
  const [settingsOpen, openSettings] = useState(false);
  const [sceneMenu, openScenes] = useState(false);
  const [taps, tap] = useState(0);
  const viewport = useWindowDimensions();
  const [edges, setEdges] = useState([0, 0, 0, 0]);
  useEffect(() => {
    if (typeof window === "undefined") return;
    const sync = () => {
      const insets = (window as Window & { numgenInsets?: number[] })
        .numgenInsets;
      if (insets) setEdges(insets);
    };
    sync();
    window.addEventListener("numgenInsets", sync);
    return () => window.removeEventListener("numgenInsets", sync);
  }, []);
  const [topEdge, rightEdge, bottomEdge, leftEdge] = edges;
  const height = viewport.height - topEdge - bottomEdge,
    width = viewport.width - leftEdge - rightEdge;
  const [loaded] = useFonts(faces);
  const [appearance, openAppearance] = useState(false);
  const flash = useSharedValue(0);
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  const [paused, pause] = useState(0);
  const [reward, setReward] = useState("");
  const [ready, setReady] = useState(false);
  const [editing, edit] = useState<Op | null>(null);
  const [negative, setNegative] = useState(false);
  const [draft, setDraft] = useState<string[]>([]);
  const [duration, setDuration] = useState("");
  const [custom, setCustom] = useState(false);
  const [result, showResult] = useState<(Run & { feedback: string }) | null>(
    null,
  );
  const [setup, configure] = useState(false);
  const [name, setName] = useState("");
  const quiet = s.discreet;
  const [audioPanel, openAudio] = useState(false);
  useEffect(() => {
    if (ready) sound.configure(s.audio, quiet);
  }, [ready, s.audio, quiet]);
  useEffect(() => {
    const sub = AppState.addEventListener("change", (status) =>
      sound.foreground(status === "active"),
    );
    return () => {
      sub.remove();
      sound.dispose();
    };
  }, []);
  const limit = s.fixed ? s.count : s.seconds;
  const options = s.fixed ? [10, 25, 50] : [30, 60, 120];
  const mode = s.infinite ? "infinite" : s.fixed ? "count" : "timed";
  function select(p: Partial<Settings>) {
    const next = { ...s, ...p };
    const n = next.fixed ? next.count : next.seconds;
    setCustom(!(next.fixed ? [10, 25, 50] : [30, 60, 120]).includes(n));
    setDuration(String(n));
    patch(p);
  }
  function snapshot() {
    const { enabled, typed, ranges, negatives, seconds, fixed, count } = s;
    return {
      enabled,
      typed,
      ranges,
      negatives,
      seconds,
      fixed,
      count,
      infinite: !!s.infinite,
    };
  }
  function savePreset() {
    const title = name.trim();
    patch({
      activePreset: title,
      presets: [...s.presets, { name: title, setup: snapshot() }],
    });
    configure(false);
    setName("");
    Keyboard.dismiss();
  }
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
      patch({
        ...saved,
        ...(saved.audio
          ? { audio: { ...useGame.getState().settings.audio, ...saved.audio } }
          : {}),
      });
      setCustom(
        saved.fixed
          ? ![10, 25, 50].includes(saved.count)
          : ![30, 60, 120].includes(saved.seconds),
      );
      setDuration(String(saved.fixed ? saved.count : saved.seconds));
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
  function togglePause() {
    const r = live.current;
    if (!r) return;
    if (!paused) {
      if (Date.now() >= r.end) return finish();
      pause(Date.now());
      sound.end();
      return;
    }
    const gap = Date.now() - paused;
    const skip = !r.task && !r.config.infinite;
    update({
      ...r,
      end: r.end + gap,
      since: skip ? Date.now() : r.since + gap,
      ...(skip
        ? { current: r.next, next: generate(r.config), input: "", lastMiss: "" }
        : {}),
      breaks: r.breaks + gap,
    });
    pause(0);
    sound.begin();
  }
  function finish() {
    const r = live.current;
    if (!r) return;
    const elapsed = Math.max(
      0,
      Math.min(Date.now(), r.end) - r.started - r.breaks,
    );
    const { accuracy, average } = metrics(r);
    const { settings: latest } = useGame.getState();
    const p = latest.progress;
    const complete = !r.task || r.completed === r.questions?.length;
    const dailyBonus = complete && r.logMode === "daily";
    let feedback =
      r.task === "weekly"
        ? complete
          ? "Weekly match · " +
            r.correct +
            "/20 correct · " +
            (s.typed ? "Keypad" : "Choices")
          : "Weekly match unfinished"
        : r.skill
          ? skillName(r.skill) + " · " + r.completed + "/12 completed"
          : "";
    if (r.task === "daily")
      feedback = !complete
        ? "Daily set unfinished."
        : dailyBonus
          ? "Daily Challenge · +50 bonus XP"
          : "Daily practice · no repeat bonus";
    if (r.task === "review") {
      const next = readReview();
      feedback = next.active.length
        ? "Next focus · " + next.active[0].key
        : complete
          ? "Review complete · all caught up"
          : "No remaining targets";
      const improved = next.mastered.filter((t) => r.reviewTargets?.has(t.key));
      if (improved.length)
        feedback =
          "Mastered · " +
          improved
            .map((t) => t.key)
            .slice(0, 3)
            .join(", ") +
          "\n" +
          feedback;
    }
    if (r.ratings) {
      const history = db.getAllSync<Answer>(queries.answers);
      const before = r.ratings;
      feedback = r.config.enabled
        .map((op) => {
          const level = rating(history, op).level,
            old = before[op].level;
          return (
            names[op] +
            " · Level " +
            (level === old ? level + " held" : old + " → " + level)
          );
        })
        .join("\n");
      if (!complete)
        feedback = "Completed " + r.completed + " of 20\n" + feedback;
    }
    const key =
      (r.course
        ? "advanced:" + r.course
        : r.task === "weekly"
          ? "weekly:" + monday(dayNumber(r.started))
          : r.task
            ? r.task + ":" + r.config.count
            : r.config.infinite
              ? "infinite:30"
              : r.config.fixed
                ? "count:" + r.config.count
                : "time:" + r.config.seconds) +
      ":" +
      r.config.typed +
      ":" +
      [...r.config.enabled].sort().join("");
    const day = dayNumber(r.started);
    const qualifies =
      latest.minimum === 1 ||
      qualifying(
        db.getAllSync<Round>(queries.sessions),
        latest.minimum - 1,
      ).includes(day);
    const survival =
      r.config.infinite && r.correct ? Math.floor(elapsed / 1000) : 0;
    const longestRun = Math.max(p.longestRun || 0, survival);
    const earnedBadges = milestones.filter(
      (m) => m > (p.longestRun || 0) && m <= survival,
    );
    const outcome = award(
      { ...p, longestRun },
      r.points + earnedBadges.length * 50,
      key,
      complete && r.logMode !== "daily-practice" ? r.score : 0,
      day,
      dailyBonus,
      qualifies && complete,
    );
    refreshCount();
    const loot = rewards(outcome.progress, {
      total: r.total,
      correct: r.correct,
      average,
      mode: r.logMode,
      record: outcome.record,
      levelUp: outcome.levelUp,
      complete,
      survival,
    });
    const old = new Set(available(p));
    const unlocked = available(loot.progress).filter((n) => !old.has(n));
    const notices = [
      loot.box ? "Reward box · Library" : "",
      ...loot.badges,
      ...earnedBadges.map((m) => clockText(m) + " survival badge"),
      outcome.levelUp ? "Level " + levelAt(outcome.progress.xp).level : "",
      outcome.record ? "Personal best" : "",
      unlocked.length ? "Unlocked " + unlocked.join(", ") : "",
    ].filter(Boolean);
    const message = ["+" + outcome.earned + " XP", ...notices].join("   ·   ");
    setReward(message);
    const progress = {
      ...loot.progress,
      pending:
        latest.discreet && notices.length
          ? [...p.pending, notices.join(" · ")]
          : p.pending,
    };
    db.runSync(
      sql.finish,
      elapsed,
      r.score,
      accuracy,
      average,
      outcome.earned,
      JSON.stringify({
        ...r.config,
        status: complete ? "complete" : "incomplete",
      }),
      r.id,
    );
    sound.end();
    if (outcome.record && !latest.discreet && !latest.reduce) {
      flash.value = withSequence(
        withTiming(0.22, { duration: 70 }),
        withTiming(0, { duration: 370 }),
      );
    }
    patch({ progress });
    sound.play(
      outcome.record
        ? "best"
        : outcome.levelUp
          ? "level"
          : unlocked.length
            ? "unlock"
            : "end",
    );
    showResult({ ...r, elapsed, feedback });
    update(null);
  }
  useEffect(() => {
    if (paused || !run?.end || !Number.isFinite(run.end)) return;
    let clock: ReturnType<typeof setTimeout>;
    function tick() {
      if (!live.current) return;
      const ms = live.current.end - Date.now();
      if (ms <= 0) return finish();
      setLeft(Math.ceil(ms / 1000));
      clock = setTimeout(tick, ms % 1000 || 1000);
    }
    tick();
    return () => clearTimeout(clock);
  }, [run?.end, paused]);
  useEffect(() => {
    if (
      paused ||
      !run ||
      run.config.fixed ||
      !s.audio.pressure ||
      left <= 0 ||
      (left > 10 && !run.config.infinite) ||
      quiet
    )
      return;
    sound.pressure(left);
    if (left > 10) return;
    sound.play(left <= 3 ? "finalTick" : "tick");
    if (left <= 6 && left > 3) {
      const timer = setTimeout(() => sound.play("tick"), 500);
      return () => clearTimeout(timer);
    }
    if (left <= 3) {
      const timers = [333, 666].map((t) =>
        setTimeout(() => sound.play("tick"), t),
      );
      return () => timers.forEach(clearTimeout);
    }
  }, [paused, left, run?.id, quiet, s.fixed, s.audio.pressure]);
  function dailyPlayed(day: number) {
    return dailyDone(db.getAllSync<Round>(queries.sessions), day);
  }
  const finger = useRef(0),
    dragged = useRef(false);
  const [choice, choose] = useState<Challenge | undefined>(undefined);
  const readReview = () =>
    analyze(db.getAllSync<Attempt>(queries.all_questions));
  const review = React.useMemo(
    () => (choice === "review" && !run ? readReview() : null),
    [choice, run?.id, db, s.progress],
  );
  const [played, setPlayed] = useState(false);
  useEffect(() => {
    if (choice !== "daily" || run || result) return;
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timer);
      const now = new Date();
      setPlayed(dailyPlayed(dayNumber(now.getTime())));
      timer = setTimeout(refresh, now.setHours(24, 0, 0, 0) - Date.now() + 100);
    };
    refresh();
    const sub = AppState.addEventListener("change", (v) => {
      if (v === "active") refresh();
    });
    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, [choice, db, run?.id, result]);
  function start() {
    launch();
  }
  function launch(task?: Run["task"], skill?: Skill) {
    showAdvanced(false);
    if (live.current) return;
    if (task === "review" && !review?.active.length) return;
    sheet(false);
    tap(0);
    sound.reset();
    sound.begin();
    sound.play("countdown");
    Keyboard.dismiss();
    const adaptive =
      task === "adaptive"
        ? adaptiveSet(s, db.getAllSync<Answer>(queries.answers))
        : undefined;
    configure(false);
    showResult(null);
    const started = Date.now(),
      id = started + "-" + Math.random().toString(36).slice(2);
    const day = dayNumber(started);
    const questions =
      task === "training" && skill
        ? drills(skill)
        : task === "weekly"
          ? weeklySet(day)
          : task === "advanced"
            ? advancedSet(course)
            : task === "review" && review
              ? reviewSet(s, review)
              : task === "daily"
                ? dailySet(day)
                : adaptive?.questions;
    const logMode =
      task === "training" && skill
        ? ops.includes(skill as Op)
          ? "training-" + skill
          : "advanced-" + skill
        : task === "weekly"
          ? "weekly-" + monday(day)
          : task === "advanced"
            ? "advanced-" + course
            : task === "daily" && dailyPlayed(day)
              ? "daily-practice"
              : (task ?? mode);
    const config: Settings = {
      ...s,
      ...(task
        ? {
            infinite: false,
            fixed: task !== "adaptive",
            count: questions?.length ?? 20,
            seconds: adaptive?.seconds ?? 0,
            enabled:
              skill && ops.includes(skill as Op)
                ? [skill as Op]
                : task === "adaptive"
                  ? s.enabled
                  : [...ops],
            retryWrong:
              (task === "advanced" || task === "training") && s.retryWrong,
            negatives:
              task === "review"
                ? (questions?.some((q) => q.answer < 0) ?? false)
                : task === "daily"
                  ? false
                  : s.negatives,
          }
        : {}),
      presets: [],
      progress: { xp: 0, days: [], daily: 0, bests: {}, pending: [] },
    };
    setLeft(config.infinite ? 30 : config.seconds);
    db.runSync(
      sql.start,
      id,
      started,
      logMode,
      JSON.stringify({ ...config, status: "started" }),
    );
    update({
      id,
      started,
      since: started,
      task,
      skill,
      course:
        task === "advanced"
          ? course
          : skill && !ops.includes(skill as Op)
            ? (skill as Course)
            : undefined,
      mistakes: [],
      reviewTargets:
        task === "review"
          ? new Set(review?.active.map((t) => t.key))
          : undefined,
      questions,
      logMode,
      ratings: adaptive?.ratings,
      config,
      total: 0,
      completed: 0,
      lastMiss: "",
      breaks: 0,
      points: 0,
      correct: 0,
      response: 0,
      elapsed: 0,
      pace: initialRun,
      end: config.infinite
        ? started + startingTime
        : config.fixed
          ? Infinity
          : started + 1000 * config.seconds,
      score: 0,
      current:
        questions?.[0] ??
        (config.infinite ? challenge(s, initialRun.difficulty) : generate(s)),
      next:
        questions?.[1] ??
        (config.infinite ? challenge(s, initialRun.difficulty) : generate(s)),
      input: "",
    });
  }
  function press(key: string, shown: Run) {
    const r = live.current;
    if (paused || !r || shown.current !== r.current) return;
    const now = Date.now();
    if (now >= r.end) return finish();
    tap((n) => n + 1);
    sound.play("tap");
    const detail = r.current.detail;
    if (detail && s.typed && key !== "✓")
      return update({ ...r, input: editAnswer(r.input, key) });
    const input =
      detail && s.typed
        ? r.input
        : !s.typed
          ? key
          : key === "⌫"
            ? r.input.slice(0, -1)
            : key === "±"
              ? r.input.startsWith("-")
                ? r.input.slice(1)
                : "-" + r.input
              : r.input + key;
    const parsed = detail ? parseAnswer(input) : Number(input);
    if (parsed === null) return;
    const state = detail
      ? parsed === r.current.answer
        ? "right"
        : "wrong"
      : s.typed
        ? verdict(input, r.current.answer)
        : Number(key) === r.current.answer
          ? "right"
          : "wrong";
    if (state === "wait") return update({ ...r, input });
    const ms = Math.max(0, now - r.since),
      right = Number(state === "right");
    db.runSync(
      sql.answer,
      r.id,
      now,
      r.logMode,
      detail ? "math:" + detail.topic + ":" + detail.prompt : r.current.op,
      r.current.x,
      r.current.y,
      r.current.answer,
      parsed,
      right,
      ms,
      s.typed ? "typed" : "choice",
    );
    sound.play(state === "right" ? "correct" : "wrong");
    if (!quiet && state === "wrong") {
      if (!s.reduce)
        shake.value = withSequence(
          ...[-9, 8, -5, 3, 0].map((n) => withTiming(n, { duration: 42 })),
        );
      if (s.audio.haptic)
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Error,
        ).catch(() => {});
    }
    const retry = r.config.retryWrong && !right;
    const completed = r.completed + Number(!retry);
    const pace = r.config.infinite
      ? advance(
          r.pace,
          r.current,
          !!right,
          ms,
          r.end - now,
          now - r.started - r.breaks,
          !!r.lastMiss,
        )
      : r.pace;
    const end = r.end + pace.delta;
    if (r.config.infinite) setLeft(Math.ceil((end - now) / 1000));
    update({
      ...r,
      completed,
      pace,
      end,
      lastMiss: retry ? input : "",
      mistakes:
        !right && detail && !r.mistakes.includes(detail)
          ? [...r.mistakes, detail]
          : r.mistakes,
      total: r.total + 1,
      points:
        r.points +
        (right ? answerXP(r.current.op, r.current.x, r.current.y, ms) : 0),
      correct: r.correct + right,
      response: r.response + ms,
      since: now,
      score: right ? r.score + pace.multiplier : scoreAfter(r.score, false),
      current: retry ? r.current : r.next,
      next: retry
        ? r.next
        : r.questions
          ? (r.questions[completed + 1] ?? r.next)
          : s.infinite
            ? challenge(s, pace.difficulty)
            : generate(s),
      input: "",
    });
    if (
      end <= now ||
      ((r.task || r.config.fixed) && completed >= r.config.count)
    )
      finish();
  }
  const base = themes[s.theme] || themes.Ink;
  const accented = s.accent
    ? { ...base, accent: s.accent, onAccent: contrast(s.accent) }
    : base;
  const c = quiet
    ? {
        ...themes.Ink,
        bg: "#18191a",
        surface: "#242526",
        accent: "#cacbcc",
        text: "#d6d7d8",
        onAccent: "#202122",
        wrong: "#c3c3c3",
      }
    : accented;
  const visual = {
    ...c,
    mode: quiet ? themes.Ink.mode : c.mode,
    reduce: s.reduce || quiet || appearance || audioPanel || settingsOpen,
    speed: c.mode === "pulse" ? s.pulseSpeed : s.rgbSpeed,
  };
  const fx = useVisual(visual);
  const font = quiet || !loaded ? undefined : family(s.font, s.theme);
  const steel = !quiet && c.mode === "steel";
  const card = !quiet && c.mode === "felt",
    block = !quiet && c.mode === "block";
  const lv = levelAt(s.progress.xp);
  const streak = streaks(s.progress.days, dayNumber(Date.now()));
  const privacy = (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel="Discreet mode"
      accessibilityState={{ checked: quiet }}
      onPress={() => patch({ discreet: !quiet })}
      style={{
        minHeight: 44,
        minWidth: 66,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ color: c.muted, fontSize: quiet ? 12 : 14 }}>
        {quiet ? "Aa  ·  " + s.small : "Discreet"}
      </Text>
    </Pressable>
  );
  const label = (v: string) => (
    <Text style={{ color: c.muted, fontSize: 14, fontWeight: "600" }}>{v}</Text>
  );
  const notices = s.progress.pending;
  const levelLine = (
    <View style={{ gap: 9 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {label("Level " + lv.level)}
        {label(s.progress.xp + " / " + lv.next + " XP")}
      </View>
      <View
        style={{
          height: 5,
          backgroundColor: c.surface,
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <Animated.View
          style={[
            { height: 5, width: (lv.fraction * 100 + "%") as `${number}%` },
            fx.bar,
          ]}
        />
      </View>
    </View>
  );
  const progressLine = (
    <View style={{ gap: 9 }}>
      {levelLine}
      <Goal count={todayCount} goal={s.goal} color={c.text} />
      {label(streak.current + " day streak    ·    Best " + streak.longest)}
      {!quiet && notices.length > 0 && (
        <Pressable
          accessibilityRole="button"
          onPress={() => patch({ progress: { ...s.progress, pending: [] } })}
          style={{ padding: 12, backgroundColor: c.surface, borderRadius: 12 }}
        >
          <Text style={{ color: c.text }}>{notices.join("\n")}</Text>
          {label("Dismiss")}
        </Pressable>
      )}
    </View>
  );
  function button(
    title: string,
    action: () => void,
    on = false,
    size = 16,
    height = 52,
    disabled = false,
  ) {
    const control = (
      <Pressable
        key={title}
        accessibilityRole="button"
        accessibilityState={{ selected: on, disabled }}
        disabled={disabled}
        onPress={() => {
          if (!run) sound.play("tap");
          action();
        }}
        style={({ pressed }) => ({
          flex: 1,
          minHeight: height,
          justifyContent: "center",
          alignItems: "center",
          ...(steel ? { overflow: "hidden" as const } : {}),
          borderRadius: block ? 0 : card ? 10 : quiet ? 7 : 18,
          borderWidth: steel ? 2 : block ? 4 : 0,
          borderTopColor: steel ? "#eef8ff" : "#98816c",
          borderLeftColor: steel ? "#889bad" : "#89735f",
          borderRightColor: steel ? "#121c2c" : "#231e1a",
          borderBottomColor: steel ? "#0b131f" : "#231e1a",
          backgroundColor: card && run ? "#fff7dc" : on ? c.accent : c.surface,
          opacity: disabled ? 0.38 : pressed ? 0.68 : 1,
        })}
      >
        {steel && <Grain />}
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            maxWidth: "92%",
            fontFamily: run ? font : undefined,
            paddingHorizontal: run && font === "caveat" ? 5 : 0,
            fontWeight: quiet || (run && font) ? "400" : "600",
            fontSize: quiet ? (run ? s.small : 14) : size,
            color: card && run ? "#143f35" : on ? c.onAccent : c.text,
          }}
        >
          {title}
        </Text>
      </Pressable>
    );
    if (card && run)
      return (
        <Card
          key={title}
          tilt={Number(title) % 2 ? 1.4 : -1.4}
          reduce={s.reduce}
        >
          {control}
        </Card>
      );
    return control;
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
  const withScene =
    (!quiet || s.backdrop === "Animation") &&
    !s.reduce &&
    s.scene !== "Off" &&
    height >= (run?.course ? (s.typed ? 665 : 580) : s.typed ? 556 : 465);
  const position = s.problemPosition ?? "Center";
  const sizeLimit = s.problemSize || 0;
  const corner = !quiet && position !== "Center";
  const bottom = corner && position.startsWith("Bottom");
  const leftCorner = position.endsWith("left");
  const place = (p: NonNullable<Settings["problemPosition"]>) =>
    button(p, () => patch({ problemPosition: p }), position === p, 14, 43);
  const q = run?.current;
  const selectedSaved = s.presets.find(
    (p) =>
      p.name === s.activePreset &&
      !!p.setup.infinite === !!s.infinite &&
      p.setup.fixed === s.fixed &&
      (s.infinite ||
        (s.fixed
          ? p.setup.count === s.count
          : p.setup.seconds === s.seconds)) &&
      p.setup.negatives === s.negatives &&
      s.enabled.length === p.setup.enabled.length &&
      s.enabled.every(
        (op) =>
          p.setup.enabled.includes(op) &&
          s.ranges[op].every((n, i) => n === p.setup.ranges[op][i]),
      ),
  );
  function practiceRow(
    title: string,
    enabled: Op[],
    selected: boolean,
    action: () => void,
    saved = false,
  ) {
    const color = selected ? c.onAccent : c.text;
    return (
      <Pressable
        key={title}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected, selected }}
        accessibilityLabel={title}
        onPress={action}
        style={({ pressed }) => ({
          flexDirection: "row",
          alignItems: "center",
          minHeight: 52,
          borderRadius: block ? 0 : 14,
          backgroundColor: selected
            ? c.accent
            : pressed
              ? c.surface
              : "transparent",
          paddingHorizontal: 14,
          gap: 10,
          ...(saved ? { flex: 1 } : {}),
        })}
      >
        <View
          style={{
            height: 21,
            width: 21,
            borderRadius: 11,
            borderWidth: 1.5,
            borderColor: selected ? color : c.muted,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {selected && (
            <Text style={{ fontSize: 14, fontWeight: "700", color }}>✓</Text>
          )}
        </View>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{
            flex: 1,
            color,
            fontSize: 16,
            fontWeight: selected ? "700" : "400",
          }}
        >
          {title}
        </Text>
        <Text
          style={{
            color: selected ? color : c.muted,
            fontWeight: "600",
            fontSize: 16,
          }}
        >
          {enabled.join(" ")}
        </Text>
      </Pressable>
    );
  }
  const inputOptions = row(
    button("4 choices", () => patch({ typed: false }), !s.typed),
    button("Keypad", () => patch({ typed: true }), s.typed),
  );
  const main =
    ready &&
    !run &&
    !result &&
    !editing &&
    !setup &&
    !settingsOpen &&
    !sceneMenu &&
    !appearance &&
    !audioPanel &&
    !books &&
    !vault &&
    !advanced;
  const invalid = !valid || s.enabled.some((o) => !!issue(s, o));
  const practice = () => {
    choose(undefined);
    sheet(false);
    openSettings(false);
    configure(true);
  };
  const summary =
    (s.infinite
      ? "Infinite Run"
      : limit + (s.fixed ? " questions" : " seconds")) +
    "   ·   " +
    s.enabled.join("  ") +
    "   ·   " +
    (s.typed ? "Keypad" : "4 choices");
  const signed = run?.config.negatives && run.config.enabled.includes("−");
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: c.bg }}>
      <Backdrop visual={visual} fx={fx} />
      <StatusBar style={!quiet && c.light ? "dark" : "light"} />
      {!quiet && !s.reduce && (
        <Animated.View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: c.accent },
            flashStyle,
          ]}
        />
      )}
      <View
        style={[
          st.page,
          {
            paddingTop: Math.max(16, topEdge + 4),
            paddingBottom: Math.max(16, bottomEdge + 4),
            paddingLeft: Math.max(22, leftEdge + 4),
            paddingRight: Math.max(22, rightEdge + 4),
          },
        ]}
      >
        {!ready ? null : tab === "Stats" ? (
          <Stats
            initialPlan={planOpen}
            onStart={(skill) => {
              go("Home");
              openPlan(false);
              launch(skill ? "training" : "weekly", skill);
            }}
          />
        ) : advanced ? (
          <View style={{ flex: 1, gap: 12 }}>
            <View style={st.line}>
              <Text style={{ fontWeight: "600", color: c.text, fontSize: 22 }}>
                Advanced math
              </Text>
              <Pressable
                accessibilityRole="button"
                style={{ padding: 14 }}
                onPress={() => {
                  showAdvanced(false);
                  sheet(true);
                }}
              >
                {label("Back")}
              </Pressable>
            </View>
            {label(
              "12 questions · untimed · " + (s.typed ? "Keypad" : "4 choices"),
            )}
            <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 12 }}>
              {row(
                button(
                  "Mixed practice",
                  () => setCourse("mix"),
                  course === "mix",
                  16,
                  46,
                ),
              )}
              {Array.from({ length: Math.ceil(units.length / 2) }, (_, i) => (
                <View key={i} style={st.row}>
                  {units
                    .slice(i * 2, i * 2 + 2)
                    .map((id) =>
                      button(
                        id === "signed"
                          ? "Negatives"
                          : id === "order"
                            ? "Expressions"
                            : courseName(id),
                        () => setCourse(id),
                        course === id,
                        14,
                        48,
                      ),
                    )}
                </View>
              ))}
              <View
                style={{
                  padding: 16,
                  gap: 10,
                  borderRadius: 14,
                  backgroundColor: c.surface,
                }}
              >
                {course === "mix" ? (
                  label(
                    "Try all nine topics. Pick a topic above to see a worked example.",
                  )
                ) : (
                  <>
                    {label("Mental math tip")}
                    <Text
                      style={{ color: c.text, fontSize: 18, fontWeight: "600" }}
                    >
                      {topics[course][1]}
                    </Text>
                    <Text style={{ color: c.muted, lineHeight: 21 }}>
                      {topics[course][2]}
                    </Text>
                  </>
                )}
                {s.typed &&
                  label(
                    "Tap ✓ to submit. Equivalent fractions and exact decimals work too.",
                  )}
              </View>
            </ScrollView>
            {row(button("Start set", () => launch("advanced"), true, 18, 58))}
          </View>
        ) : vault ? (
          <Vault close={() => showVault(false)} />
        ) : sceneMenu ? (
          <SceneMenu close={() => openScenes(false)} />
        ) : appearance ? (
          <Picker close={() => openAppearance(false)} />
        ) : audioPanel ? (
          <AudioPanel
            library={tab === "Library"}
            close={() => openAudio(false)}
          />
        ) : dataOpen ? (
          <Data
            close={() => openData(false)}
            reload={(value) => {
              select(value);
              refreshCount();
              choose(undefined);
              setName("");
            }}
          />
        ) : settingsOpen ? (
          <View style={st.fill}>
            <View style={st.line}>
              <Text style={[st.title, { fontSize: 30, color: c.text }]}>
                Settings
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => openSettings(false)}
                style={{ padding: 13 }}
              >
                <Text style={{ color: c.text, fontWeight: "600" }}>Done</Text>
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={[st.stack, { paddingTop: 18 }]}>
              {row(button("Profile & data", () => openData(true)))}
              {label("Input mode")}
              {inputOptions}
              {label("After a wrong answer")}
              {row(
                button(
                  "Next question",
                  () => patch({ retryWrong: false }),
                  !s.retryWrong,
                  15,
                ),
                button(
                  "Try again",
                  () => patch({ retryWrong: true }),
                  s.retryWrong,
                  15,
                ),
              )}
              <Text style={{ color: c.muted, fontSize: 14, lineHeight: 20 }}>
                {s.retryWrong
                  ? "Keep the same question until you get it right. Each miss still counts."
                  : "Move straight to the next question after every answer."}
              </Text>
              <View style={[st.line, { marginTop: 4 }]}>
                <Text
                  style={{ color: c.text, fontWeight: "500", fontSize: 16 }}
                >
                  Discreet mode
                </Text>
                {button(
                  quiet ? "On" : "Off",
                  () => patch({ discreet: !quiet }),
                  quiet,
                  15,
                  44,
                )}
              </View>
              {!quiet && (
                <>
                  {label("Problem size")}
                  {row(
                    ...[0, 28, 18, 13].map((n, i) =>
                      button(
                        ["Auto", "28", "18", "13"][i],
                        () => patch({ problemSize: n }),
                        sizeLimit === n,
                        15,
                        44,
                      ),
                    ),
                  )}
                  {label("Problem position")}
                  {row(place("Top left"), place("Top right"))}
                  {row(place("Center"))}
                  {row(place("Bottom left"), place("Bottom right"))}
                  <Text style={{ fontSize: 14, color: c.muted }}>
                    These settings apply to the problem and your typed answer.
                    The keypad and choices stay the same size.
                  </Text>
                </>
              )}
              {quiet && (
                <>
                  {label("Text size")}
                  {row(
                    ...([10, 13, 16] as const).map((n) =>
                      button(
                        String(n),
                        () => patch({ small: n }),
                        s.small === n,
                      ),
                    ),
                  )}
                  {row(
                    ...(["Left", "Right"] as const).map((side) =>
                      button(side, () => patch({ side }), s.side === side),
                    ),
                  )}
                </>
              )}

              {label("Discreet background")}
              {row(
                ...(["Blank", "Reading", "Animation"] as const).map(
                  (backdrop) =>
                    button(
                      backdrop,
                      () =>
                        patch({
                          backdrop,
                          ...(backdrop === "Animation" && s.scene === "Off"
                            ? { scene: "Runner" }
                            : {}),
                        }),
                      s.backdrop === backdrop,
                    ),
                ),
              )}
              {label(
                s.backdrop === "Reading"
                  ? "Scroll to read or tap the passage to change books."
                  : s.backdrop === "Animation"
                    ? s.reduce
                      ? "Turn off Reduce motion below to play animations."
                      : "Uses Library → Animations · " + s.scene
                    : "Keep the space above the question empty.",
              )}
              {label("Daily goal · answers")}
              {row(
                ...[10, 25, 50, 100].map((goal) =>
                  button(String(goal), () => patch({ goal }), goal === s.goal),
                ),
              )}
              {label("Streak minimum · completed sessions per day")}
              {row(
                ...[1, 2, 3, 5].map((n) =>
                  button(String(n), () => minimum(n), s.minimum === n),
                ),
              )}
              {label("Practice type")}
              {label(summary)}
              {row(button("Edit practice", practice))}
              {label("Sound & motion")}
              {row(
                button(
                  s.reduce ? "Reduce motion · On" : "Reduce motion · Off",
                  () => patch({ reduce: !s.reduce }),
                  s.reduce,
                ),
              )}
              {row(button("Audio", () => openAudio(true)))}
              {quiet && label("Discreet mode keeps audio muted.")}
            </ScrollView>
          </View>
        ) : run && paused ? (
          <View style={st.center}>
            <Text style={{ color: c.muted }}>Paused</Text>
            {label(
              run.task || run.config.infinite
                ? "Resume this question"
                : "Resume with a fresh question · no penalty",
            )}
            <View style={{ width: "100%", gap: 10 }}>
              {row(button("Resume", togglePause, true))}
              {row(
                button("Finish early", () => {
                  pause(0);
                  if (live.current)
                    live.current = { ...live.current, end: paused };
                  finish();
                }),
              )}
            </View>
          </View>
        ) : run && q ? (
          <View style={st.fill}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginHorizontal: -6,
                gap: 4,
              }}
            >
              <View
                style={{
                  flex: 1,
                  minWidth: 0,
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 4,
                }}
              >
                <Pressable
                  accessibilityLabel="Pause"
                  accessibilityRole="button"
                  onPress={togglePause}
                  style={({ pressed }) => ({
                    width: 44,
                    height: 44,
                    borderRadius: 13,
                    backgroundColor: c.surface,
                    alignItems: "center",
                    justifyContent: "center",
                    flexDirection: "row",
                    gap: 4,
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  {[0, 1].map((k) => (
                    <View
                      key={k}
                      style={{
                        height: 16,
                        width: 4,
                        borderRadius: 1,
                        backgroundColor: c.text,
                      }}
                    />
                  ))}
                </Pressable>
                <Text
                  style={{
                    flexShrink: 1,
                    color: c.muted,
                    fontSize: 14,
                    fontWeight: "600",
                  }}
                >
                  {run.config.fixed
                    ? run.completed + 1 + " / " + run.config.count
                    : Math.floor(left / 60) +
                      ":" +
                      String(left % 60).padStart(2, "0")}
                </Text>
              </View>
              {privacy}
              <View style={{ flex: 1, minWidth: 0, alignItems: "flex-end" }}>
                {quiet ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() =>
                      patch({ side: s.side === "Left" ? "Right" : "Left" })
                    }
                    style={{ paddingVertical: 14 }}
                  >
                    {label(s.side)}
                  </Pressable>
                ) : (
                  label(
                    run.score +
                      " pts" +
                      (run.pace.multiplier > 1
                        ? " · " + run.pace.multiplier + "×"
                        : ""),
                  )
                )}
              </View>
            </View>
            {run.task &&
              label(
                run.task === "weekly"
                  ? "Weekly match"
                  : run.skill
                    ? skillName(run.skill)
                    : run.course && q.detail
                      ? courseName(q.detail.topic)
                      : run.task === "review"
                        ? "Review"
                        : run.task === "adaptive"
                          ? "Adaptive · " + (run.completed + 1) + "/20"
                          : run.logMode === "daily"
                            ? "Daily Challenge"
                            : "Daily practice",
              )}
            {run.config.infinite && (
              <Text
                style={{
                  fontSize: 12,
                  color: quiet ? c.muted : c.accent,
                  textAlign: "center",
                }}
              >
                {run.total
                  ? (run.pace.delta > 0 ? "+" : "") +
                    (run.pace.delta / 1000).toFixed(1) +
                    " s"
                  : "Infinite Run"}
              </Text>
            )}
            {quiet && (
              <Text
                style={{
                  fontSize: 12,
                  color: c.muted,
                  textAlign: s.side === "Right" ? "right" : "left",
                }}
              >
                Level {levelAt(s.progress.xp + run.points).level} ·{" "}
                {s.progress.xp + run.points} XP
              </Text>
            )}
            {bottom && withScene && (
              <View style={st.center}>
                <Scene name={s.scene} taps={taps} accent={c.accent} />
              </View>
            )}
            {quiet && s.backdrop === "Reading" && <Reading seed={0} />}
            {quiet && withScene && (
              <View style={st.center}>
                <Scene name={s.scene} taps={taps} accent={c.accent} />
              </View>
            )}
            <Animated.View
              style={[
                st.center,
                quiet
                  ? {
                      flex: s.backdrop === "Reading" || withScene ? 0 : 1,
                      alignItems: s.side === "Left" ? "flex-start" : "flex-end",
                      justifyContent: "flex-end",
                      paddingBottom: 24,
                      gap: 4,
                    }
                  : motion,
                corner && {
                  alignItems: leftCorner ? "flex-start" : "flex-end",
                  justifyContent: bottom ? "flex-end" : "flex-start",
                  paddingVertical: 12,
                  gap: 4,
                  ...(bottom && withScene ? { flex: 0 } : {}),
                },
              ]}
            >
              <Animated.Text
                numberOfLines={1}
                adjustsFontSizeToFit
                style={[
                  {
                    fontFamily: font,
                    paddingHorizontal: font === "caveat" ? 10 : 0,
                    fontSize: quiet
                      ? s.small
                      : Math.max(
                          sizeLimit ? Math.min(16, sizeLimit) : 16,
                          Math.min(
                            sizeLimit || (withScene ? 56 : 78),
                            (Math.min(560, width) - 44) /
                              ((q.detail?.prompt.length ??
                                String(q.x).length + String(q.y).length + 3) *
                                (font === "press-start-2p" ? 1.1 : 0.65)),
                          ),
                        ),
                    letterSpacing:
                      quiet || font || sizeLimit || q.detail ? 0 : -3,
                    fontWeight: quiet || font ? "400" : "600",
                    maxWidth: "100%",
                  },
                  fx.number,
                ]}
              >
                {q.detail?.prompt ?? q.x + " " + q.op + " " + q.y}
              </Animated.Text>
              {s.typed && (
                <Text
                  adjustsFontSizeToFit
                  numberOfLines={1}
                  style={{
                    fontFamily: font,
                    paddingHorizontal: font === "caveat" ? 10 : 0,
                    color: c.accent,
                    fontSize: quiet ? s.small : Math.min(40, sizeLimit || 40),
                  }}
                >
                  {run.input || (q.detail ? "_  ✓" : "_")}
                </Text>
              )}
            </Animated.View>
            {!!run.lastMiss && (
              <Text
                accessibilityLiveRegion="polite"
                style={{
                  fontSize: quiet || sizeLimit ? 12 : 14,
                  color: c.wrong,
                  textAlign: corner
                    ? leftCorner
                      ? "left"
                      : "right"
                    : quiet
                      ? s.side === "Left"
                        ? "left"
                        : "right"
                      : "center",
                  paddingBottom: 5,
                }}
              >
                {run.lastMiss} · Try again
              </Text>
            )}
            {withScene && !quiet && !bottom && (
              <Scene name={s.scene} taps={taps} accent={c.accent} />
            )}
            <View style={{ gap: 10 }}>
              {(q.detail
                ? s.typed
                  ? [
                      ["1", "2", "3", "⌫"],
                      ["4", "5", "6", "±"],
                      ["7", "8", "9", "/"],
                      [".", "0", "✓"],
                    ]
                  : [q.detail.labels.slice(0, 2), q.detail.labels.slice(2)]
                : s.typed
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
                        k === "✓",
                        q.detail ? (s.typed ? 23 : 24) : s.typed ? 28 : 36,
                        quiet ? 54 : s.typed ? (height < 665 ? 49 : 62) : 96,
                        !!(k === "✓" && parseAnswer(run.input) === null),
                      )
                    ) : (
                      <View key="gap" style={st.fill} />
                    ),
                  )}
                </View>
              ))}
            </View>
          </View>
        ) : result ? (
          <View style={st.fill}>
            <View style={st.line}>
              {label(quiet ? "Summary" : "Session complete")}
              {privacy}
            </View>
            <ScrollView contentContainerStyle={{ gap: 12, paddingTop: 36 }}>
              {!quiet && (
                <Text
                  style={{ color: c.accent, fontSize: 54, fontWeight: "600" }}
                >
                  {result.score} pts
                </Text>
              )}
              <Text
                style={{
                  color: quiet ? c.muted : c.text,
                  fontSize: quiet ? 13 : 16,
                }}
              >
                {quiet ? reward.split("   ·   ")[0] : reward}
              </Text>
              {progressLine}
              {!!result.feedback && label(result.feedback)}
              {!result.skill &&
                result.course &&
                label(
                  courseName(result.course) +
                    " · " +
                    result.completed +
                    " / 12",
                )}
              {result.config.infinite &&
                label(
                  "Survived " +
                    clockText(result.elapsed / 1000) +
                    "  ·  Best " +
                    clockText(s.progress.longestRun || 0),
                )}
              {[
                [
                  result.config.retryWrong
                    ? "Attempts"
                    : quiet
                      ? "Total"
                      : "Answered",
                  String(result.total),
                ],
                ["Correct", String(result.correct)],
                ["Missed", String(result.total - result.correct)],
                [
                  "Accuracy",
                  result.total
                    ? Math.round(metrics(result).accuracy * 100) + "%"
                    : "—",
                ],
                [
                  "Average time",
                  result.total
                    ? (metrics(result).average / 1000).toFixed(2) + " s"
                    : "—",
                ],
                ["Duration", (result.elapsed / 1000).toFixed(1) + " s"],
              ].map(([k, v]) => (
                <View style={st.line} key={k}>
                  {label(k)}
                  <Text
                    style={{ color: c.text, fontSize: quiet ? s.small : 20 }}
                  >
                    {v}
                  </Text>
                </View>
              ))}
              {result.mistakes.length > 0 && label("Worked solutions")}
              {result.mistakes.map((item, i) => (
                <View
                  key={i}
                  style={{
                    backgroundColor: c.surface,
                    borderRadius: 12,
                    padding: 14,
                    gap: 8,
                  }}
                >
                  <Text style={{ color: c.text, fontWeight: "600" }}>
                    {item.prompt + "  →  " + item.solution}
                  </Text>
                  {label(item.why)}
                </View>
              ))}
            </ScrollView>
            {(result.skill || result.task === "weekly") &&
              row(
                button(
                  "Training plan",
                  () => {
                    showResult(null);
                    openPlan(true);
                    go("Stats");
                  },
                  false,
                  15,
                  44,
                ),
              )}
            {!result.skill &&
              result.course &&
              row(
                button(
                  "Change topic",
                  () => {
                    showResult(null);
                    showAdvanced(true);
                  },
                  false,
                  15,
                  44,
                ),
              )}
            {row(
              button("Home", () => showResult(null)),
              result.task === "review" && !review?.active.length
                ? button(
                    "Practice",
                    () => {
                      choose(undefined);
                      showResult(null);
                    },
                    true,
                  )
                : button(
                    "Again",
                    () => launch(result.task, result.skill),
                    true,
                  ),
            )}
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
        ) : books ? (
          <ScrollView contentContainerStyle={st.stack}>
            {row(button("‹ Library", () => showBooks(false)))}
            {label("Reading · for discreet mode")}
            <Library
              c={c}
              rows={pages.map(([title, author], book) => [
                title,
                author + ((s.book ?? 0) === book ? "   ✓" : ""),
                () => {
                  patch({ book, backdrop: "Reading" });
                  showBooks(false);
                },
              ])}
            />
            {label(
              "Choosing a passage sets your discreet background to Reading.",
            )}
          </ScrollView>
        ) : tab === "Library" ? (
          <ScrollView
            contentContainerStyle={{ paddingTop: 10, paddingBottom: 20 }}
          >
            <Text
              style={{
                color: c.text,
                fontSize: quiet ? 19 : 30,
                fontWeight: "600",
                marginBottom: 16,
              }}
            >
              Library
            </Text>
            <Library
              c={c}
              rows={[
                [
                  "Rewards",
                  collection(s.progress).boxes +
                    (collection(s.progress).boxes === 1
                      ? " box · "
                      : " boxes · ") +
                    collection(s.progress).badges.length +
                    (collection(s.progress).badges.length === 1
                      ? " achievement"
                      : " achievements"),
                  () => showVault(true),
                ],
                [
                  "Themes & fonts",
                  s.theme + "   ·   " + s.font,
                  () => openAppearance(true),
                ],
                ["Animations", s.scene, () => openScenes(true)],
                [
                  "Music & sounds",
                  packs[s.audio.pack].name,
                  () => openAudio(true),
                ],
                ["Reading", pages[s.book ?? 0][0], () => showBooks(true)],
              ]}
            />
            {label("Infinite Run · survival badges")}
            {milestones.map((m) => (
              <View key={m} style={st.line}>
                {label(clockText(m))}
                {label(
                  (s.progress.longestRun || 0) >= m ? "Earned ✓" : "50 XP",
                )}
              </View>
            ))}
            {!!notices.length && (
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  patch({ progress: { ...s.progress, pending: [] } })
                }
                style={{ paddingVertical: 18, gap: 10 }}
              >
                {label(notices.join("\n"))}
                {label("Dismiss")}
              </Pressable>
            )}
          </ScrollView>
        ) : !setup ? (
          <View
            style={{ flex: 1 }}
            accessibilityElementsHidden={choosing}
            importantForAccessibility={
              choosing ? "no-hide-descendants" : "auto"
            }
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: height < 620 ? 6 : 18,
              }}
            >
              <Text
                style={{
                  color: c.text,
                  fontSize: quiet ? 21 : 34,
                  fontWeight: quiet ? "500" : "700",
                  letterSpacing: quiet ? 0 : -1.6,
                }}
              >
                {quiet ? "Notes" : "numgen"}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Settings"
                onPress={() => openSettings(true)}
                style={({ pressed }) => ({
                  height: 48,
                  width: 48,
                  marginRight: -10,
                  alignItems: "center",
                  justifyContent: "center",
                  opacity: pressed ? 0.5 : 1,
                })}
              >
                <Icon name="Settings" color={c.text} />
              </Pressable>
            </View>
            {levelLine}
            {quiet && s.backdrop === "Reading" && !choosing ? (
              <Reading seed={0} />
            ) : (
              <View
                style={{
                  flex: 1,
                  justifyContent: "center",
                  alignItems: "center",
                  overflow: "hidden",
                }}
              >
                {!choosing &&
                height > 465 &&
                (!quiet || s.backdrop === "Animation") &&
                !s.reduce &&
                s.scene !== "Off" ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Play animation"
                    onPress={() => tap((n) => n + 1)}
                  >
                    <Scene name={s.scene} taps={taps} accent={c.accent} />
                  </Pressable>
                ) : !quiet && !choosing && height > 465 ? (
                  <View
                    accessible={false}
                    style={{
                      alignItems: "center",
                      gap: 10,
                      transform: [{ rotate: "-9deg" }],
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 58,
                        fontWeight: "700",
                        letterSpacing: 6,
                        color: c.accent,
                      }}
                    >
                      + ×
                    </Text>
                    <View
                      style={{
                        width: 78,
                        height: 28,
                        borderBottomLeftRadius: 38,
                        borderBottomRightRadius: 38,
                        backgroundColor: c.accent,
                      }}
                    />
                  </View>
                ) : null}
              </View>
            )}
            {invalid && label("Use the sliders to adjust your practice.")}
            <View style={{ gap: 9, marginBottom: 10 }}>
              <View
                accessibilityRole="tablist"
                style={{
                  backgroundColor: c.surface,
                  borderRadius: 15,
                  padding: 4,
                  flexDirection: "row",
                }}
                onTouchStart={(e) => {
                  dragged.current = false;
                  finger.current =
                    e.nativeEvent.touches?.[0]?.pageX ?? e.nativeEvent.pageX;
                }}
                onTouchEnd={(e) => {
                  const dx =
                    (e.nativeEvent.changedTouches?.[0]?.pageX ??
                      e.nativeEvent.pageX) - finger.current;
                  dragged.current = Math.abs(dx) > 32;
                  if (Math.abs(dx) > 32)
                    choose(
                      modes[
                        Math.max(
                          0,
                          Math.min(
                            modes.length - 1,
                            modes.indexOf(choice) + (dx < 0 ? 1 : -1),
                          ),
                        )
                      ],
                    );
                }}
              >
                {modes.map((item, i) => (
                  <Pressable
                    key={i}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: choice === item }}
                    onPress={() => {
                      if (!dragged.current) choose(item);
                      dragged.current = false;
                    }}
                    style={{
                      flex: 1,
                      minHeight: 44,
                      borderRadius: 12,
                      backgroundColor:
                        item === choice ? c.accent : "transparent",
                      justifyContent: "center",
                      alignItems: "center",
                    }}
                  >
                    <Text
                      style={{
                        fontSize: width < 360 ? 12 : 14,
                        fontWeight: item === choice ? "700" : "500",
                        color: item === choice ? c.onAccent : c.text,
                      }}
                    >
                      {["Practice", "Daily", "Adaptive", "Review"][i]}
                    </Text>
                  </Pressable>
                ))}
              </View>
              {choice && (
                <Text
                  style={{ textAlign: "center", color: c.muted, fontSize: 13 }}
                >
                  {choice === "review"
                    ? review?.active.length
                      ? "10 untimed · " +
                        (quiet ? "personal review" : review.active[0].key)
                      : review?.count
                        ? "No missed or slow facts left to review."
                        : "Answer a few questions in Practice first."
                    : choice === "daily"
                      ? played
                        ? "Completed today · practice replay"
                        : "20 mixed questions · +50 XP once today"
                      : "20 timed questions · " +
                        s.enabled.join("  ") +
                        " · tailored to you"}
                </Text>
              )}
            </View>
            <Split
              title={
                choice === "review"
                  ? review?.active.length
                    ? "Start review"
                    : "Back to practice"
                  : choice === "daily"
                    ? played
                      ? "Replay daily"
                      : "Start daily"
                    : choice === "adaptive"
                      ? "Start adaptive"
                      : undefined
              }
              c={c}
              quiet={quiet}
              start={() =>
                choice === "review" && !review?.active.length
                  ? choose(undefined)
                  : launch(choice)
              }
              change={() => sheet(true)}
              disabled={!choice && invalid}
            />
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-around",
                paddingVertical: height < 620 ? 6 : 16,
              }}
            >
              <View style={{ gap: 2 }}>
                {label(streak.current + " day streak")}
                <Text style={{ color: c.muted, fontSize: 12 }}>
                  Best {streak.longest}
                </Text>
              </View>
              <Goal count={todayCount} goal={s.goal} color={c.text} />
            </View>
          </View>
        ) : (
          <>
            <ScrollView
              key="setup"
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
                <Text
                  style={
                    quiet
                      ? { fontSize: 16, color: c.text }
                      : [st.title, { color: c.text }]
                  }
                >
                  Practice type
                </Text>
                {privacy}
              </View>
              {row(
                button(
                  "Timed",
                  () => select({ fixed: false, infinite: false }),
                  !s.fixed && !s.infinite,
                  14,
                ),
                button(
                  "Questions",
                  () => select({ fixed: true, infinite: false }),
                  s.fixed,
                  14,
                ),
              )}
              {row(
                button(
                  "Infinite Run",
                  () => select({ infinite: true, fixed: false }),
                  !!s.infinite,
                ),
              )}
              {s.infinite ? (
                <Text style={{ color: c.muted, lineHeight: 21 }}>
                  Start with 30 seconds. Solve to earn time, up to 60 seconds.
                  Misses cost 1.5 seconds. Every five correct in a row raises
                  your multiplier, up to 4×. Difficulty adapts within your
                  ranges.
                </Text>
              ) : (
                <>
                  {label(s.fixed ? "Question count" : "Duration")}
                  {row(
                    ...options.map((n) =>
                      button(
                        String(n) + (s.fixed ? "" : "s"),
                        () => {
                          patch(s.fixed ? { count: n } : { seconds: n });
                          setCustom(false);
                        },
                        !custom && limit === n,
                      ),
                    ),
                    button(
                      "Custom",
                      () => {
                        setCustom(true);
                        setDuration(String(limit));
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
                        placeholder={s.fixed ? "Count" : "Seconds"}
                        placeholderTextColor={c.muted}
                        accessibilityLabel={s.fixed ? "Count" : "Seconds"}
                        onChangeText={(v) => {
                          const n = v.replace(/\D/g, "");
                          setDuration(n);
                          if (+n > 0)
                            patch(s.fixed ? { count: +n } : { seconds: +n });
                        }}
                      />,
                      label(s.fixed ? "questions" : "sec"),
                    )}
                </>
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
              {label("Input mode")}
              {inputOptions}
              {label("Save this combination")}
              <TextInput
                value={name}
                onChangeText={setName}
                placeholder="Practice type name"
                placeholderTextColor={c.muted}
                maxLength={32}
                style={[field, { flex: undefined }]}
              />
              {row(
                button(
                  "Save practice type",
                  savePreset,
                  false,
                  16,
                  50,
                  !valid ||
                    !name.trim() ||
                    s.presets.some((p) => p.name === name.trim()),
                ),
              )}
              {s.presets.some((p) => p.name === name.trim()) &&
                label("Choose a different name.")}
            </ScrollView>
            <View style={{ paddingTop: 12 }}>
              {setup && (
                <Pressable
                  accessibilityRole="button"
                  style={st.line}
                  onPress={() => {
                    select({});
                    configure(false);
                  }}
                >
                  {label("‹  Home")}
                </Pressable>
              )}
              {row(
                button(
                  quiet ? "Start" : "Start practice   →",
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
        {main && !choosing && <Tabs c={c} active={tab} go={go} quiet={quiet} />}
        {choosing && (
          <View
            accessibilityViewIsModal
            style={{
              position: "absolute",
              left: 0,
              right: 0,
              top: 0,
              bottom: 0,
              backgroundColor: "rgba(0,0,0,.6)",
              justifyContent: "flex-end",
            }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss practice options"
              style={{ flex: 1 }}
              onPress={() => sheet(false)}
            />
            <View
              style={{
                height: "85%",
                backgroundColor: c.bg,
                borderTopLeftRadius: 26,
                borderTopRightRadius: 26,
                borderWidth: 1,
                borderColor: c.surface,
                padding: 18,
                gap: 12,
              }}
            >
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                  alignItems: "center",
                }}
              >
                <Text
                  style={{ fontWeight: "600", color: c.text, fontSize: 23 }}
                >
                  Practice type
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Close practice options"
                  style={{ padding: 11 }}
                  onPress={() => sheet(false)}
                >
                  <Icon name="Close" color={c.text} />
                </Pressable>
              </View>
              {label(summary)}
              <ScrollView
                style={{ flexShrink: 1 }}
                contentContainerStyle={{ gap: 10, paddingVertical: 8 }}
              >
                {row(
                  button(
                    "Advanced math",
                    () => {
                      sheet(false);
                      showAdvanced(true);
                    },
                    false,
                    16,
                    48,
                  ),
                )}
                {label("Saved practice types")}
                {!s.presets.length && (
                  <Text style={{ color: c.muted, fontSize: 14 }}>
                    Use Edit practice to save your first preset.
                  </Text>
                )}
                {s.presets.map((p) => (
                  <View key={p.name} style={st.row}>
                    {practiceRow(
                      p.name,
                      p.setup.enabled,
                      selectedSaved === p,
                      () => {
                        sheet(false);
                        select({
                          ...p.setup,
                          infinite: !!p.setup.infinite,
                          typed: s.typed,
                          activePreset: p.name,
                        });
                      },
                      true,
                    )}
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={"Remove " + p.name}
                      style={st.line}
                      onPress={() =>
                        patch({
                          presets: s.presets.filter((x) => x !== p),
                          activePreset:
                            s.activePreset === p.name ? "" : s.activePreset,
                        })
                      }
                    >
                      {label("Remove")}
                    </Pressable>
                  </View>
                ))}

                {label("Quick presets")}
                <View style={{ gap: 4 }}>
                  {quick.map(([title, enabled]) =>
                    practiceRow(
                      title,
                      enabled,
                      !selectedSaved &&
                        enabled.length === s.enabled.length &&
                        enabled.every((op) => s.enabled.includes(op)),
                      () => {
                        select({ enabled, activePreset: "" });
                        sheet(false);
                      },
                    ),
                  )}
                </View>
              </ScrollView>
              {row(button("Edit practice", practice, true, 16, 52))}
            </View>
          </View>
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
