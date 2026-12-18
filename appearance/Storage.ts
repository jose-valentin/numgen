import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
export async function share(name: string, data: string) {
  const f = new File(Paths.cache, name);
  f.write(data);
  await shareAsync(f.uri, {
    mimeType: name.endsWith(".csv") ? "text/csv" : "application/json",
  });
}
export async function pick() {
  const picked = await File.pickFileAsync({
    mimeTypes: ["application/json", "text/plain"],
  });
  return picked.canceled ? null : picked.result.text();
}
