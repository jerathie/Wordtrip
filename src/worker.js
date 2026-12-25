// Wordtrip – anonymous usage statistics and feedback.
// Stores only totals per class: exercises per day, devices per week, answers to "Does Wordtrip help you?".
// No names, no device IDs, no words typed by students, no free text.

const MIN_STEPS = 5; // a class is shown separately on the teacher page only after this many steps
const OTHER = "Other";
const KINDS = new Set(["mix", "match", "gap", "say", "build", "type", "listen", "round", "free", "silver", "gold", "test", "plan", "express"]);
const HELP = new Set(["yes", "abit", "no"]);

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

const classes = (env) => String(env.CLASSES || "").split(",").map((s) => s.trim()).filter(Boolean);
const cleanClass = (env, c) => (classes(env).includes(c) ? c : OTHER);
const today = () => new Date().toISOString().slice(0, 10);

function keyOk(request, env) {
  const k = request.headers.get("x-stats-key") || "";
  if (!env.STATS_KEY || k.length !== env.STATS_KEY.length) return false;
  let d = 0;
  for (let i = 0; i < k.length; i++) d |= k.charCodeAt(i) ^ env.STATS_KEY.charCodeAt(i);
  return d === 0;
}

async function body(request, max = 4000) {
  const t = await request.text();
  if (t.length > max) throw new Error("too large");
  return JSON.parse(t);
}

async function postStep(request, env) {
  const b = await body(request);
  const kind = KINDS.has(b.k) ? b.k : null;
  const stop = /^[a-z]{2,12}$/.test(String(b.stop || "")) ? b.stop : "mix"; // mixed rounds and class lists
  const n = Math.max(0, Math.min(200, parseInt(b.n, 10) || 0));
  const ok = Math.max(0, Math.min(n, parseInt(b.ok, 10) || 0));
  if (!kind || !n) return json({ ok: false }, 400);
  await env.DB.prepare(
    "INSERT INTO step_stats (day, cls, stop, kind, steps, answers, ok) VALUES (?1, ?2, ?3, ?4, 1, ?5, ?6) " +
    "ON CONFLICT(day, cls, stop, kind) DO UPDATE SET steps = steps + 1, answers = answers + ?5, ok = ok + ?6"
  ).bind(today(), cleanClass(env, b.cls), stop, kind, n, ok).run();
  return json({ ok: true });
}

async function postFeedback(request, env) {
  const b = await body(request);
  const helpful = HELP.has(b.helpful) ? b.helpful : null;
  if (!helpful) return json({ ok: false }, 400);
  await env.DB.prepare("INSERT INTO feedback (day, cls, helpful, text) VALUES (?1, ?2, ?3, '')")
    .bind(today(), cleanClass(env, b.cls), helpful).run();
  return json({ ok: true });
}

// Each sign (used this week, came back, outside lessons) is sent once per week by a device. No ID is sent.
const monday = () => { const d = new Date(); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
async function postVisit(request, env) {
  const b = await body(request);
  const v = [b.week === true, b.back === true, b.out === true].map(Number);
  await env.DB.prepare(
    "INSERT INTO visits (week, cls, devices, back, outside) VALUES (?1, ?2, ?3, ?4, ?5) " +
    "ON CONFLICT(week, cls) DO UPDATE SET devices = devices + ?3, back = back + ?4, outside = outside + ?5"
  ).bind(monday(), cleanClass(env, b.cls), v[0], v[1], v[2]).run();
  return json({ ok: true });
}

// Class lists: words only. Reading needs the random link, everything else the teacher password.
const listId = (v) => (/^[a-z0-9]{12}$/.test(String(v || "")) ? v : null);
const newId = () => [...crypto.getRandomValues(new Uint8Array(12))].map((b) => "abcdefghijkmnpqrstuvwxyz23456789"[b % 32]).join("");
async function lists(request, env, url) {
  if (url.pathname === "/api/list" && request.method === "GET") {
    const id = listId(url.searchParams.get("id"));
    const l = id && (await env.DB.prepare("SELECT title, body AS text FROM lists WHERE id = ?1").bind(id).first());
    return l ? json(l) : json({ ok: false }, 404);
  }
  if (!keyOk(request, env)) return json({ ok: false, error: "key" }, 401);
  if (url.pathname === "/api/lists") {
    const r = await env.DB.prepare("SELECT id, title, n FROM lists ORDER BY changed DESC").all();
    return json({ ok: true, lists: r.results || [] });
  }
  if (request.method === "DELETE") {
    await env.DB.prepare("DELETE FROM lists WHERE id = ?1").bind(listId(url.searchParams.get("id")) || "").run();
    return json({ ok: true });
  }
  if (request.method !== "POST") return json({ ok: false }, 405);
  const b = await body(request, 60000);
  const title = String(b.title || "").trim().slice(0, 80), text = String(b.text || "").trim(), id = listId(b.id) || newId();
  const n = text.split("\n").filter((l) => !l.startsWith("@")).length; // first line may be "@test 2027-01-11"
  if (!title || n < 4 || n > 200) return json({ ok: false }, 400);
  await env.DB.prepare("INSERT INTO lists (id, title, body, n, changed) VALUES (?1, ?2, ?3, ?4, ?5) ON CONFLICT(id) DO UPDATE SET title = ?2, body = ?3, n = ?4, changed = ?5")
    .bind(id, title, text, n, new Date().toISOString()).run();
  return json({ ok: true, id });
}

async function getStats(request, env, url) {
  if (!keyOk(request, env)) return json({ ok: false, error: "key" }, 401);
  const days = Math.max(1, Math.min(3650, parseInt(url.searchParams.get("days") || "3650", 10) || 3650));
  const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  const q = (sql) => env.DB.prepare(sql).bind(since).all().then((r) => r.results || []);
  const [byClass, byStop, fb, weeks] = await Promise.all([
    q("SELECT cls, SUM(steps) AS steps, SUM(answers) AS answers, SUM(ok) AS ok FROM step_stats WHERE day >= ?1 GROUP BY cls"),
    q("SELECT cls, stop, SUM(steps) AS steps, SUM(answers) AS answers, SUM(ok) AS ok FROM step_stats WHERE day >= ?1 GROUP BY cls, stop ORDER BY steps DESC"),
    q("SELECT cls, SUM(helpful = 'yes') AS yes, SUM(helpful = 'abit') AS abit, SUM(helpful = 'no') AS no FROM feedback WHERE day >= ?1 GROUP BY cls"),
    q("SELECT week, cls, devices, back, outside FROM visits WHERE week >= ?1 ORDER BY week DESC, cls")
  ]);
  const shown = new Set(byClass.filter((c) => c.steps >= MIN_STEPS).map((c) => c.cls));
  const small = "(classes under " + MIN_STEPS + " exercises)";
  const few = "(fewer than " + MIN_STEPS + " devices)";
  // small classes are added up, so that no single student can be recognised
  const fold = (rows, isSmall, label, keys, nums) => {
    const m = new Map();
    for (const r of rows) {
      const x = isSmall(r) ? { ...r, cls: label } : { ...r }, k = keys.map((y) => x[y]).join("|"), o = m.get(k);
      if (o) nums.forEach((n) => { o[n] += x[n]; }); else m.set(k, x);
    }
    return [...m.values()];
  };
  const hide = (r) => !shown.has(r.cls), n3 = ["steps", "answers", "ok"];
  return json({
    ok: true, since, minSteps: MIN_STEPS, classes: classes(env),
    byClass: fold(byClass, hide, small, ["cls"], n3),
    byStop: fold(byStop, hide, small, ["cls", "stop"], n3),
    feedback: fold(fb, (r) => r.yes + r.abit + r.no < MIN_STEPS, "(fewer than " + MIN_STEPS + " answers)", ["cls"], ["yes", "abit", "no"]),
    weeks: fold(weeks, (r) => r.devices < MIN_STEPS, few, ["week", "cls"], ["devices", "back", "outside"])
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        if (url.pathname === "/api/classes" && request.method === "GET") return json({ classes: classes(env), grammarGym: env.GRAMMAR_GYM || "" });
        if (url.pathname === "/api/step" && request.method === "POST") return await postStep(request, env);
        if (url.pathname === "/api/list" || url.pathname === "/api/lists") return await lists(request, env, url);
        if (url.pathname === "/api/visit" && request.method === "POST") return await postVisit(request, env);
        if (url.pathname === "/api/feedback" && request.method === "POST") return await postFeedback(request, env);
        if (url.pathname === "/api/stats" && request.method === "GET") return await getStats(request, env, url);
        return json({ ok: false }, 404);
      } catch (e) {
        return json({ ok: false }, 400);
      }
    }
    return env.ASSETS.fetch(request);
  }
};
