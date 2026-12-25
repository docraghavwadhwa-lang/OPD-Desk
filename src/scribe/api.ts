import { supabase } from '../utils/supabase';
import { isNative } from '../utils/platform';
import { COMMON_COMPLAINTS, PAST_HISTORY_PRESETS, FAMILY_HISTORY_PRESETS, WORKING_DIAGNOSES_PRESETS } from '../data/clinicalPresets';
import { LAB_CATALOGUE } from '../data/labCatalogue';
import { BILINGUAL_ADVICE_PRESETS } from '../data/bilingualAdvice';
import type { ScribeLanguage, ScribeVisit } from './types';

/** The phone app has no server of its own, so it calls the live website's API. */
const API_BASE: string =
  import.meta.env.VITE_API_BASE || (isNative() ? 'https://opd-desk-theta.vercel.app' : '');

async function call<T>(payload: Record<string, unknown>): Promise<T> {
  const token = supabase ? (await supabase.auth.getSession()).data.session?.access_token : null;
  if (!token) throw new Error('Please sign in again.');
  const r = await fetch(`${API_BASE}/api/scribe`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(payload),
  });
  let data: any = null;
  try {
    data = await r.json();
  } catch {
    /* non-JSON error page */
  }
  if (!r.ok) throw new Error(data?.error || `Scribe server error (${r.status})`);
  return data as T;
}

const blobToBase64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result).split(',')[1] || '');
    fr.onerror = () => reject(fr.error);
    fr.readAsDataURL(blob);
  });

export interface SegmentResult {
  /** English text shown in the transcript and used to fill the sheet. */
  text: string;
  /** What Whisper heard, in the spoken language; fed back as context for the next segment. */
  original: string;
  warning?: string;
}

export async function transcribeSegment(
  blob: Blob,
  language: ScribeLanguage,
  context: string,
  englishContext = ''
): Promise<SegmentResult> {
  const audio = await blobToBase64(blob);
  const r = await call<Partial<SegmentResult>>({
    action: 'transcribe',
    audio,
    mimeType: blob.type || 'audio/webm',
    language,
    context,
    englishContext,
  });
  const text = r.text || '';
  return { text, original: r.original ?? text, warning: r.warning };
}

let vocabCache: unknown = null;
/** Preset names the AI should reuse so the form's chips light up exactly. */
const buildVocab = () =>
  (vocabCache ||= {
    complaints: COMMON_COMPLAINTS.map((c) => ({ name: c.name, pertinentQuestions: c.suggestedPertinent })),
    pastHistory: PAST_HISTORY_PRESETS,
    familyHistory: FAMILY_HISTORY_PRESETS,
    diagnoses: WORKING_DIAGNOSES_PRESETS,
    labTests: LAB_CATALOGUE.map((d) => ({ department: d.department, tests: d.categories.flatMap((c) => c.tests) })),
    advice: BILINGUAL_ADVICE_PRESETS.map((a) => ({ id: a.id, kind: a.category, text: a.english })),
  });

export async function extractVisit(transcript: string, language: ScribeLanguage): Promise<ScribeVisit> {
  const { visit } = await call<{ visit: ScribeVisit }>({
    action: 'extract',
    transcript,
    language,
    vocab: buildVocab(),
  });
  return visit;
}
