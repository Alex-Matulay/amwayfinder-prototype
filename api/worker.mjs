// AMWAYFINDER group vote backend: a Cloudflare Worker with one Durable Object per poll.
// Each poll lives in its own Durable Object, so votes from different phones never overwrite each other.
//
//   POST /api/polls              { poll, voter, name, answers }  -> { id }
//   GET  /api/polls/:id          (header X-Voter optional)       -> { poll, votes: [{ name, answers, at, you }] }
//   POST /api/polls/:id/votes    { voter, name, answers }         -> { ok, votes }
//   GET  /api/health                                              -> { ok }
//
// The /api prefix is optional, so the Worker can sit on its own domain or behind a route.

const MAX_BODY = 8000;          // bytes
const MAX_VOTERS = 40;
const KEEP_DAYS = 30;           // a poll is deleted this long after it is made
const QUESTION_IDS = ["time", "route", "cafe", "going"];

const json = (data, status = 200, origin = "*") => new Response(data == null ? null : JSON.stringify(data), {
  status,
  headers: {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type, x-voter",
    "access-control-max-age": "86400",
  },
});

const str = (v, max) => typeof v === "string" && v.trim().length > 0 && v.length <= max;
const voterOk = v => typeof v === "string" && /^[A-Za-z0-9_-]{8,40}$/.test(v);

function checkPoll(p) {
  if (!p || p.v !== 1 || !str(p.title, 80) || typeof p.km !== "number" || !(p.km >= 0 && p.km < 1000)) return false;
  if (p.by !== undefined && !str(p.by, 40)) return false;
  if (!Array.isArray(p.q) || p.q.length < 1 || p.q.length > QUESTION_IDS.length) return false;
  const seen = new Set();
  return p.q.every(q => q && QUESTION_IDS.includes(q.id) && !seen.has(q.id) && seen.add(q.id) &&
    str(q.label, 40) && Array.isArray(q.opts) && q.opts.length >= 2 && q.opts.length <= 3 && q.opts.every(o => str(o, 140)));
}

// Keep only answers to questions in this poll, each a valid option number.
function cleanAnswers(poll, answers) {
  if (!answers || typeof answers !== "object") return null;
  const out = {};
  for (const q of poll.q) {
    const a = answers[q.id];
    if (!Number.isInteger(a) || a < 0 || a >= q.opts.length) return null;
    out[q.id] = a;
  }
  return out;
}
const cleanName = n => (typeof n === "string" ? n.trim().replace(/\s+/g, " ").slice(0, 40) : "") || "A friend";

async function readBody(request) {
  const text = await request.text();
  if (text.length > MAX_BODY) throw new Error("too big");
  return JSON.parse(text);
}

function newId() {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return Array.from(bytes, b => abc[b % abc.length]).join("");
}

// One poll. Its storage holds "poll" and one "vote:<voter>" entry per person.
export class Poll {
  constructor(state) { this.state = state; this.storage = state.storage; }

  async votes(me) {
    const list = await this.storage.list({ prefix: "vote:" });
    return [...list.entries()]
      .map(([k, v]) => ({ name: v.name, answers: v.answers, at: v.at, you: k === "vote:" + me }))
      .sort((a, b) => a.at - b.at);
  }

  async fetch(request) {
    const url = new URL(request.url), action = url.pathname.slice(1);
    const me = request.headers.get("x-voter") || "";
    try {
      if (action === "create") {
        if (await this.storage.get("poll")) return json({ error: "exists" }, 409);
        const { poll, voter, name, answers } = await request.json();
        const clean = cleanAnswers(poll, answers);
        if (!clean) return json({ error: "Bad answers" }, 400);
        await this.storage.put("poll", poll);
        await this.storage.put("vote:" + voter, { name: cleanName(name), answers: clean, at: Date.now() });
        await this.state.setAlarm?.(Date.now() + KEEP_DAYS * 864e5);
        return json({ ok: true });
      }
      const poll = await this.storage.get("poll");
      if (!poll) return json({ error: "This vote has ended or the link is wrong." }, 404);
      if (action === "get") return json({ poll, votes: await this.votes(me) });
      if (action === "vote") {
        const { voter, name, answers } = await request.json();
        const clean = cleanAnswers(poll, answers);
        if (!voterOk(voter) || !clean) return json({ error: "Bad vote" }, 400);
        const key = "vote:" + voter, had = await this.storage.get(key);
        if (!had && (await this.storage.list({ prefix: "vote:" })).size >= MAX_VOTERS) return json({ error: "This vote is full." }, 403);
        await this.storage.put(key, { name: cleanName(name), answers: clean, at: had?.at ?? Date.now() });
        return json({ ok: true, votes: await this.votes(voter) });
      }
      return json({ error: "Not found" }, 404);
    } catch {
      return json({ error: "Bad request" }, 400);
    }
  }

  async alarm() { await this.storage.deleteAll(); }
}

export default {
  async fetch(request, env) {
    const origin = env.ALLOW_ORIGIN || "*";
    const respond = (data, status) => json(data, status, origin);
    if (request.method === "OPTIONS") return respond(null, 204);

    const path = new URL(request.url).pathname.replace(/^\/api(?=\/|$)/, "").replace(/\/+$/, "");
    const stub = id => env.POLLS.get(env.POLLS.idFromName(id));
    const forward = async (id, action, body) => {
      const r = await stub(id).fetch(new Request("https://poll/" + action, {
        method: body ? "POST" : "GET",
        headers: { "content-type": "application/json", "x-voter": request.headers.get("x-voter") || "" },
        body: body ? JSON.stringify(body) : undefined,
      }));
      return respond(await r.json(), r.status);
    };

    if (path === "/health") return respond({ ok: true });

    if (path === "/polls" && request.method === "POST") {
      let body;
      try { body = await readBody(request); } catch { return respond({ error: "Bad request" }, 400); }
      if (!checkPoll(body.poll) || !voterOk(body.voter)) return respond({ error: "Bad poll" }, 400);
      for (let tries = 0; tries < 3; tries++) {
        const id = newId(), r = await forward(id, "create", body);
        if (r.status !== 409) return r.status === 200 ? respond({ id }) : r;
      }
      return respond({ error: "Try again" }, 503);
    }

    const m = path.match(/^\/polls\/([A-Za-z0-9]{10})(\/votes)?$/);
    if (m && !m[2] && request.method === "GET") return forward(m[1], "get");
    if (m && m[2] && request.method === "POST") {
      try { return forward(m[1], "vote", await readBody(request)); } catch { return respond({ error: "Bad request" }, 400); }
    }
    return respond({ error: "Not found" }, 404);
  },
};
