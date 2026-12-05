// ElevenLabs text-to-speech provider. The voiceover tool talks only to this
// interface, so another TTS provider can be swapped in with the same shape:
//
//   models()        -> [{ id, name, maxChars, costPerChar }]
//   subscription()  -> { tier, used, limit, remaining } | null
//   voice(id)       -> { id, name, labels } | null
//   synthesize({ text, voiceId, modelId, settings, seed, languageCode, previousText, nextText, formats })
//                   -> { audio: Buffer, format, alignment, normalizedAlignment, requestId, characterCost }
//
// Endpoint: POST /v1/text-to-speech/{voice_id}/with-timestamps (character
// alignment). Formats are tried best-first; a tier that does not allow one
// gets a 4xx, which costs nothing, and the next format is tried.

const BASE = "https://api.elevenlabs.io";

export function elevenlabs({ apiKey }) {
  if (!apiKey) throw new Error("ELEVENLABS_API_KEY is missing (put it in .env)");
  const headers = { "xi-api-key": apiKey, "Content-Type": "application/json", Accept: "application/json" };

  async function getJSON(path) {
    const r = await fetch(BASE + path, { headers });
    const txt = await r.text();
    if (!r.ok) throw new Error(`ElevenLabs GET ${path} -> ${r.status}: ${txt.slice(0, 300)}`);
    return JSON.parse(txt);
  }

  return {
    name: "elevenlabs",

    async models() {
      const list = await getJSON("/v1/models");
      return list
        .filter((m) => m.can_do_text_to_speech)
        .map((m) => ({
          id: m.model_id,
          name: m.name,
          maxChars: m.max_characters_request_subscribed_user ?? m.max_characters_request_free_user,
          costPerChar: m.model_rates?.character_cost_multiplier ?? m.token_cost_factor ?? 1,
          canUseStyle: !!m.can_use_style,
          canUseSpeakerBoost: !!m.can_use_speaker_boost,
        }));
    },

    async subscription() {
      try {
        const s = await getJSON("/v1/user/subscription");
        return { tier: s.tier, used: s.character_count, limit: s.character_limit, remaining: s.character_limit - s.character_count };
      } catch {
        return null;
      }
    },

    async voice(id) {
      try {
        const v = await getJSON(`/v1/voices/${id}`);
        return { id: v.voice_id, name: v.name, labels: v.labels || {} };
      } catch {
        return null;
      }
    },

    async synthesize({ text, voiceId, modelId, settings, seed, languageCode, previousText, nextText, formats = ["pcm_44100", "mp3_44100_192", "mp3_44100_128"] }) {
      const body = { text, model_id: modelId, voice_settings: settings, seed };
      // ISO 639-1 code the model reads the text as (e.g. "sr" for Montenegrin/ijekavian text).
      if (languageCode) body.language_code = languageCode;
      if (previousText) body.previous_text = previousText;
      if (nextText) body.next_text = nextText;
      const refused = [];
      for (const fmt of formats) {
        const r = await fetch(`${BASE}/v1/text-to-speech/${voiceId}/with-timestamps?output_format=${fmt}`, {
          method: "POST",
          headers,
          body: JSON.stringify(body),
        });
        if (r.ok) {
          const j = await r.json();
          return {
            audio: Buffer.from(j.audio_base64, "base64"),
            format: fmt,
            alignment: j.alignment,
            normalizedAlignment: j.normalized_alignment,
            requestId: r.headers.get("request-id"),
            characterCost: Number(r.headers.get("character-cost") ?? r.headers.get("x-character-count") ?? NaN),
            refusedFormats: refused,
          };
        }
        const err = await r.text();
        // A format the plan does not allow: try the next one (no charge).
        if ([400, 401, 403, 422].includes(r.status) && /format|tier|subscription|plan|pcm|upgrade|not allowed|not available/i.test(err)) {
          refused.push(`${fmt} (${r.status})`);
          continue;
        }
        throw new Error(`ElevenLabs TTS ${r.status} (${fmt}): ${err.slice(0, 500)}`);
      }
      throw new Error(`ElevenLabs TTS: no output format allowed by this plan (${refused.join(", ")})`);
    },
  };
}
