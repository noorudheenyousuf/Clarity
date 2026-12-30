"use client";

import * as React from "react";

const MAX_SECONDS = 60;
const RATE = 16_000;

/** Re-encodes a recording as 16 kHz mono WAV, a format Gemini accepts. */
async function toWavBase64(blob: Blob): Promise<string> {
  const context = new AudioContext();
  const source = await context.decodeAudioData(await blob.arrayBuffer());
  await context.close();
  const offline = new OfflineAudioContext(
    1,
    Math.ceil(Math.min(source.duration, MAX_SECONDS) * RATE),
    RATE
  );
  const node = offline.createBufferSource();
  node.buffer = source;
  node.connect(offline.destination);
  node.start();
  const samples = (await offline.startRendering()).getChannelData(0);

  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (at: number, value: string) =>
    [...value].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, RATE, true);
  view.setUint32(28, RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples.length * 2, true);
  samples.forEach((s, i) =>
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true)
  );

  let binary = "";
  const bytes = new Uint8Array(view.buffer);
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

/** Tap to start, tap to stop; hands back the recording as base64 WAV. */
export function useRecorder(
  onDone: (wav: string) => void,
  onError: (message: string) => void
) {
  const [recording, setRecording] = React.useState(false);
  const recorder = React.useRef<MediaRecorder | null>(null);
  const timer = React.useRef<number | undefined>(undefined);
  const discard = React.useRef(false);

  const stop = React.useCallback(() => {
    if (recorder.current?.state === "recording") recorder.current.stop();
  }, []);

  // Leaving the screen must release the microphone without sending.
  React.useEffect(() => {
    discard.current = false;
    return () => {
      discard.current = true;
      stop();
    };
  }, [stop]);

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const chunks: Blob[] = [];
      const next = new MediaRecorder(stream);
      next.ondataavailable = (e) => chunks.push(e.data);
      next.onstop = () => {
        window.clearTimeout(timer.current);
        stream.getTracks().forEach((t) => t.stop());
        setRecording(false);
        if (discard.current) return;
        toWavBase64(new Blob(chunks, { type: next.mimeType }))
          .then(onDone)
          .catch(() => onError("Could not read the recording. Please retry."));
      };
      recorder.current = next;
      next.start();
      timer.current = window.setTimeout(stop, MAX_SECONDS * 1000);
      setRecording(true);
    } catch {
      onError("Microphone is not available. Allow it in the browser settings.");
    }
  }

  return { recording, toggle: () => (recording ? stop() : void start()) };
}
