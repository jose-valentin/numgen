import React, { useState } from "react";
import { ScrollView, View, Text, Pressable, TextInput } from "react-native";
import { useSQLiteContext } from "expo-sqlite";
import { themes, useGame } from "../store";
import {
  columns,
  csv,
  emptyData,
  validate,
  type Snapshot,
  type Row,
  type Table,
} from "../core/backup";
import { share, pick } from "./Storage";
import { scenes } from "./catalog";
import type { Settings } from "../core/game";
type Device = {
  history: (k: string) => string;
  restore: (s: string) => boolean;
  profile: (name: string, color: string) => void;
  icon: (name: string) => string;
};
const device = (globalThis as any).Native as Device | undefined;
export function Data({
  close,
  reload,
}: {
  close: () => void;
  reload: (s: Settings) => void;
}) {
  const s = useGame().settings,
    c = themes[s.discreet ? "Ink" : s.theme],
    db = useSQLiteContext();
  function rows(t: Table): Row[] {
    return device
      ? JSON.parse(device.history("all_" + t))
      : db.getAllSync<Row>(
          "SELECT " +
            columns[t] +
            " FROM " +
            t +
            " WHERE " +
            (t === "profiles" ? "id" : "profile_id") +
            "='local'",
        );
  }
  const [profile, setProfile] = useState(
    () => rows("profiles")[0] || emptyData().profiles[0],
  );
  const [note, message] = useState(""),
    [pending, confirm] = useState<Snapshot | null>(null),
    [reset, setReset] = useState(false);
  const [icon, setIcon] = useState(() => device?.icon?.("") || "Default");
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState(String(profile.name));
  const [color, setColor] = useState(String(profile.avatar));
  function saveProfile() {
    const value = name.trim() || "Me";
    if (device) device.profile(value, color);
    else
      db.runSync(
        "UPDATE profiles SET name=?,avatar=? WHERE id='local'",
        value,
        color,
      );
    setProfile({ ...profile, name: value, avatar: color });
    setName(value);
    message("Profile saved");
  }
  async function perform(action: () => void | Promise<void>) {
    if (busy) return;
    setBusy(true);
    message("");
    try {
      await action();
    } catch {
      message("Couldn’t complete this action. Check your file and try again.");
    } finally {
      setBusy(false);
    }
  }
  function restore(data: Snapshot) {
    validate(data);
    if (device) {
      if (!device.restore(JSON.stringify(data))) throw Error();
    } else
      db.withTransactionSync(() => {
        for (const t of ["questions", "sessions"])
          db.runSync("DELETE FROM " + t + " WHERE " + "profile_id='local'");
        const p = data.profiles[0];
        db.runSync(
          "UPDATE profiles SET name=?,avatar=?,created=? WHERE id='local'",
          p.name,
          p.avatar,
          p.created,
        );
        for (const t of ["sessions", "questions"] as const) {
          const fields = columns[t].split(",");
          for (const row of data[t])
            db.runSync(
              "INSERT INTO " +
                t +
                " (" +
                columns[t] +
                ") VALUES(" +
                fields.map(() => "?").join(",") +
                ")",
              ...fields.map((k) => row[k]),
            );
        }
        db.runSync(
          "INSERT OR REPLACE INTO settings VALUES('local',?)",
          JSON.stringify(data.settings),
        );
      });
    reload({ ...emptyData().settings, ...data.settings });
    close();
  }
  const label = (v: string) => (
    <Text style={{ color: c.muted, lineHeight: 21 }}>{v}</Text>
  );
  const btn = (v: string, fn: () => void | Promise<void>, selected = false) => (
    <Pressable
      key={v}
      accessibilityRole="button"
      disabled={busy}
      onPress={() => perform(fn)}
      style={{
        backgroundColor: selected ? c.accent : c.surface,
        padding: 14,
        borderRadius: 12,
        alignItems: "center",
      }}
    >
      <Text
        style={{ fontWeight: "600", color: selected ? c.onAccent : c.text }}
      >
        {v}
      </Text>
    </Pressable>
  );
  return (
    <View style={{ flex: 1, gap: 10 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Text style={{ color: c.text, fontSize: 22, fontWeight: "600" }}>
          Profile & data
        </Text>
        {btn("Done", close)}
      </View>
      {!!note && label(note)}
      {pending ? (
        <View style={{ gap: 14 }}>
          {label(
            reset
              ? "Reset all practice history, progress, preferences and your local profile?"
              : "Replace local data with " +
                  pending.sessions.length +
                  " sessions and " +
                  pending.questions.length +
                  " answers from this backup?",
          )}
          {label(
            "This cannot be undone. Save a backup first if you want to keep your current data.",
          )}
          {btn("Cancel", () => confirm(null))}
          {btn(
            reset ? "Confirm reset" : "Replace my data",
            () => restore(pending),
            true,
          )}
        </View>
      ) : (
        <ScrollView contentContainerStyle={{ gap: 12, paddingBottom: 24 }}>
          {label(
            "Local profile · since " +
              new Date(+profile.created).toLocaleDateString(),
          )}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View
              style={{
                backgroundColor: color,
                width: 40,
                height: 40,
                borderRadius: 20,
              }}
            />
            <TextInput
              accessibilityLabel="Display name"
              maxLength={36}
              style={{
                flex: 1,
                color: c.text,
                backgroundColor: c.surface,
                padding: 14,
                borderRadius: 10,
              }}
              value={name}
              onChangeText={setName}
            />
          </View>
          <View
            style={{ flexDirection: "row", justifyContent: "space-around" }}
          >
            {["#c2fa78", "#80c8ff", "#ffc075", "#cf9cff", "#aaaab1"].map(
              (v) => (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={"Avatar " + v}
                  key={v}
                  onPress={() => setColor(v)}
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 21,
                    backgroundColor: v,
                    borderColor: c.text,
                    borderWidth: color === v ? 3 : 0,
                  }}
                />
              ),
            )}
          </View>
          {btn("Save profile", saveProfile)}
          {!!device?.icon && (
            <>
              {label("App icon · your launcher may take a moment to refresh.")}
              <View
                style={{
                  flexDirection: "row",
                  justifyContent: "space-between",
                }}
              >
                {["Default", "Notes", "Calculator"].map((v) =>
                  btn(v, () => setIcon(device.icon(v)), v === icon),
                )}
              </View>
            </>
          )}
          {label(
            "JSON includes your saved profile, settings, progress and history. Share only with people you trust. Android restores files up to 32 MB.",
          )}
          {btn("Share JSON backup", async () => {
            const b: Snapshot = {
              format: "numgen",
              version: 1,
              settings: s,
              profiles: rows("profiles"),
              sessions: rows("sessions"),
              questions: rows("questions"),
            };
            const raw = JSON.stringify(validate(b));
            if (device && new Blob([raw]).size > 32 * 1024 * 1024)
              message("Backup exceeds the 32 MB Android restore limit.");
            await share("numgen.json", raw);
          })}
          {btn("Restore JSON backup", async () => {
            const text = await pick();
            if (!text) return;
            const b = validate(JSON.parse(text));
            if (
              !Object.hasOwn(themes, b.settings.theme) ||
              !Object.hasOwn(scenes, b.settings.scene)
            )
              throw Error();
            setReset(false);
            confirm(b);
          })}
          {btn("Share sessions CSV", () =>
            share("sessions.csv", csv("sessions", rows("sessions"))),
          )}
          {btn("Share questions CSV", () =>
            share("questions.csv", csv("questions", rows("questions"))),
          )}
          {btn("Reset data", () => {
            setReset(true);
            confirm(emptyData());
          })}
        </ScrollView>
      )}
    </View>
  );
}
