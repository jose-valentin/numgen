import React, { useMemo, useState } from "react";
import { View, Text, Pressable, ScrollView } from "react-native";
import Svg, { Circle } from "react-native-svg";
import { useSQLiteContext } from "expo-sqlite";
import { useGame, themes } from "../store";
import {
  queries,
  Answer,
  Round,
  summary,
  compare,
  fact,
  group,
} from "../core/history";
import { ops } from "../core/game";
import { dayNumber, streaks } from "../core/progress";

const seq = (n: number) => Array.from({ length: n }, (_, i) => i);
const date = (day: number) => new Date(day * 86400000);
const short = (d: number) =>
  date(d).toLocaleDateString("en-US", {
    timeZone: "UTC",
    month: "short",
    day: "numeric",
  });
const time = (ms: number) => (ms / 1000).toFixed(2) + " s";
const describe = (a: Answer[]) => {
  const s = summary(a);
  return s.n
    ? s.n + " answered  ·  " + s.accuracy + "%  ·  " + time(s.ms)
    : "No answers";
};
const names = ["Addition", "Subtraction", "Multiplication", "Division"];
export function Goal({
  count,
  goal,
  color,
}: {
  count: number;
  goal: number;
  color: string;
}) {
  const length = 2 * Math.PI * 13;
  return (
    <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
      <Svg width={32} height={32} viewBox="0 0 32 32">
        <Circle
          cx={16}
          cy={16}
          r={13}
          fill="none"
          stroke={color}
          opacity={0.18}
          strokeWidth={3}
        />
        <Circle
          cx={16}
          cy={16}
          r={13}
          fill="none"
          stroke={color}
          strokeWidth={3}
          transform="rotate(-90 16 16)"
          strokeDasharray={length + " " + length}
          strokeDashoffset={length * (1 - Math.min(1, count / goal))}
        />
      </Svg>
      <Text style={{ color, fontWeight: "600" }}>
        {count} / {goal} today{count >= goal ? "  ✓" : ""}
      </Text>
    </View>
  );
}
import { clockText } from "../core/infinite";
import { analyze, type Attempt } from "../core/review";
import { units, title as courseName, type Course } from "../core/advanced";
import { training, skillName, monday, type Skill } from "../core/training";
export function Stats({
  initialPlan,
  onStart,
}: {
  initialPlan: boolean;
  onStart: (skill?: Skill) => void;
}) {
  const db = useSQLiteContext(),
    s = useGame().settings,
    c = themes[s.discreet ? "Ink" : s.theme];
  const [page, set] = useState(initialPlan ? "Plan" : "Overview"),
    [size, period] = useState(7),
    [cell, pick] = useState(""),
    [speed, toggle] = useState(false);
  const today = dayNumber(Date.now()),
    [day, select] = useState(today);
  const answers = useMemo(
    () => db.getAllSync<Attempt>(queries.all_questions),
    [db],
  );
  const coach = useMemo(() => training(answers, today), [answers, today]);
  const report = useMemo(() => analyze(answers), [answers]);
  const rounds = useMemo(() => db.getAllSync<Round>(queries.sessions), [db]);
  const byDay = useMemo(
    () => group(answers, (q) => String(dayNumber(q.timestamp))),
    [answers],
  );
  const facts = useMemo(() => group(answers, fact), [answers]);
  const ranked = useMemo(
    () => Array.from(facts, ([key, a]) => ({ key, ...summary(a) })),
    [facts],
  );
  const missed = [...ranked]
    .filter((x) => x.miss)
    .sort((a, b) => b.miss - a.miss)
    .slice(0, 5);
  const slow = [...ranked].sort((a, b) => b.ms - a.ms).slice(0, 5);
  const streak = streaks(s.progress.days, today);
  const title = (v: string) => (
    <Text
      style={{ color: c.text, fontSize: 19, fontWeight: "600", marginTop: 10 }}
    >
      {v}
    </Text>
  );
  const note = (v: string) => (
    <Text style={{ color: c.muted, fontSize: 14, lineHeight: 21 }}>{v}</Text>
  );
  const line = (a: string, b: string) => (
    <View
      key={a}
      style={{
        flexDirection: "row",
        gap: 6,
        justifyContent: "space-between",
        paddingVertical: 4,
      }}
    >
      <Text style={{ flexShrink: 1, color: c.text }}>{a}</Text>
      <Text style={{ color: c.muted }}>{b}</Text>
    </View>
  );
  const btn = (v: string, press: () => void, on = false) => (
    <Pressable
      key={v}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={press}
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        minHeight: 44,
        backgroundColor: on ? c.accent : c.surface,
        borderRadius: 12,
      }}
    >
      <Text
        style={{
          fontSize: 14,
          color: on ? c.onAccent : c.text,
          fontWeight: "600",
        }}
      >
        {v}
      </Text>
    </Pressable>
  );
  const row = (...kids: React.ReactNode[]) => (
    <View style={{ flexDirection: "row", gap: 6 }}>{kids}</View>
  );
  function change(a: Answer[], label: string) {
    const [now, old] = compare(a, today, size);
    const delta = now.accuracy - old.accuracy;
    const diff = old.ms ? Math.round((100 * (old.ms - now.ms)) / old.ms) : 0;
    return (
      <View
        key={label}
        style={{
          padding: 15,
          borderRadius: 16,
          backgroundColor: c.surface,
          gap: 5,
        }}
      >
        <Text style={{ color: c.text, fontSize: 17, fontWeight: "600" }}>
          {label}
        </Text>
        {line(
          "Last " + size + " days",
          now.n
            ? now.accuracy +
                "%  ·  " +
                time(now.ms) +
                "  ·  " +
                now.n +
                " tries"
            : "—",
        )}
        {line(
          "Previous " + size,
          old.n
            ? old.accuracy +
                "%  ·  " +
                time(old.ms) +
                "  ·  " +
                old.n +
                " tries"
            : "—",
        )}
        {note(
          now.n && old.n
            ? (diff
                ? "Answers took " +
                  Math.abs(diff) +
                  "% " +
                  (diff > 0 ? "less" : "more") +
                  " time. "
                : "Average time held steady. ") +
                (delta
                  ? "Accuracy " +
                    (delta > 0 ? "rose " : "fell ") +
                    Math.abs(delta) +
                    " percentage point" +
                    (Math.abs(delta) === 1 ? "" : "s") +
                    "."
                  : "Accuracy held steady.")
            : "Practice in both periods to see a comparison.",
        )}
      </View>
    );
  }
  const days = seq(size).map((i) => today - i),
    get = (d: number) => byDay.get(String(d)) || [];
  const peak = Math.max(1, ...days.map((d) => get(d).length));
  function calendar() {
    const y = date(day).getUTCFullYear(),
      m = date(day).getUTCMonth(),
      first = Date.UTC(y, m, 1) / 86400000,
      end = Date.UTC(y, m + 1, 1) / 86400000,
      offset = date(first).getUTCDay();
    const sessions = rounds.filter((r) => dayNumber(r.started) === day);
    const max = Math.max(
      1,
      ...seq(end - first).map((i) => get(first + i).length),
    );
    return (
      <>
        {row(
          btn("‹", () => select(first - 1)),
          <Text
            key="month"
            style={{
              color: c.text,
              alignSelf: "center",
              fontWeight: "600",
              fontSize: 17,
            }}
          >
            {date(day).toLocaleDateString("en-US", {
              timeZone: "UTC",
              month: "long",
              year: "numeric",
            })}
          </Text>,
          btn("›", () => select(end)),
        )}
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {Array.from("SMTWTFS").map((l, i) => (
            <Text
              key={"w" + i}
              style={{
                width: "14.28%",
                textAlign: "center",
                color: c.muted,
                paddingBottom: 10,
              }}
            >
              {l}
            </Text>
          ))}
          {seq(offset + end - first).map((i) => {
            const d = first + i - offset,
              n = get(d).length;
            return i < offset ? (
              <View key={i} style={{ width: "14.28%" }} />
            ) : (
              <Pressable
                key={i}
                accessibilityRole="button"
                accessibilityLabel={short(d) + ", " + n + " answers"}
                onPress={() => select(d)}
                style={{ width: "14.28%", aspectRatio: 1, padding: 2 }}
              >
                <View
                  style={{
                    flex: 1,
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 10,
                    backgroundColor: c.surface,
                    borderWidth: day === d ? 2 : 0,
                    borderColor: c.accent,
                  }}
                >
                  <View
                    style={{
                      position: "absolute",
                      width: "100%",
                      height: "100%",
                      borderRadius: 8,
                      backgroundColor: "#27ad91",
                      opacity: n ? 0.18 + (0.55 * n) / max : 0,
                    }}
                  />
                  <Text
                    style={{
                      color: c.text,
                      fontWeight: today === d ? "800" : "400",
                    }}
                  >
                    {i - offset + 1}
                  </Text>
                  {s.progress.days.includes(d) && (
                    <View
                      style={{
                        position: "absolute",
                        bottom: 3,
                        width: 4,
                        height: 4,
                        borderRadius: 2,
                        backgroundColor: c.text,
                      }}
                    />
                  )}
                </View>
              </Pressable>
            );
          })}
        </View>
        {note("Deeper green means more answers. A dot marks a streak day.")}
        {line("Current streak", streak.current + " days")}
        {line("Longest streak", streak.longest + " days")}
        {title(short(day))}
        {note(describe(get(day)))}
        {!sessions.length && note("No sessions started this day.")}
        {sessions.map((r) => (
          <View
            key={r.started}
            style={{
              backgroundColor: c.surface,
              padding: 14,
              borderRadius: 12,
            }}
          >
            {line(
              new Date(r.started).toLocaleTimeString([], {
                hour: "2-digit",
                minute: "2-digit",
              }) +
                " · " +
                r.mode,
              JSON.parse(r.settings).status === "complete"
                ? Math.round(r.duration_ms / 1000) + " s"
                : "Incomplete",
            )}
            {note(
              r.score +
                " points  ·  " +
                r.xp +
                " XP  ·  " +
                (JSON.parse(r.settings).enabled || []).join(" "),
            )}
          </View>
        ))}
        {btn("Today", () => select(today))}
      </>
    );
  }
  function heatmap() {
    const keys = seq(144).map(
      (i) => 1 + Math.floor(i / 12) + " × " + ((i % 12) + 1),
    );
    const max = Math.max(1, ...keys.map((k) => summary(facts.get(k) || []).ms));
    const square = (k: string, i: number) => {
      const a = summary(facts.get(k) || []),
        v = speed ? 1 - a.ms / max : a.accuracy / 100;
      return (
        <Pressable
          key={k}
          accessibilityLabel={k}
          accessibilityRole="button"
          onPress={() => pick(k)}
          style={{ flex: 1, aspectRatio: 1, padding: 1 }}
        >
          <View
            style={{
              flex: 1,
              borderRadius: 4,
              borderWidth: k === cell ? 2 : 0,
              borderColor: c.text,
              backgroundColor: !a.n
                ? c.surface
                : v >= 0.85
                  ? "#229d83"
                  : v >= 0.55
                    ? "#83bc98"
                    : v >= 0.3
                      ? "#efb55c"
                      : "#db705e",
            }}
          />
        </Pressable>
      );
    };
    const axis = (n: number) => (
      <Text
        key={n}
        style={{
          flex: 1,
          textAlign: "center",
          alignSelf: "center",
          color: c.muted,
          fontSize: 11,
        }}
      >
        {n || "×"}
      </Text>
    );
    return (
      <>
        {title("Personal review")}
        {note(
          "Misses and unusually slow answers from your last 12 tries per skill. Speed is compared with similar problems using the same input method.",
        )}
        {!report.active.length && note("Nothing due for review.")}
        {report.active.slice(0, 6).map((t) => (
          <View
            key={t.key}
            style={{
              backgroundColor: c.surface,
              borderRadius: 12,
              padding: 12,
              gap: 4,
            }}
          >
            {line(t.key, t.clean + "/" + t.need + " clean")}
            {note(
              t.misses + " missed · " + t.slow + " slow · " + t.n + " tries",
            )}
            {t.change !== null &&
              note(
                t.change < 0
                  ? "Improving over the last 3 tries"
                  : t.change > 0
                    ? "More slips in the last 3 tries"
                    : "Steady over the last 3 tries",
              )}
          </View>
        ))}
        {note(
          "Open Review on Home. Three clean answers retire a fact, five retire a pattern.",
        )}
        {!!report.mastered.length &&
          note(
            "Mastered recently · " +
              report.mastered
                .slice(0, 4)
                .map((t) => t.key)
                .join(", "),
          )}
        {title("Multiplication · 1–12")}
        {row(
          btn("Accuracy", () => toggle(false), !speed),
          btn("Speed", () => toggle(true), speed),
        )}
        <View>
          <View style={{ flexDirection: "row" }}>{seq(13).map(axis)}</View>
          {seq(12).map((i) => (
            <View key={i} style={{ flexDirection: "row" }}>
              {axis(i + 1)}
              {keys.slice(i * 12, i * 12 + 12).map(square)}
            </View>
          ))}
        </View>
        {note(
          speed
            ? "Green is faster, red is slower relative to your slowest fact."
            : "Green is more accurate, red is less accurate.",
        )}
        {note(
          cell
            ? cell + "  ·  " + describe(facts.get(cell) || [])
            : "Tap a square for details. Unplayed facts are blank.",
        )}
        {title("Most missed")}
        {!missed.length && note("No misses yet.")}
        {missed.map((a) => line(a.key, a.miss + " of " + a.n + " missed"))}
        {title("Slowest facts")}
        {slow.map((a) => line(a.key, time(a.ms) + "  ·  " + a.n + " tries"))}
      </>
    );
  }
  function plan() {
    const { current, previous, skills, plan } = coach;
    const start = monday(today);
    const best = rounds
      .filter(
        (r) =>
          r.mode === "weekly-" + start &&
          JSON.parse(r.settings).status === "complete" &&
          JSON.parse(r.settings).typed === s.typed,
      )
      .map((r) => r.score);
    const completed = skills.filter((v) => v.today >= 12).length;
    return (
      <>
        {title("Today’s training")}
        {note(
          completed >= 3
            ? "Daily plan complete. Try an extra set below."
            : completed + " / 3 skills practiced · 12 answers each",
        )}
        {plan.slice(0, Math.max(1, 3 - completed)).map((v) => (
          <View key={v.id} style={{ gap: 5 }}>
            {row(
              btn(
                "Practice " + skillName(v.id),
                () => onStart(v.id),
                v === plan[0],
              ),
            )}
            {note(
              (v.n < 10
                ? "Build a baseline"
                : v.accuracy + "% correct · " + v.rank) +
                " · " +
                v.today +
                "/12 today",
            )}
          </View>
        ))}
        {title("Weekly report")}
        {note(
          short(today - 6) +
            " – " +
            short(today) +
            " compared with the previous 7 days",
        )}
        {line("Answers", current.n + " vs " + previous.n)}
        {line("Active days", current.days + " vs " + previous.days)}
        {line(
          "Accuracy",
          (current.n ? current.accuracy + "%" : "—") +
            " vs " +
            (previous.n ? previous.accuracy + "%" : "—"),
        )}
        {line(
          "Average time",
          (current.n ? time(current.ms) : "—") +
            " vs " +
            (previous.n ? time(previous.ms) : "—"),
        )}
        {current.n >= 10 &&
          previous.n >= 10 &&
          note(
            current.accuracy === previous.accuracy
              ? "Accuracy held steady."
              : "Accuracy " +
                  (current.accuracy > previous.accuracy ? "rose" : "fell") +
                  " by " +
                  Math.abs(current.accuracy - previous.accuracy) +
                  " percentage points.",
          )}
        {title("Weekly match")}
        {note(
          short(start) +
            " – " +
            short(start + 6) +
            " · " +
            (s.typed ? "Keypad" : "Choices") +
            (best.length ? " · Best " + Math.max(...best) + " pts" : ""),
        )}
        {note(
          "Everyone gets the same 20 questions until Monday. Compare points with a friend using the same input mode. Scores stay on this device.",
        )}
        {row(btn("Start weekly match", () => onStart()))}
        {title("Skill ranks")}
        {note(
          "Last 40 attempts per skill. Ranks start at 10 answers. Steady needs 70%, Strong needs 85% over 20 answers and Expert needs 95% over 30.",
        )}
        {skills.map((v) => (
          <Pressable
            key={v.id}
            accessibilityRole="button"
            accessibilityLabel={"Train " + skillName(v.id)}
            onPress={() => onStart(v.id)}
            style={{
              padding: 12,
              borderRadius: 12,
              backgroundColor: c.surface,
            }}
          >
            {line(skillName(v.id), v.rank + "  ›")}
            {note(
              v.n
                ? v.n + " tries · " + v.accuracy + "% · " + time(v.ms)
                : "Start a set",
            )}
          </Pressable>
        ))}
      </>
    );
  }
  return (
    <View style={{ flex: 1, gap: 10 }}>
      <Text
        style={{
          color: c.text,
          fontSize: s.discreet ? 19 : 30,
          fontWeight: "600",
          paddingVertical: 10,
        }}
      >
        Stats
      </Text>
      {row(
        ...["Overview", "Trends", "Facts", "Calendar"].map((v) =>
          btn(v, () => set(v), page === v),
        ),
      )}
      {row(btn("Training plan", () => set("Plan"), page === "Plan"))}
      <ScrollView
        key={page}
        contentContainerStyle={{ gap: 12, paddingBottom: 30 }}
      >
        {page === "Plan" ? (
          plan()
        ) : page === "Calendar" ? (
          calendar()
        ) : (
          <>
            {!answers.length &&
              note("Answer a question to start your history.")}
            {page === "Facts" ? (
              heatmap()
            ) : (
              <>
                {row(
                  ...[7, 30].map((n) =>
                    btn(n + " days", () => period(n), size === n),
                  ),
                )}
                {change(answers, "All operations")}
                {page === "Trends" ? (
                  <>
                    {ops.map((op, i) =>
                      change(
                        answers.filter((q) => q.operation === op),
                        names[i],
                      ),
                    )}
                    {units.map((id) => {
                      const list = answers.filter((q) =>
                        q.operation.startsWith("math:" + id + ":"),
                      );
                      return list.length ? change(list, courseName(id)) : null;
                    })}
                  </>
                ) : (
                  <>
                    {missed.length > 0 &&
                      note(
                        "Most missed across all practice · " +
                          missed
                            .slice(0, 3)
                            .map((v) => v.key)
                            .join(", "),
                      )}
                    {title("Daily practice")}
                    {note("Answers   ·   Accuracy   ·   Average time")}
                    {days.map((d) => {
                      const a = get(d);
                      return (
                        <View key={d}>
                          {line(short(d), a.length ? describe(a) : "—")}
                          <View
                            style={{ height: 4, backgroundColor: c.surface }}
                          >
                            <View
                              style={{
                                height: 4,
                                backgroundColor: c.accent,
                                width: ((100 * a.length) / peak +
                                  "%") as `${number}%`,
                              }}
                            />
                          </View>
                        </View>
                      );
                    })}
                    {title("Personal bests")}
                    {!!s.progress.longestRun &&
                      line(
                        "Longest Infinite Run",
                        clockText(s.progress.longestRun),
                      )}
                    {!Object.keys(s.progress.bests).length &&
                      note(
                        "Finish a round with a positive score to set a best.",
                      )}
                    {Object.entries(s.progress.bests).map(([key, value]) => {
                      const [type, n, typed, ops] = key.split(":");
                      if (type === "weekly")
                        return line(
                          "Week of " +
                            short(Number(n)) +
                            " · " +
                            (typed === "true" ? "Keypad" : "Choices"),
                          String(value),
                        );
                      if (type === "training")
                        return line(
                          skillName(ops as Skill) +
                            " · " +
                            (typed === "true" ? "Keypad" : "Choices"),
                          String(value),
                        );
                      if (type === "advanced")
                        return line(
                          courseName(n as Course) +
                            " · " +
                            (typed === "true" ? "Keypad" : "Choices"),
                          String(value),
                        );
                      return line(
                        (type === "daily"
                          ? "Daily Challenge"
                          : type === "review"
                            ? "Review"
                            : type === "adaptive"
                              ? "Adaptive"
                              : type === "infinite"
                                ? "Infinite Run"
                                : n +
                                  (type === "time" ? " sec" : " questions")) +
                          " · " +
                          (typed === "true" ? "Keypad" : "Choices") +
                          " · " +
                          ops,
                        String(value),
                      );
                    })}
                  </>
                )}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}
