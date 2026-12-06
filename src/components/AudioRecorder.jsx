/* Low-bitrate voice recorder for student quiz answers (Opus ~12 kbps, ~1.5 KB/s). */
import { useEffect, useRef, useState } from 'react';

const MIME_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/ogg;codecs=opus',
  'audio/webm',
  'audio/mp4',
];

function pickMimeType() {
  if (typeof window === 'undefined' || !window.MediaRecorder?.isTypeSupported) return '';
  return MIME_CANDIDATES.find((t) => window.MediaRecorder.isTypeSupported(t)) || '';
}

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

function fmtSize(bytes) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  return `${Math.round(bytes / 1024)} KB`;
}

export default function AudioRecorder({ value, uploadedName, maxSeconds = 60, onChange }) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState('');

  const recRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const startedAtRef = useRef(0);

  const stopTracks = () => {
    clearInterval(timerRef.current);
    timerRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => () => {
    if (recRef.current && recRef.current.state !== 'inactive') {
      try {
        recRef.current.stop();
      } catch {
        /* ignore */
      }
    }
    stopTracks();
  }, []);

  function stop() {
    clearInterval(timerRef.current);
    timerRef.current = null;
    if (recRef.current && recRef.current.state !== 'inactive') {
      recRef.current.stop();
    } else {
      stopTracks();
      setRecording(false);
    }
  }

  async function start() {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia || typeof window.MediaRecorder === 'undefined') {
      setError('Audio recording is not supported in this browser.');
      return;
    }

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 16000,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch {
      setError('Please allow microphone access · من فضلك اسمح باستخدام الميكروفون');
      return;
    }

    streamRef.current = stream;
    chunksRef.current = [];

    const mimeType = pickMimeType();
    let recorder;
    try {
      recorder = new MediaRecorder(stream, {
        ...(mimeType ? { mimeType } : {}),
        audioBitsPerSecond: 12000,
      });
    } catch {
      try {
        recorder = new MediaRecorder(stream);
      } catch {
        stopTracks();
        setError('Could not start microphone recorder.');
        return;
      }
    }

    recRef.current = recorder;
    startedAtRef.current = Date.now();
    setElapsed(0);
    setRecording(true);

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
    };

    recorder.onstop = () => {
      stopTracks();
      setRecording(false);
      const duration = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      const type = recorder.mimeType || mimeType || 'audio/webm';
      const blob = new Blob(chunksRef.current, { type });
      chunksRef.current = [];
      if (blob.size < 32) {
        setError('No sound recorded — try again.');
        return;
      }
      if (blob.size > 1024 * 1024) {
        setError('Recording is too large (max 1 MB). Please record a shorter answer.');
        return;
      }
      const url = URL.createObjectURL(blob);
      onChange({ blob, url, duration, size: blob.size });
    };

    recorder.onerror = () => {
      stopTracks();
      setRecording(false);
      setError('Recording failed — please try again.');
    };

    recorder.start();
    timerRef.current = setInterval(() => {
      const secs = (Date.now() - startedAtRef.current) / 1000;
      setElapsed(secs);
      if (secs >= maxSeconds) stop();
    }, 200);
  }

  const audioSrc = value?.url || (uploadedName ? `/uploads/${uploadedName}` : '');
  const pct = Math.min(100, (elapsed / maxSeconds) * 100);

  return (
    <div className="audio-box">
      {recording ? (
        <div className="audio-recording">
          <div className="audio-rec-head">
            <span className="rec-dot" />
            <span>Recording… · جاري التسجيل</span>
            <b className="rec-time">{fmtTime(elapsed)} / {fmtTime(maxSeconds)}</b>
          </div>
          <div className="rec-bar"><i style={{ width: pct + '%' }} /></div>
          <button type="button" className="btn audio-stop" onClick={stop}>
            ⏹ Stop · إيقاف
          </button>
        </div>
      ) : audioSrc ? (
        <div className="audio-done">
          <audio controls src={audioSrc} className="audio-player" />
          <div className="audio-meta">
            <span>
              {value?.duration ? `${fmtTime(value.duration)} · ` : ''}
              {value?.size ? fmtSize(value.size) : 'Saved'}
            </span>
            <div className="audio-actions">
              <button type="button" className="btn small light" onClick={start}>
                🔄 Re-record · إعادة
              </button>
              <button type="button" className="btn small light" onClick={() => onChange(null)} aria-label="Delete recording">
                🗑
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="audio-idle">
          <button type="button" className="btn audio-start" onClick={start}>
            🎤 Tap to record · اضغط للتسجيل
          </button>
          <span className="audio-hint">Max {maxSeconds}s · بحد أقصى {maxSeconds} ثانية</span>
        </div>
      )}
      {error && <div className="field-error">{error}</div>}
    </div>
  );
}
