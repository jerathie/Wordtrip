// Wordtrip – anonymous usage statistics and feedback.
// Stores only totals per class: exercises per day, devices per week, answers to "Does Wordtrip help you?".
// No names, no device IDs. Words typed by students are stored only when they hand in a list, for 30 days at most and without a sender:
// the student gets a short code and tells it to the teacher in class.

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

// Every list, task and course has an owner. Today there is one teacher; profiles for colleagues can be added without moving data.
const teacher = (request, env) => (keyOk(request, env) ? "admin" : null);

async function body(request, max = 4000) {
  const t = await request.text();
  if (t.length > max) throw new Error("too large");
  return JSON.parse(t);
}

async function postStep(request, env) {
  const b = await body(request, 9000);
  const kind = KINDS.has(b.k) ? b.k : null;
  const stop = /^[a-z]{2,12}$/.test(String(b.stop || "")) ? b.stop : "mix"; // mixed rounds and class lists
  const n = Math.max(0, Math.min(200, parseInt(b.n, 10) || 0));
  const ok = Math.max(0, Math.min(n, parseInt(b.ok, 10) || 0));
  if (!kind || !n) return json({ ok: false }, 400);
  await env.DB.prepare(
    "INSERT INTO step_stats (day, cls, stop, kind, steps, answers, ok) VALUES (?1, ?2, ?3, ?4, 1, ?5, ?6) " +
    "ON CONFLICT(day, cls, stop, kind) DO UPDATE SET steps = steps + 1, answers = answers + ?5, ok = ok + ?6"
  ).bind(today(), cleanClass(env, b.cls), stop, kind, n, ok).run();
  // which cards were wrong: totals per class and week, only ids of cards from stations and class lists
  const w = (Array.isArray(b.w) ? b.w : []).filter((x) => Array.isArray(x) && /^(l-[a-z0-9]{12}|[a-z]{2,12}):[a-z0-9-]{1,80}$/.test(String(x[0]))).slice(0, 60);
  if (w.length) {
    const st = env.DB.prepare("INSERT INTO word_stats (week, cls, word, n, wrong) VALUES (?1, ?2, ?3, 1, ?4) ON CONFLICT(week, cls, word) DO UPDATE SET n = n + 1, wrong = wrong + ?4");
    await env.DB.batch(w.map((x) => st.bind(monday(), cleanClass(env, b.cls), x[0], x[1] ? 0 : 1)));
  }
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
  const me = teacher(request, env);
  if (!me) return json({ ok: false, error: "key" }, 401);
  if (url.pathname === "/api/lists") {
    const r = await env.DB.prepare("SELECT id, title, n, grp, pic FROM lists WHERE owner = ?1 ORDER BY changed DESC").bind(me).all();
    return json({ ok: true, lists: r.results || [] });
  }
  if (request.method === "DELETE") {
    await env.DB.prepare("DELETE FROM lists WHERE id = ?1 AND owner = ?2").bind(listId(url.searchParams.get("id")) || "", me).run();
    return json({ ok: true });
  }
  if (request.method !== "POST") return json({ ok: false }, 405);
  const b = await body(request, 60000);
  const title = String(b.title || "").trim().slice(0, 80), text = String(b.text || "").trim(), id = listId(b.id) || newId();
  const n = text.split("\n").filter((l) => !l.startsWith("@")).length; // first line may be "@test 2027-01-11"
  if (!title || n < 4 || n > 200) return json({ ok: false }, 400);
  const grp = typeof b.grp === "string" ? b.grp.trim().slice(0, 40) : null, pic = /^[a-z]{2,12}$/.test(String(b.pic || "")) ? b.pic : null;
  await env.DB.prepare("INSERT INTO lists (id, title, body, n, changed, owner, grp, pic) VALUES (?1, ?2, ?3, ?4, ?5, ?6, COALESCE(?7, ''), COALESCE(?8, '')) ON CONFLICT(id) DO UPDATE SET title = ?2, body = ?3, n = ?4, changed = ?5, grp = COALESCE(?7, grp), pic = COALESCE(?8, pic) WHERE owner = ?6")
    .bind(id, title, text, n, new Date().toISOString(), me, grp, pic).run();
  // released hand-ins are deleted, and with them the code of the student
  const used = (Array.isArray(b.handins) ? b.handins : []).map(listId).filter(Boolean).slice(0, MAX_HANDINS);
  if (used.length) await env.DB.batch(used.map((h) => env.DB.prepare("DELETE FROM handins WHERE id = ?1 AND task IN (SELECT id FROM tasks WHERE owner = ?2)").bind(h, me)));
  return json({ ok: true, id });
}

// Classes and courses: an ordered selection of public sets and class lists, opened by one link. Stored as [[set, on, day of the test (only public sets, optional)], …].
// Students who choose a class get its page without the link: /api/classes names the pages of every class.
const ROUTES = new Set(["q1", "q2", "q3", "q4"]);
const ref = (v) => /^(l-[a-z0-9]{12}|[a-z]{2,12})$/.test(String(v));
async function courses(request, env, url) {
  const id = listId(url.searchParams.get("id"));
  if (url.pathname === "/api/course" && request.method === "GET") {
    const c = id && (await env.DB.prepare("SELECT name, cls, route, sets, owner FROM courses WHERE id = ?1").bind(id).first());
    if (!c) return json({ ok: false }, 404);
    const act = JSON.parse(c.sets).filter((x) => x[1]), on = act.map((x) => x[0]), tests = Object.fromEntries(act.filter((x) => x[2]).map((x) => [x[0], x[2]])), ids = on.filter((x) => x.startsWith("l-")).map((x) => x.slice(2));
    const lists = {};
    if (ids.length) {
      const r = await env.DB.prepare("SELECT id, title, body, grp, pic FROM lists WHERE owner = ?1 AND id IN (" + ids.map((_, i) => "?" + (i + 2)).join(",") + ")").bind(c.owner, ...ids).all();
      for (const l of r.results) lists[l.id] = { title: l.title, text: l.body, grp: l.grp, pic: l.pic };
    }
    return json({ name: c.name, cls: c.cls, route: c.route, sets: on.filter((x) => !x.startsWith("l-") || lists[x.slice(2)]), tests, lists });
  }
  const me = teacher(request, env);
  if (!me) return json({ ok: false, error: "key" }, 401);
  if (url.pathname === "/api/courses") {
    const r = await env.DB.prepare("SELECT id, name, cls, route, sets FROM courses WHERE owner = ?1 ORDER BY name").bind(me).all();
    return json({ ok: true, courses: r.results.map((c) => ({ ...c, sets: JSON.parse(c.sets) })) });
  }
  if (request.method === "DELETE") {
    await env.DB.prepare("DELETE FROM courses WHERE id = ?1 AND owner = ?2").bind(id || "", me).run();
    return json({ ok: true });
  }
  if (request.method !== "POST") return json({ ok: false }, 405);
  const b = await body(request, 8000), name = String(b.name || "").trim().slice(0, 40), cid = listId(b.id) || newId();
  if (!name) return json({ ok: false }, 400);
  const sets = (Array.isArray(b.sets) ? b.sets : []).filter((x) => Array.isArray(x) && ref(x[0])).slice(0, 80).map((x) => [x[0], x[1] ? 1 : 0, ...(/^\d{4}-\d\d-\d\d$/.test(x[2]) && !String(x[0]).startsWith("l-") ? [x[2]] : [])]);
  await env.DB.prepare("INSERT INTO courses (id, owner, name, cls, route, sets, changed) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7) ON CONFLICT(id) DO UPDATE SET name = ?3, cls = ?4, route = ?5, sets = ?6, changed = ?7 WHERE owner = ?2")
    .bind(cid, me, name, classes(env).includes(b.cls) ? b.cls : "", ROUTES.has(b.route) ? b.route : "", JSON.stringify(sets), new Date().toISOString()).run();
  return json({ ok: true, id: cid });
}

async function classPages(env) {
  try {
    const r = await env.DB.prepare("SELECT id, cls FROM courses WHERE cls <> '' ORDER BY name").all(), m = {};
    for (const c of r.results) (m[c.cls] = m[c.cls] || []).push(c.id);
    return m;
  } catch (e) { return null; } // null = unknown: the app then keeps the pages it has
}

// Hand-ins: the teacher makes a task, students send words with its link. Stored: the words, the day and a short code. Nothing about the sender.
const MAX_HANDINS = 60, KEEP_DAYS = 30;
const berlin = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Berlin" }).format(new Date());
const newCode = () => [...crypto.getRandomValues(new Uint8Array(3))].map((b) => "BCDFGHJKMNPQRTVWXY346789"[b % 24]).join(""); // no vowels, no 0/O or 1/I
const day = (v) => (/^\d{4}-\d\d-\d\d$/.test(String(v || "")) ? v : "");
const tidyUp = (env) => env.DB.prepare("DELETE FROM handins WHERE created < ?1").bind(new Date(Date.now() - KEEP_DAYS * 864e5).toISOString().slice(0, 10)).run();
async function tasks(request, env, url) {
  const id = listId(url.searchParams.get("id")), path = url.pathname, isOpen = (t) => !t.due || t.due >= berlin();
  const task = (x) => env.DB.prepare("SELECT id, title, note, cls, n, due FROM tasks WHERE id = ?1").bind(x).first();
  // students: read the task, hand in, change or take back (needs the long random id that only their device has)
  if (path === "/api/task" && request.method === "GET") {
    const t = id && (await task(id));
    return t ? json({ title: t.title, note: t.note, cls: t.cls, n: t.n, due: t.due, open: isOpen(t) }) : json({ ok: false }, 404);
  }
  if (path === "/api/handin" && request.method === "DELETE") {
    await env.DB.prepare("DELETE FROM handins WHERE id = ?1").bind(id || "").run();
    return json({ ok: true });
  }
  if (path === "/api/handin" && request.method === "POST") {
    const b = await body(request, 30000), t = listId(b.task) && (await task(b.task));
    if (!t) return json({ ok: false }, 404);
    if (!isOpen(t)) return json({ ok: false }, 409);
    const lines = String(b.text || "").split("\n").map((l) => l.trim().slice(0, 700)).filter((l) => l && !l.startsWith("@")), n = lines.length;
    if (!n || n > 80) return json({ ok: false }, 400);
    const text = lines.join("\n"), old = listId(b.id) && (await env.DB.prepare("SELECT id, code FROM handins WHERE id = ?1 AND task = ?2").bind(b.id, t.id).first());
    if (old) {
      await env.DB.prepare("UPDATE handins SET body = ?2, n = ?3, created = ?4 WHERE id = ?1").bind(old.id, text, n, berlin()).run();
      return json({ ok: true, id: old.id, code: old.code });
    }
    const c = await env.DB.prepare("SELECT COUNT(*) AS c FROM handins WHERE task = ?1").bind(t.id).first();
    if (c.c >= MAX_HANDINS) return json({ ok: false }, 409);
    for (let i = 0; i < 8; i++) {
      const h = newId(), code = newCode();
      const r = await env.DB.prepare("INSERT OR IGNORE INTO handins (id, task, code, body, n, created) VALUES (?1, ?2, ?3, ?4, ?5, ?6)").bind(h, t.id, code, text, n, berlin()).run();
      if (r.meta.changes) return json({ ok: true, id: h, code });
    }
    return json({ ok: false }, 500);
  }
  // teacher
  const me = teacher(request, env);
  if (!me) return json({ ok: false, error: "key" }, 401);
  if (path === "/api/tasks") {
    await tidyUp(env);
    const [t, h] = await env.DB.batch([env.DB.prepare("SELECT id, title, note, cls, n, due FROM tasks WHERE owner = ?1 ORDER BY created DESC").bind(me), env.DB.prepare("SELECT id, task, code, body, n, created FROM handins WHERE task IN (SELECT id FROM tasks WHERE owner = ?1) ORDER BY created, code").bind(me)]);
    return json({ ok: true, tasks: t.results.map((x) => ({ ...x, handins: h.results.filter((y) => y.task === x.id) })) });
  }
  if (path === "/api/task" && request.method === "DELETE") {
    await env.DB.batch(["DELETE FROM handins WHERE task IN (SELECT id FROM tasks WHERE id = ?1 AND owner = ?2)", "DELETE FROM tasks WHERE id = ?1 AND owner = ?2"].map((s) => env.DB.prepare(s).bind(id || "", me)));
    return json({ ok: true });
  }
  if (path !== "/api/task" || request.method !== "POST") return json({ ok: false }, 405);
  const b = await body(request), title = String(b.title || "").trim().slice(0, 80), tid = listId(b.id) || newId(), n = Math.max(1, Math.min(40, parseInt(b.n, 10) || 10));
  if (!title) return json({ ok: false }, 400);
  await env.DB.prepare("INSERT INTO tasks (id, title, note, cls, n, due, created, owner) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8) ON CONFLICT(id) DO UPDATE SET title = ?2, note = ?3, cls = ?4, n = ?5, due = ?6 WHERE owner = ?8")
    .bind(tid, title, String(b.note || "").trim().slice(0, 500), classes(env).includes(b.cls) ? b.cls : "", n, day(b.due), new Date().toISOString(), me).run();
  return json({ ok: true, id: tid });
}

async function getStats(request, env, url) {
  if (!keyOk(request, env)) return json({ ok: false, error: "key" }, 401);
  const days = Math.max(1, Math.min(3650, parseInt(url.searchParams.get("days") || "3650", 10) || 3650));
  const since = new Date(Date.now() - days * 864e5).toISOString().slice(0, 10);
  const q = (sql) => env.DB.prepare(sql).bind(since).all().then((r) => r.results || []);
  const [byClass, byStop, fb, weeks, words] = await Promise.all([
    q("SELECT cls, SUM(steps) AS steps, SUM(answers) AS answers, SUM(ok) AS ok FROM step_stats WHERE day >= ?1 GROUP BY cls"),
    q("SELECT cls, stop, SUM(steps) AS steps, SUM(answers) AS answers, SUM(ok) AS ok FROM step_stats WHERE day >= ?1 GROUP BY cls, stop ORDER BY steps DESC"),
    q("SELECT cls, SUM(helpful = 'yes') AS yes, SUM(helpful = 'abit') AS abit, SUM(helpful = 'no') AS no FROM feedback WHERE day >= ?1 GROUP BY cls"),
    q("SELECT week, cls, devices, back, outside FROM visits WHERE week >= ?1 ORDER BY week DESC, cls"),
    q("SELECT cls, word, SUM(n) AS n, SUM(wrong) AS wrong FROM word_stats WHERE week >= ?1 GROUP BY cls, word HAVING SUM(n) >= 5 AND SUM(wrong) > 0 ORDER BY 1.0 * SUM(wrong) / SUM(n) DESC, SUM(n) DESC LIMIT 400")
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
    words: words.filter((w) => shown.has(w.cls) && words.filter((x) => x.cls === w.cls).indexOf(w) < 15),
    weeks: fold(weeks, (r) => r.devices < MIN_STEPS, few, ["week", "cls"], ["devices", "back", "outside"])
  });
}

// Data is kept until the end of the school year at most: everything from before the last 1 August is deleted.
const schoolYearStart = (now = new Date()) => `${now.getUTCMonth() >= 7 ? now.getUTCFullYear() : now.getUTCFullYear() - 1}-08-01`;
const clearOldYear = (env) => env.DB.batch([["step_stats", "day"], ["feedback", "day"], ["visits", "week"], ["word_stats", "week"]].map(([t, c]) => env.DB.prepare(`DELETE FROM ${t} WHERE ${c} < ?1`).bind(schoolYearStart())));

// Temporary: copy the data from the old database into the EU database, once. Free-text comments stay behind.
let moved = false;
async function moveOnce(env) {
  if (moved || !env.OLD) return;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS moved (at TEXT)").run();
  if (!(await env.DB.prepare("SELECT at FROM moved").first())) {
    for (const t of ["step_stats", "feedback", "d1_migrations", "visits", "lists", "tasks", "handins", "word_stats", "courses"]) {
      const rows = (await env.OLD.prepare(`SELECT * FROM ${t}`).all()).results || [];
      if (!rows.length) continue;
      if (t === "feedback") rows.forEach((r) => (r.text = ""));
      const cols = Object.keys(rows[0]);
      await env.DB.prepare(`INSERT OR IGNORE INTO ${t} (${cols.join(", ")}) SELECT ${cols.map((c) => `json_extract(value, '$.${c}')`).join(", ")} FROM json_each(?1)`).bind(JSON.stringify(rows)).run();
    }
    await env.DB.prepare("INSERT INTO moved (at) VALUES (?1)").bind(new Date().toISOString()).run();
  }
  moved = true;
}

export default {
  // every night: delete hand-ins that are older than 30 days
  async scheduled(event, env) { await tidyUp(env); await clearOldYear(env); },
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        await moveOnce(env);
        if (url.pathname === "/api/classes" && request.method === "GET") return json({ classes: classes(env), grammarGym: env.GRAMMAR_GYM || "", courses: await classPages(env) });
        if (url.pathname === "/api/step" && request.method === "POST") return await postStep(request, env);
        if (url.pathname === "/api/list" || url.pathname === "/api/lists") return await lists(request, env, url);
        if (url.pathname === "/api/course" || url.pathname === "/api/courses") return await courses(request, env, url);
        if (["/api/task", "/api/tasks", "/api/handin"].includes(url.pathname)) return await tasks(request, env, url);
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
