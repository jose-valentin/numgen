export type Summary = {
  total: number;
  correct: number;
  elapsed: number;
  response: number;
  score: number;
};
export function metrics(r: Summary) {
  return {
    accuracy: r.total ? r.correct / r.total : 0,
    average: r.total ? r.response / r.total : 0,
  };
}
export const sql = {
  start:
    "INSERT INTO sessions(id,profile_id,started,mode,settings,score,duration_ms,accuracy,average_ms) VALUES(?,'local',?,?,?,0,0,0,0)",
  answer:
    "INSERT INTO questions(profile_id,session_id,timestamp,mode,operation,x,y,expected,submitted,correct,response_ms,input_method) VALUES('local',?,?,?,?,?,?,?,?,?,?,?)",
  finish:
    "UPDATE sessions SET duration_ms=?,score=?,accuracy=?,average_ms=?,xp=?,settings=? WHERE id=? AND profile_id='local'",
};
