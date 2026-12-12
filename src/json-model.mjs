/** Pull one JSON object out of a model reply. Fenced blocks are accepted. */

export function parseModelJson(text) {
  const raw = String(text || "").trim();
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const body = fenced ? fenced[1] : raw;
  const start = body.indexOf("{");
  const end = body.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("json");
  return JSON.parse(body.slice(start, end + 1));
}
