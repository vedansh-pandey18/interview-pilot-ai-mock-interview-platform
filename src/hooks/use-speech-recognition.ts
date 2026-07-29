import { useCallback, useEffect, useRef, useState } from "react";

/* eslint-disable @typescript-eslint/no-explicit-any */
type SR = any;

function getSpeechRecognition(): SR | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, SR>;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useSpeechRecognition(onTranscript: (text: string, isFinal: boolean) => void) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const recRef = useRef<SR | null>(null);
  const cbRef = useRef(onTranscript);
  cbRef.current = onTranscript;

  useEffect(() => {
    setSupported(!!getSpeechRecognition());
  }, []);

  const stop = useCallback(() => {
    try {
      recRef.current?.stop();
    } catch {
      /* no-op */
    }
    setListening(false);
  }, []);

  const start = useCallback(() => {
    const Ctor = getSpeechRecognition();
    if (!Ctor) {
      setError("Voice input is not supported in this browser.");
      return;
    }
    if (recRef.current) stop();
    setError(null);

    const rec: SR = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-US";

    rec.onresult = (event: SR) => {
      let interim = "";
      let final = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const r = event.results[i];
        if (r.isFinal) final += r[0].transcript;
        else interim += r[0].transcript;
      }
      if (final) cbRef.current(final, true);
      else if (interim) cbRef.current(interim, false);
    };

    rec.onerror = (event: SR) => {
      const code = event?.error;
      const messages: Record<string, string> = {
        "not-allowed": "Microphone permission was denied. Enable it in your browser settings.",
        "service-not-allowed": "Microphone permission was denied. Enable it in your browser settings.",
        "audio-capture": "No microphone was detected. Plug one in and try again.",
        "no-speech": "We didn't catch anything — try speaking again.",
        network: "Speech recognition lost its connection. Try again.",
        aborted: "",
      };
      const msg = messages[code] ?? "Voice input failed. You can keep typing your answer.";
      if (msg) setError(msg);
      setListening(false);
    };

    rec.onend = () => {
      recRef.current = null;
      setListening(false);
    };

    try {
      rec.start();
      recRef.current = rec;
      setListening(true);
    } catch {
      setError("Voice input could not start. You can keep typing your answer.");
      setListening(false);
    }
  }, [stop]);

  useEffect(() => {
    return () => {
      try {
        recRef.current?.abort?.();
      } catch {
        /* no-op */
      }
    };
  }, []);

  return { supported, listening, error, start, stop, clearError: () => setError(null) };
}
