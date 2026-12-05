// ElevenLabs music + sound-effects provider. sound.mjs talks only to this interface:
//
//   subscription()  -> { tier, used, limit, remaining } | null      (free GET; used to measure real cost)
//   music({ prompt, lengthMs, modelId, instrumental, format })  -> { audio, format, songId, requestId, headers }
//   sfx({ text, duration, promptInfluence, loop, modelId, format }) -> { audio, format, requestId, headers }
//
// Endpoints (checked 2026-11-01): POST /v1/music (3 s to 10 min; force_instrumental with a
// prompt) and POST /v1/sound-generation (0.5 to 30 s; loop; prompt_influence 0..1).
// Output format: the best MP3 the plan allows, tried in order (MP3 192 needs Creator,
// MP3 128 everywhere). A tier refusal (400/401/403/422 naming the format/plan) falls through to the next;
// it is not billed. 2026-11-04: the account moved to Creator, so MP3 192 is expected.

const BASE = "https://api.elevenlabs.io";

export function elevenlabsAudio({ apiKey }) {
  if (!apiKey) throw new Error("ELEVENLABS_API_KEY is missing (put it in .env)");
  const headers = { "xi-api-key": apiKey, "Content-Type": "application/json" };
  const keep = (h) =>
    Object.fromEntries([...h.entries()].filter(([k]) => /request-id|song-id|cost|character|credit|x-.*count/i.test(k)));

  // 429 (busy / rate limit) and 5xx are not billed and usually pass on a retry.
  async function post(path, body, what, waits = [5, 15, 40, 90]) {
    for (let attempt = 0; ; attempt++) {
      const r = await fetch(BASE + path, { method: "POST", headers, body: JSON.stringify(body) });
      if (r.ok) return { audio: Buffer.from(await r.arrayBuffer()), requestId: r.headers.get("request-id"), headers: keep(r.headers) };
      const text = (await r.text()).slice(0, 400);
      if ((r.status === 429 || r.status >= 500) && attempt < waits.length) {
        process.stdout.write(`(${r.status}, retrying in ${waits[attempt]} s) `);
        await new Promise((res) => setTimeout(res, waits[attempt] * 1000));
        continue;
      }
      throw new Error(`ElevenLabs ${what} ${r.status}: ${text}`);
    }
  }

  const LADDER = ["mp3_44100_192", "mp3_44100_128"]; // files are stored as .mp3, so raw PCM is not in the ladder
  async function best(pathFor, body, what, formats) {
    let last;
    for (const f of formats ?? LADDER) {
      try {
        return { ...(await post(pathFor(f), body, what)), format: f };
      } catch (e) {
        last = e;
        if (!/ (400|401|403|422): /.test(e.message) || !/format|tier|subscription|plan|pcm|upgrade|not allowed|not available|creator|pro/i.test(e.message)) throw e;
      }
    }
    throw last;
  }

  return {
    name: "elevenlabs",

    async subscription() {
      try {
        const r = await fetch(`${BASE}/v1/user/subscription`, { headers });
        if (!r.ok) return null;
        const s = await r.json();
        return { tier: s.tier, used: s.character_count, limit: s.character_limit, remaining: s.character_limit - s.character_count };
      } catch {
        return null;
      }
    },

    async music({ prompt, lengthMs, modelId = "music_v1", instrumental = true, format }) {
      const body = { prompt, music_length_ms: Math.round(lengthMs), model_id: modelId, force_instrumental: instrumental };
      const r = await best((f) => `/v1/music?output_format=${f}`, body, "music", format ? [format] : undefined);
      return { ...r, songId: r.headers["song-id"] ?? null };
    },

    async sfx({ text, duration, promptInfluence = 0.3, loop = false, modelId = "eleven_text_to_sound_v2", format }) {
      const body = { text, duration_seconds: duration, prompt_influence: promptInfluence, loop, model_id: modelId };
      return best((f) => `/v1/sound-generation?output_format=${f}`, body, "sound effect", format ? [format] : undefined);
    },
  };
}
