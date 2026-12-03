import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PHRASE_CARDS } from "../packages/shared/src/offline-kit.ts";

/**
 * Generates studio-quality offline MP3 phrase audio using ElevenLabs eleven_v3
 * (supports native Kyrgyz `ky` and Russian `ru`).
 *
 * Usage:
 *   ELEVENLABS_API_KEY=sk_... node scripts/generate-phrase-audio.ts
 *   node scripts/generate-phrase-audio.ts --force
 *   node scripts/generate-phrase-audio.ts --only=hello-ky
 */

const ROOT_DIR = path.resolve(import.meta.dirname, "..");
const OUTPUT_DIR = path.join(ROOT_DIR, "apps/web/public/audio/phrases");
const ENV_LOCAL_PATH = path.join(ROOT_DIR, "apps/web/.env.local");

// Default high-clarity multilingual voices for ElevenLabs v3
const DEFAULT_VOICE_ID = "EXAVITQu4vr4xnSDxMaL"; // Sarah — clear, warm multilingual v3 voice
const MODEL_ID = "eleven_v3";

function loadEnvLocalKey(keyName: string): string | undefined {
  if (process.env[keyName]) return process.env[keyName];
  if (!existsSync(ENV_LOCAL_PATH)) return undefined;
  const content = readFileSync(ENV_LOCAL_PATH, "utf8");
  for (const line of content.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const k = trimmed.slice(0, eqIdx).trim();
    if (k === keyName) {
      return trimmed
        .slice(eqIdx + 1)
        .trim()
        .replace(/^["']|["']$/g, "");
    }
  }
  return undefined;
}

async function resolveBestVoiceId(apiKey: string): Promise<string> {
  const explicit = loadEnvLocalKey("ELEVENLABS_VOICE_ID");
  if (explicit) return explicit;

  try {
    const res = await fetch("https://api.elevenlabs.io/v1/voices", {
      headers: { "xi-api-key": apiKey },
    });
    if (res.ok) {
      const data = (await res.json()) as {
        voices?: { voice_id: string; name: string; labels?: Record<string, string> }[];
      };
      const voices = data.voices ?? [];
      // Prefer a Kyrgyz / Central Asian voice if the user added one to their library
      const kyrgyzVoice = voices.find((v) => {
        const hay = `${v.name} ${JSON.stringify(v.labels ?? {})}`.toLowerCase();
        return hay.includes("kyrgyz") || hay.includes("turkish") || hay.includes("kazakh");
      });
      if (kyrgyzVoice) {
        console.log(`🎙️ Using library voice: ${kyrgyzVoice.name} (${kyrgyzVoice.voice_id})`);
        return kyrgyzVoice.voice_id;
      }
      // Prefer Sarah / Rachel / George from available voices
      const preferred =
        voices.find((v) => v.voice_id === DEFAULT_VOICE_ID) ??
        voices.find((v) => v.name.toLowerCase().includes("sarah")) ??
        voices.find((v) => v.name.toLowerCase().includes("rachel")) ??
        voices[0];
      if (preferred) {
        console.log(`🎙️ Using voice: ${preferred.name} (${preferred.voice_id})`);
        return preferred.voice_id;
      }
    }
  } catch {
    // Fall back to default voice ID
  }

  return DEFAULT_VOICE_ID;
}

async function synthesizeMp3(params: {
  apiKey: string;
  voiceId: string;
  text: string;
  languageCode: "ky" | "ru";
}): Promise<Buffer> {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${params.voiceId}?output_format=mp3_44100_128`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "xi-api-key": params.apiKey,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text: params.text,
      model_id: MODEL_ID,
      language_code: params.languageCode,
      voice_settings: {
        stability: 0.5,
        similarity_boost: 0.75,
        style: 0.15,
        use_speaker_boost: true,
      },
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`ElevenLabs HTTP ${response.status}: ${errBody}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return Buffer.from(arrayBuffer);
}

async function main() {
  const apiKey = loadEnvLocalKey("ELEVENLABS_API_KEY");
  if (!apiKey) {
    console.error(
      "❌ ELEVENLABS_API_KEY bulunamadı.\n" +
        "   apps/web/.env.local dosyasına ELEVENLABS_API_KEY=sk_... ekleyin veya:\n" +
        "   ELEVENLABS_API_KEY=sk_... node scripts/generate-phrase-audio.ts",
    );
    process.exit(1);
  }

  const force = process.argv.includes("--force");
  const onlyArg = process.argv.find((a) => a.startsWith("--only="))?.slice("--only=".length);

  mkdirSync(OUTPUT_DIR, { recursive: true });
  const voiceId = await resolveBestVoiceId(apiKey);

  const jobs: { id: string; text: string; languageCode: "ky" | "ru" }[] = [];
  for (const card of PHRASE_CARDS) {
    jobs.push({ id: `${card.id}-ky`, text: card.kyrgyz, languageCode: "ky" });
    jobs.push({ id: `${card.id}-ru`, text: card.russian, languageCode: "ru" });
  }

  const filtered = onlyArg ? jobs.filter((j) => j.id === onlyArg) : jobs;
  console.log(`🔊 Generating ${filtered.length} phrase audio files with ${MODEL_ID}...\n`);

  let generated = 0;
  let skipped = 0;

  for (const job of filtered) {
    const outPath = path.join(OUTPUT_DIR, `${job.id}.mp3`);
    if (!force && existsSync(outPath)) {
      console.log(`⏭️  Skipped (exists): ${job.id}.mp3`);
      skipped += 1;
      continue;
    }

    process.stdout.write(`⏳ [${job.languageCode.toUpperCase()}] ${job.id}.mp3 — "${job.text}" ... `);
    const buffer = await synthesizeMp3({
      apiKey,
      voiceId,
      text: job.text,
      languageCode: job.languageCode,
    });
    writeFileSync(outPath, buffer);
    generated += 1;
    console.log(`✅ (${(buffer.length / 1024).toFixed(1)} KB)`);
  }

  console.log(`\n✨ Done! Generated: ${generated}, Skipped: ${skipped}`);
  console.log(`📁 Output folder: ${OUTPUT_DIR}`);
}

main().catch((err) => {
  console.error("\n❌ Error:", err instanceof Error ? err.message : err);
  process.exit(1);
});
