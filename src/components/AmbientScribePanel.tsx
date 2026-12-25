import React, { useEffect, useRef, useState } from 'react';
import { Mic, Pause, Play, Square, Sparkles, Loader2, ChevronDown, ChevronUp, ShieldCheck, AlertTriangle, Wand2 } from 'lucide-react';
import { SegmentRecorder, isRecordingSupported } from '../scribe/recorder';
import { transcribeSegment, extractVisit } from '../scribe/api';
import type { ScribeLanguage, ScribeVisit } from '../scribe/types';

type Phase = 'idle' | 'recording' | 'paused' | 'finishing';

interface Props {
  /** Merges the AI's reading of the conversation into the sheet; returns what was filled. */
  onApply: (visit: ScribeVisit) => string[];
}

// Spaced out so a day of OPD fits in the free AI plan's daily limits
const LIVE_FILL_EVERY_MS = 120000;
const SEGMENT_MS = 60000;
const LANG_KEY = 'opd_scribe_language';

const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export const AmbientScribePanel: React.FC<Props> = ({ onApply }) => {
  const [phase, setPhase] = useState<Phase>('idle');
  const [consent, setConsent] = useState(false);
  const [language, setLanguage] = useState<ScribeLanguage>(() => (localStorage.getItem(LANG_KEY) as ScribeLanguage) || 'en');
  const [transcript, setTranscript] = useState('');
  const [pendingSegments, setPendingSegments] = useState(0);
  const [filling, setFilling] = useState(false);
  const [filled, setFilled] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [seconds, setSeconds] = useState(0);
  const [showTranscript, setShowTranscript] = useState(true);

  const recRef = useRef<SegmentRecorder | null>(null);
  const segments = useRef<Map<number, string>>(new Map());
  // What was heard in the spoken language (Hindi), used as context for the next segment
  const originals = useRef<Map<number, string>>(new Map());
  const queue = useRef<Promise<void>>(Promise.resolve());
  const transcriptRef = useRef('');
  const lastFill = useRef({ at: 0, len: 0 });
  const fillingRef = useRef(false);
  const wakeLock = useRef<any>(null);
  const supported = isRecordingSupported();

  useEffect(() => localStorage.setItem(LANG_KEY, language), [language]);
  useEffect(() => {
    transcriptRef.current = transcript;
  }, [transcript]);

  // Consultation timer
  useEffect(() => {
    if (phase !== 'recording') return;
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [phase]);

  // Release the microphone if the doctor leaves the page mid-visit
  useEffect(
    () => () => {
      recRef.current?.stop();
      wakeLock.current?.release?.().catch(() => undefined);
    },
    []
  );

  const fillSheet = async (text = transcriptRef.current) => {
    if (!text.trim() || fillingRef.current) return;
    fillingRef.current = true;
    setFilling(true);
    setError(null);
    try {
      const visit = await extractVisit(text, language);
      const changes = onApply(visit);
      if (changes.length) setFilled((prev) => [...prev, ...changes]);
      lastFill.current = { at: Date.now(), len: text.length };
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not fill the sheet.');
    } finally {
      fillingRef.current = false;
      setFilling(false);
    }
  };

  const rebuildTranscript = () => {
    const ordered = [...segments.current.entries()].sort((a, b) => a[0] - b[0]).map(([, t]) => t).filter(Boolean);
    const text = ordered.join(' ');
    transcriptRef.current = text;
    setTranscript(text);
    return text;
  };

  const onSegment = (blob: Blob, index: number) => {
    setPendingSegments((n) => n + 1);
    queue.current = queue.current.then(async () => {
      try {
        const heard = [...originals.current.entries()].sort((a, b) => a[0] - b[0]).map(([, t]) => t).join(' ');
        const { text, original, warning } = await transcribeSegment(blob, language, heard.slice(-600), transcriptRef.current.slice(-600));
        segments.current.set(index, text);
        originals.current.set(index, original);
        if (warning) setError(`Shown in Hindi because translation failed: ${warning}`);
        const full = rebuildTranscript();
        // Live fill: refresh the sheet every ~2 min while the consultation goes on
        if (
          recRef.current &&
          Date.now() - lastFill.current.at > LIVE_FILL_EVERY_MS &&
          full.length - lastFill.current.len > 120
        ) {
          void fillSheet(full);
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : 'Transcription failed for part of the audio.');
      } finally {
        setPendingSegments((n) => n - 1);
      }
    });
  };

  const start = async () => {
    setError(null);
    try {
      if (!recRef.current) {
        // Continue numbering after any earlier recording of this visit
        const next = segments.current.size ? Math.max(...segments.current.keys()) + 1 : 0;
        recRef.current = new SegmentRecorder(onSegment, SEGMENT_MS, next);
        lastFill.current = { at: Date.now(), len: transcriptRef.current.length };
      }
      await recRef.current.start();
      setPhase('recording');
      try {
        wakeLock.current = await (navigator as any).wakeLock?.request('screen');
      } catch {
        /* screen may still dim on some phones */
      }
    } catch (e) {
      recRef.current = null;
      setError(
        e instanceof DOMException && e.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Allow the microphone for OPD Desk and try again.'
          : e instanceof Error
            ? e.message
            : 'Could not start the microphone.'
      );
    }
  };

  const pause = async () => {
    await recRef.current?.pause();
    setPhase('paused');
  };

  const finish = async () => {
    setPhase('finishing');
    const rec = recRef.current;
    recRef.current = null;
    await rec?.stop();
    wakeLock.current?.release?.().catch(() => undefined);
    wakeLock.current = null;
    await queue.current; // wait for the last words to be transcribed
    await fillSheet(transcriptRef.current);
    setPhase('idle');
  };

  const busy = pendingSegments > 0;
  const live = phase === 'recording' || phase === 'paused';

  if (!supported) {
    return (
      <div className="no-print card p-4 text-sm text-slate-600 flex items-start gap-2">
        <AlertTriangle className="w-4 h-4 mt-0.5 text-amber-500 shrink-0" />
        The AI scribe needs microphone recording, which this browser doesn't support. Try Chrome, Edge, Safari or the OPD Desk app.
      </div>
    );
  }

  return (
    <div className="no-print bg-white rounded-card shadow-card border border-brand-100 p-4 sm:p-5 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-brand-700 text-white flex items-center justify-center">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900 tracking-tight">AI Scribe</h2>
            <p className="text-xs text-slate-500">Listens to the consultation and fills this visit sheet. You review everything before printing.</p>
          </div>
        </div>
        <select
          value={language}
          onChange={(e) => setLanguage(e.target.value as ScribeLanguage)}
          disabled={live || phase === 'finishing'}
          className="field !w-auto !py-1.5 text-xs"
          aria-label="Conversation language"
        >
          <option value="en">Conversation in English</option>
          <option value="hi">Conversation in Hindi / Hinglish (English transcript)</option>
        </select>
      </div>

      {phase === 'idle' && !transcript && (
        <label className="flex items-start gap-2 text-sm text-slate-700 cursor-pointer">
          <input type="checkbox" className="mt-1 accent-brand-700" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>
            The patient has agreed to this consultation being recorded.
            <span className="block text-xs text-slate-500 mt-0.5 flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-brand-600" /> Audio is only used to write the transcript and is never stored.
            </span>
          </span>
        </label>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {phase === 'idle' && (
          <button type="button" className="btn-primary" disabled={!consent} onClick={start}>
            <Mic className="w-4 h-4" /> {transcript ? 'Continue listening' : 'Start listening'}
          </button>
        )}
        {phase === 'recording' && (
          <button type="button" className="btn-outline" onClick={pause}>
            <Pause className="w-4 h-4" /> Pause
          </button>
        )}
        {phase === 'paused' && (
          <button type="button" className="btn-outline" onClick={start}>
            <Play className="w-4 h-4" /> Resume
          </button>
        )}
        {live && (
          <button type="button" className="btn-primary" onClick={finish}>
            <Square className="w-4 h-4" /> Finish &amp; fill sheet
          </button>
        )}
        {phase === 'idle' && transcript && (
          <button type="button" className="btn-outline" disabled={filling} onClick={() => fillSheet()}>
            <Wand2 className="w-4 h-4" /> Fill sheet again
          </button>
        )}

        <div className="ml-auto flex items-center gap-3 text-xs font-semibold text-slate-600">
          {phase === 'recording' && (
            <span className="inline-flex items-center gap-1.5 text-red-600">
              <span className="w-2.5 h-2.5 rounded-full bg-red-600 animate-pulse" /> Listening {fmt(seconds)}
            </span>
          )}
          {phase === 'paused' && <span>Paused {fmt(seconds)}</span>}
          {(busy || phase === 'finishing') && !filling && (
            <span className="inline-flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Transcribing…
            </span>
          )}
          {filling && (
            <span className="inline-flex items-center gap-1.5 text-brand-700">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Filling the sheet…
            </span>
          )}
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-xl px-3 py-2 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> {error}
        </p>
      )}

      {(transcript || live) && (
        <div>
          <button
            type="button"
            onClick={() => setShowTranscript((v) => !v)}
            className="text-xs font-semibold text-slate-600 flex items-center gap-1"
          >
            {showTranscript ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />} Live transcript
          </button>
          {showTranscript && (
            <textarea
              className="field mt-2 min-h-[96px] max-h-64 text-sm leading-relaxed"
              value={transcript}
              readOnly={phase !== 'idle'}
              placeholder="Words appear here about once a minute while you talk…"
              onChange={(e) => {
                transcriptRef.current = e.target.value;
                setTranscript(e.target.value);
              }}
            />
          )}
          {phase === 'idle' && transcript && (
            <p className="text-[11px] text-slate-400 mt-1">You can correct the transcript and tap “Fill sheet again”. Only empty fields are filled; your edits are never overwritten.</p>
          )}
        </div>
      )}

      {filled.length > 0 && (
        <div className="rounded-xl bg-brand-50 border border-brand-100 p-3">
          <p className="text-xs font-bold text-brand-800 mb-2 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> AI filled {filled.length} item{filled.length === 1 ? '' : 's'}: please check them below
          </p>
          <div className="flex flex-wrap gap-1.5">
            {filled.map((c, i) => (
              <span key={i} className="text-[11px] bg-white border border-brand-100 text-slate-700 rounded-full px-2 py-0.5">
                {c}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
