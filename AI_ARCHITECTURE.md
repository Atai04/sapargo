# SaparGo AI — Architecture, Models, Security & Cost Governance

## 1. Selected Supported OpenAI Models
- **Text, Tool-Calling Planner & Vision:** `gpt-4o-mini` (overrideable via `OPENAI_MODEL` env or `ai_settings.default_text_model`). Supports structured JSON outputs, function/tool calling, SSE streaming, and multimodal image understanding.
- **Real-Time Speech-to-Speech Voice:** `gpt-4o-realtime-preview` (overrideable via `OPENAI_REALTIME_MODEL` env or `ai_settings.voice_model`). Uses WebRTC transport with server-issued ephemeral client secrets and `whisper-1` input audio transcription.

## 2. Security & Secret Isolation
- `process.env.OPENAI_API_KEY` is read **exclusively in server-side Route Handlers** (`/api/ai/planner`, `/api/ai/health`, `/api/ai/realtime/session`, `/api/support/chat`).
- Browser WebRTC voice sessions receive ONLY short-lived ephemeral `client_secret` tokens minted by `POST /api/ai/realtime/session`.
- Uploaded vision photos are compressed on-device (`<=1024px`, JPEG 0.82), stripping EXIF GPS/camera metadata, and validated server-side for MIME (`jpeg/png/webp`) and size (`<=2 MB`).

## 3. WebRTC Voice & Barge-In Interruption Architecture
- **Transport:** Browser `RTCPeerConnection` + `RTCDataChannel("oai-events")` negotiated via SDP against `https://api.openai.com/v1/realtime`.
- **Audio Capture:** `echoCancellation: true`, `noiseSuppression: true`, `autoGainControl: true` + real `AnalyserNode` RMS audio-reactive orb.
- **State Machine:** `IDLE -> REQUESTING_PERMISSION -> CONNECTING -> READY -> LISTENING -> PROCESSING -> SPEAKING -> INTERRUPTED -> MUTED -> RECONNECTING -> ERROR -> DISCONNECTED`.
- **Barge-In:** On `input_audio_buffer.speech_started` during `SPEAKING`, immediately mutes remote audio playback and sends `{ type: "response.cancel" }` over `oai-events`.
- **Resource Cleanup:** Stops all `MediaStreamTrack`s, closes `AudioContext`, `RTCDataChannel`, and `RTCPeerConnection` on close, timeout (`max_voice_seconds`), or unmount.

## 4. Persistent Memory & Distributed Cost Controls
- **Migration:** `packages/db/supabase/migrations/20261213000012_ai_intelligence_platform.sql`
  - `ai_conversations`, `ai_messages`, `ai_user_preferences` (strict `user_id = auth.uid()` RLS + Temporary Chat mode + Delete History).
  - `ai_usage_events` & `ai_settings` (admin-only RLS, live spend caps, guest/user daily quotas, emergency kill-switches in `/admin` → **SaparGo AI & Maliyet**).
- **Budget Honesty:** `calculateDeterministicTripBudget()` returns explicit `VERIFIED_WITHIN_BUDGET | ESTIMATED_WITHIN_BUDGET | OVER_BUDGET | INCOMPLETE_PRICING | UNKNOWN`.
