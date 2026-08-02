import { useCallback, useEffect, useRef, useState } from "react";

export type MediaGateError = { camera?: string; microphone?: string; generic?: string };

export function useMediaStream() {
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [requesting, setRequesting] = useState(false);
  const [errors, setErrors] = useState<MediaGateError>({});
  const streamRef = useRef<MediaStream | null>(null);

  const stopAll = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStream(null);
  }, []);

  const request = useCallback(async () => {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      setErrors({ generic: "This browser does not support camera and microphone access." });
      return false;
    }
    setRequesting(true);
    setErrors({});
    const next: MediaGateError = {};

    let camera: MediaStream | null = null;
    let mic: MediaStream | null = null;
    try {
      camera = await navigator.mediaDevices.getUserMedia({ video: true });
    } catch {
      next.camera = "Camera access is required for Realistic Interview.";
    }
    try {
      mic = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      next.microphone = "Microphone access is required for Realistic Interview.";
    }

    if (next.camera || next.microphone) {
      camera?.getTracks().forEach((t) => t.stop());
      mic?.getTracks().forEach((t) => t.stop());
      setErrors(next);
      setRequesting(false);
      return false;
    }

    const combined = new MediaStream([...camera!.getTracks(), ...mic!.getTracks()]);
    streamRef.current = combined;
    setStream(combined);
    setRequesting(false);
    return true;
  }, []);

  useEffect(() => stopAll, [stopAll]);

  return { stream, granted: !!stream, requesting, errors, request, stopAll };
}
