"use client";

import type { SupportedLocale } from "@sapargo/i18n";
import {
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { labels } from "@/lib/services";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceState =
  | "IDLE"
  | "REQUESTING_PERMISSION"
  | "CONNECTING"
  | "READY"
  | "LISTENING"
  | "PROCESSING"
  | "SPEAKING"
  | "INTERRUPTED"
  | "MUTED"
  | "RECONNECTING"
  | "ERROR"
  | "DISCONNECTED";

interface TranscriptEntry {
  id: string;
  role: "user" | "assistant";
  text: string;
}

const VOICES = ["coral", "alloy", "ash", "ballad", "echo", "sage", "shimmer", "verse"] as const;

export function SaparGoVoiceModal({
  open,
  locale,
  onClose,
  onSwitchToText,
}: {
  open: boolean;
  locale: SupportedLocale;
  onClose: () => void;
  onSwitchToText?: () => void;
}) {
  const pathname = usePathname() ?? "/";
  const [voiceState, setVoiceState] = useState<VoiceState>("IDLE");
  const [selectedVoice, setSelectedVoice] = useState<(typeof VOICES)[number]>("coral");
  const [micMuted, setMicMuted] = useState(false);
  const [speakerMuted, setSpeakerMuted] = useState(false);
  const [showTranscript, setShowTranscript] = useState(false);
  const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState(0);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [maxDurationSeconds, setMaxDurationSeconds] = useState(300);
  const [connectMs, setConnectMs] = useState<number | null>(null);

  const pcRef = useRef<RTCPeerConnection | null>(null);
  const dcRef = useRef<RTCDataChannel | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);
  const stateRef = useRef<VoiceState>("IDLE");

  useEffect(() => {
    stateRef.current = voiceState;
  }, [voiceState]);

  const cleanupResources = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (dcRef.current) {
      try {
        dcRef.current.close();
      } catch {
        // ignore
      }
      dcRef.current = null;
    }
    if (pcRef.current) {
      try {
        pcRef.current.close();
      } catch {
        // ignore
      }
      pcRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.srcObject = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  const handleEndSession = useCallback(() => {
    cleanupResources();
    setVoiceState("DISCONNECTED");
    onClose();
  }, [cleanupResources, onClose]);

  // Real audio-reactive RMS meter (never fakes speech motion)
  const startAudioMeter = useCallback((stream: MediaStream) => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      audioCtxRef.current = ctx;
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      const data = new Uint8Array(analyser.frequencyBinCount);

      const tick = () => {
        analyser.getByteTimeDomainData(data);
        let sumSq = 0;
        for (let i = 0; i < data.length; i++) {
          const norm = (data[i]! - 128) / 128;
          sumSq += norm * norm;
        }
        const rms = Math.sqrt(sumSq / data.length);
        setAudioLevel(Math.min(1, rms * 4.5));
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    } catch {
      // gracefully skip visualizer if AudioContext unavailable
    }
  }, []);

  const startVoiceSession = useCallback(async () => {
    cleanupResources();
    setErrorMsg(null);
    setElapsedSeconds(0);
    setConnectMs(null);

    if (typeof window === "undefined" || !navigator.mediaDevices?.getUserMedia || !window.RTCPeerConnection) {
      setVoiceState("ERROR");
      setErrorMsg("Real-time WebRTC voice is not supported in this browser. Switch to text chat.");
      return;
    }

    const connectStarted = performance.now();
    setVoiceState("REQUESTING_PERMISSION");

    let localStream: MediaStream;
    try {
      localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = localStream;
    } catch {
      setVoiceState("ERROR");
      setErrorMsg("Microphone permission was denied. Allow microphone access or switch to text chat.");
      return;
    }

    setVoiceState("CONNECTING");
    try {
      const sessionRes = await fetch("/api/ai/realtime/session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale, voice: selectedVoice, pathname }),
      });
      const sessionJson = (await sessionRes.json()) as {
        clientSecret?: string;
        model?: string;
        maxDurationSeconds?: number;
        error?: string;
      };

      if (!sessionRes.ok || !sessionJson.clientSecret) {
        cleanupResources();
        setVoiceState("ERROR");
        setErrorMsg(sessionJson.error || "Could not start voice session.");
        return;
      }

      const maxSec = sessionJson.maxDurationSeconds ?? 300;
      setMaxDurationSeconds(maxSec);

      const pc = new RTCPeerConnection();
      pcRef.current = pc;

      // Remote assistant audio playback
      const remoteAudio = audioElRef.current ?? new Audio();
      remoteAudio.autoplay = true;
      remoteAudio.muted = speakerMuted;
      audioElRef.current = remoteAudio;

      pc.ontrack = (event) => {
        remoteAudio.srcObject = event.streams[0] ?? null;
      };

      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed" || pc.connectionState === "disconnected") {
          setVoiceState("RECONNECTING");
        }
      };

      for (const track of localStream.getAudioTracks()) {
        pc.addTrack(track, localStream);
      }

      // OpenAI Realtime Events Data Channel (transcripts + barge-in interruption)
      const dc = pc.createDataChannel("oai-events");
      dcRef.current = dc;

      dc.onopen = () => {
        setConnectMs(Math.round(performance.now() - connectStarted));
        setVoiceState("READY");
        startAudioMeter(localStream);

        timerRef.current = window.setInterval(() => {
          setElapsedSeconds((prev) => {
            if (prev + 1 >= maxSec) {
              handleEndSession();
              return maxSec;
            }
            return prev + 1;
          });
        }, 1000);
      };

      dc.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as {
            type?: string;
            transcript?: string;
            delta?: string;
            item_id?: string;
          };

          if (msg.type === "input_audio_buffer.speech_started") {
            // Immediate local barge-in interruption if assistant is currently speaking
            if (stateRef.current === "SPEAKING") {
              setVoiceState("INTERRUPTED");
              if (audioElRef.current) {
                audioElRef.current.muted = true;
                window.setTimeout(() => {
                  if (audioElRef.current && !speakerMuted) {
                    audioElRef.current.muted = false;
                  }
                }, 250);
              }
              if (dc.readyState === "open") {
                dc.send(JSON.stringify({ type: "response.cancel" }));
              }
            }
            setVoiceState("LISTENING");
          } else if (msg.type === "input_audio_buffer.speech_stopped") {
            setVoiceState("PROCESSING");
          } else if (msg.type === "response.audio.delta") {
            setVoiceState("SPEAKING");
          } else if (msg.type === "response.done") {
            setVoiceState((prev) => (prev === "MUTED" ? "MUTED" : "READY"));
          } else if (msg.type === "conversation.item.input_audio_transcription.completed" && msg.transcript) {
            setTranscript((prev) => [
              ...prev,
              { id: msg.item_id || `u-${Date.now()}`, role: "user", text: msg.transcript!.trim() },
            ]);
          } else if (msg.type === "response.audio_transcript.done" && msg.transcript) {
            setTranscript((prev) => [
              ...prev,
              { id: msg.item_id || `a-${Date.now()}`, role: "assistant", text: msg.transcript!.trim() },
            ]);
          }
        } catch {
          // ignore non-JSON event frames
        }
      };

      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);

      const sdpRes = await fetch(
        `https://api.openai.com/v1/realtime?model=${encodeURIComponent(sessionJson.model || "gpt-4o-realtime-preview")}`,
        {
          method: "POST",
          body: offer.sdp,
          headers: {
            Authorization: `Bearer ${sessionJson.clientSecret}`,
            "Content-Type": "application/sdp",
          },
        },
      );

      if (!sdpRes.ok) {
        throw new Error(`WebRTC SDP negotiation failed (HTTP ${sdpRes.status})`);
      }

      const answerSdp = await sdpRes.text();
      await pc.setRemoteDescription({ type: "answer", sdp: answerSdp });
    } catch (err) {
      cleanupResources();
      setVoiceState("ERROR");
      setErrorMsg(err instanceof Error ? err.message : "Voice connection error.");
    }
  }, [cleanupResources, handleEndSession, locale, pathname, selectedVoice, speakerMuted, startAudioMeter]);

  useEffect(() => {
    if (open) {
      void startVoiceSession();
    } else {
      cleanupResources();
      setVoiceState("IDLE");
    }
    return () => {
      cleanupResources();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function toggleMicMute() {
    const next = !micMuted;
    setMicMuted(next);
    if (streamRef.current) {
      for (const track of streamRef.current.getAudioTracks()) {
        track.enabled = !next;
      }
    }
    setVoiceState(next ? "MUTED" : "READY");
  }

  function toggleSpeakerMute() {
    const next = !speakerMuted;
    setSpeakerMuted(next);
    if (audioElRef.current) {
      audioElRef.current.muted = next;
    }
  }

  if (!open) return null;

  const orbScale = 1 + audioLevel * 0.28;
  const orbColor =
    voiceState === "ERROR"
      ? "from-rose-500 to-amber-500"
      : voiceState === "MUTED"
        ? "from-slate-500 to-slate-700"
        : voiceState === "LISTENING"
          ? "from-emerald-400 to-teal-500"
          : voiceState === "SPEAKING"
            ? "from-cyan-300 to-teal-500"
            : "from-teal-400 to-emerald-700";

  const mins = Math.floor(elapsedSeconds / 60);
  const secs = String(elapsedSeconds % 60).padStart(2, "0");

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="SaparGo Real-Time Voice Assistant"
      className="fixed inset-0 z-50 flex flex-col justify-between bg-gradient-to-b from-[#04211d] via-[#062d28] to-[#041418] p-5 text-white sm:p-8"
    >
      {/* Top Bar */}
      <div className="mx-auto flex w-full max-w-2xl items-center justify-between gap-3">
        <div>
          <div className="text-sm font-black tracking-tight text-white">SaparGo AI Voice</div>
          <div className="text-[11px] text-teal-200/80">
            {voiceState} · {mins}:{secs} / {Math.floor(maxDurationSeconds / 60)}:00
            {connectMs !== null ? ` · ${connectMs}ms connect` : ""}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label="Voice selection"
            value={selectedVoice}
            onChange={(e) => setSelectedVoice(e.target.value as (typeof VOICES)[number])}
            className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-bold text-white outline-none"
          >
            {VOICES.map((v) => (
              <option key={v} value={v} className="bg-[#062d28]">
                Voice: {v}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleEndSession}
            aria-label="Close voice assistant"
            className="rounded-full bg-white/10 p-2 text-slate-200 hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Center Audio-Reactive Mountain Orb */}
      <div className="mx-auto flex max-w-md flex-col items-center text-center">
        <div className="relative flex h-52 w-52 items-center justify-center">
          <div
            style={{ transform: `scale(${orbScale})` }}
            className={`h-36 w-36 rounded-full bg-gradient-to-br ${orbColor} shadow-[0_0_80px_rgba(13,148,136,0.55)] transition-transform duration-75 motion-reduce:transform-none`}
          />
        </div>

        <p className="mt-4 text-base font-extrabold text-white">
          {voiceState === "CONNECTING" || voiceState === "REQUESTING_PERMISSION"
            ? "Connecting real-time voice..."
            : voiceState === "LISTENING"
              ? "Listening..."
              : voiceState === "SPEAKING"
                ? "Speaking (interrupt anytime)..."
                : voiceState === "MUTED"
                  ? "Microphone muted"
                  : voiceState === "ERROR"
                    ? "Voice unavailable"
                    : "Ready — speak naturally in any language"}
        </p>

        <a className="mt-3 inline-block text-sm text-teal-300 underline" href={`/${locale}/transport`} onClick={() => handleEndSession()}>{labels[locale][0]}</a>
        {errorMsg && (
          <div className="mt-3 rounded-2xl border border-rose-400/35 bg-rose-500/15 px-4 py-2.5 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        {showTranscript && (
          <div className="mt-4 max-h-40 w-full space-y-2 overflow-y-auto rounded-2xl border border-white/15 bg-black/30 p-3 text-start text-xs">
            {transcript.length === 0 ? (
              <p className="text-slate-400">Live transcript will appear here as you speak.</p>
            ) : (
              transcript.map((item) => (
                <div key={item.id} className={item.role === "user" ? "text-teal-200" : "text-white"}>
                  <b>{item.role === "user" ? "You: " : "SaparGo: "}</b>
                  {item.text}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Bottom Controls */}
      <div className="mx-auto flex w-full max-w-md items-center justify-center gap-3 pb-[env(safe-area-inset-bottom)]">
        <button
          type="button"
          onClick={toggleMicMute}
          aria-label={micMuted ? "Unmute microphone" : "Mute microphone"}
          className={`flex h-12 w-12 items-center justify-center rounded-full border transition ${
            micMuted
              ? "border-amber-400/50 bg-amber-500/20 text-amber-200"
              : "border-white/20 bg-white/10 text-white hover:bg-white/20"
          }`}
        >
          {micMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
        </button>

        <button
          type="button"
          onClick={toggleSpeakerMute}
          aria-label={speakerMuted ? "Unmute speaker" : "Mute speaker"}
          className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white hover:bg-white/20"
        >
          {speakerMuted ? <VolumeX className="h-5 w-5" /> : <Volume2 className="h-5 w-5" />}
        </button>

        <button
          type="button"
          onClick={() => setShowTranscript((v) => !v)}
          aria-label="Toggle live transcript"
          className={`flex h-12 w-12 items-center justify-center rounded-full border transition ${
            showTranscript
              ? "border-teal-400 bg-teal-500/25 text-teal-200"
              : "border-white/20 bg-white/10 text-white hover:bg-white/20"
          }`}
        >
          <MessageSquare className="h-5 w-5" />
        </button>

        {onSwitchToText && (
          <button
            type="button"
            onClick={() => {
              handleEndSession();
              onSwitchToText();
            }}
            className="rounded-full border border-white/20 bg-white/10 px-4 py-3 text-xs font-bold text-white hover:bg-white/20"
          >
            Text
          </button>
        )}

        <button
          type="button"
          onClick={handleEndSession}
          aria-label="End voice conversation"
          className="flex h-12 w-12 items-center justify-center rounded-full bg-rose-600 text-white shadow-lg hover:bg-rose-500"
        >
          <PhoneOff className="h-5 w-5" />
        </button>
      </div>
    </div>
  );
}
