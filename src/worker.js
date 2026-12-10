// Wordtrip – anonymous usage statistics and feedback.
// Stores only daily totals per class and game type, plus optional feedback text.
// No names, no device IDs, no words typed by students.

const MIN_STEPS = 5; // a class is shown separately on the teacher page only after this many steps
const OTHER = "Other";
const KINDS = new Set(["discover", "baggage", "gate", "postcard", "check"]);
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
  const stop = /^[a-z]{2,12}$/.test(String(b.stop || "")) ? b.stop : "list"; // teacher lists are counted as "list"
  const n = Math.max(0, Math.min(20, parseInt(b.n, 10) || 0));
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
  const text = String(b.text || "").replace(/\s+/g, " ").trim().slice(0, 600);
  await env.DB.prepare("INSERT INTO feedback (day, cls, helpful, text) VALUES (?1, ?2, ?3, ?4)")
    .bind(today(), cleanClass(env, b.cls), helpful, text).run();
  return json({ ok: true });
}

async function getStats(request, env, url) {
  if (!keyOk(request, env)) return json({ ok: false, error: "key" }, 401);
  const days = Math.max(1, Math.min(3650, parseInt(url.searchParams.get("days") || "3650", 10) || 3650));
  const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  const q = (sql) => env.DB.prepare(sql).bind(since).all().then((r) => r.results || []);
  const [byClass, byStop, byKind, fb] = await Promise.all([
    q("SELECT cls, SUM(steps) AS steps, SUM(answers) AS answers, SUM(ok) AS ok, COUNT(DISTINCT day) AS days FROM step_stats WHERE day >= ?1 GROUP BY cls"),
    q("SELECT cls, stop, SUM(steps) AS steps, SUM(answers) AS answers, SUM(ok) AS ok FROM step_stats WHERE day >= ?1 GROUP BY cls, stop"),
    q("SELECT cls, kind, SUM(steps) AS steps, SUM(answers) AS answers, SUM(ok) AS ok FROM step_stats WHERE day >= ?1 GROUP BY cls, kind"),
    q("SELECT day, cls, helpful, text FROM feedback WHERE day >= ?1 ORDER BY id DESC LIMIT 200")
  ]);
  const shown = new Set(byClass.filter((c) => c.steps >= MIN_STEPS).map((c) => c.cls));
  const fold = (rows) => rows.map((r) => (shown.has(r.cls) ? r : { ...r, cls: "(classes under " + MIN_STEPS + " steps)" }));
  return json({
    ok: true, since, minSteps: MIN_STEPS, classes: classes(env),
    byClass: fold(byClass), byStop: fold(byStop), byKind: fold(byKind),
    feedback: fb.map((f) => (shown.has(f.cls) ? f : { ...f, cls: "–" }))
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        if (url.pathname === "/api/classes" && request.method === "GET") return json({ classes: classes(env), grammarGym: env.GRAMMAR_GYM || "" });
        if (url.pathname === "/api/step" && request.method === "POST") return await postStep(request, env);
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
