import { Slot } from "expo-router";
import { SQLiteProvider, type SQLiteDatabase } from "expo-sqlite";
export async function initialize(db: SQLiteDatabase) {
  await db.execAsync(`
 PRAGMA foreign_keys=ON;
 PRAGMA journal_mode=WAL;
 BEGIN;
 CREATE TABLE IF NOT EXISTS profiles(id TEXT PRIMARY KEY,name TEXT,avatar TEXT,created INTEGER);
 INSERT OR IGNORE INTO profiles VALUES('local','Me','#c2fa78',unixepoch()*1000);
 CREATE TABLE IF NOT EXISTS settings(profile_id TEXT PRIMARY KEY REFERENCES profiles(id),data TEXT NOT NULL);
 CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY,profile_id TEXT REFERENCES profiles(id) NOT NULL,
 started INTEGER,duration_ms INTEGER,mode TEXT,settings TEXT,score REAL,accuracy REAL,average_ms REAL,xp INTEGER DEFAULT 0);
 CREATE TABLE IF NOT EXISTS questions(id INTEGER PRIMARY KEY,profile_id TEXT REFERENCES profiles(id) NOT NULL,
 session_id TEXT REFERENCES sessions(id),timestamp INTEGER,mode TEXT,operation TEXT,x INTEGER,y INTEGER,
 expected INTEGER,submitted INTEGER,correct INTEGER,response_ms INTEGER,input_method TEXT);
 CREATE INDEX IF NOT EXISTS practice_history ON questions(profile_id,timestamp);
 PRAGMA user_version=1;
 COMMIT;`);
}
export default function Layout() {
  return (
    <SQLiteProvider databaseName="numgen.db" onInit={initialize}>
      <Slot />
    </SQLiteProvider>
  );
}
