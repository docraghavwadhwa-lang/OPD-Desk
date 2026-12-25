// OPD Desk ambient scribe: one Vercel Function, two actions.
//   POST /api/scribe  { action: "transcribe", audio: <base64>, mimeType, language, context }
//   POST /api/scribe  { action: "extract", transcript, language, vocab }
// Only signed-in, approved doctors can call it. Audio is never stored.
// Needs OPENAI_API_KEY in Vercel > Settings > Environment Variables.

// Public Supabase settings (same values as .env.production; protected by row-level security)
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://ithecajagtmulybfqfak.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml0aGVjYWphZ3RtdWx5YmZxZmFrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwMjc2NTksImV4cCI6MjExMTYwMzY1OX0.MSl5x-ZXlZZbidnMdWzogps8kgfP9mFAqvPNP-GVy4A';
const TRANSCRIBE_MODEL = process.env.OPENAI_TRANSCRIBE_MODEL || 'gpt-4o-transcribe';
const EXTRACT_MODEL = process.env.OPENAI_EXTRACT_MODEL || 'gpt-4.1';

type Req = { method?: string; headers: Record<string, string | string[] | undefined>; body?: any };
type Res = {
  status: (code: number) => Res;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
};

const fail = (res: Res, code: number, error: string) => res.status(code).json({ error });

async function requireActiveDoctor(req: Req): Promise<string | null> {
  const auth = String(req.headers.authorization || '');
  if (!auth.startsWith('Bearer ')) return null;
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: auth };
  const u = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers });
  if (!u.ok) return null;
  const user = (await u.json()) as { id?: string };
  if (!user.id) return null;
  const p = await fetch(`${SUPABASE_URL}/rest/v1/profiles?id=eq.${user.id}&select=status`, { headers });
  if (!p.ok) return null;
  const rows = (await p.json()) as { status?: string }[];
  return rows[0]?.status === 'active' ? user.id : null;
}

const extFor = (mime: string) =>
  mime.includes('mp4') || mime.includes('m4a') || mime.includes('aac') ? 'm4a'
  : mime.includes('ogg') ? 'ogg'
  : mime.includes('wav') ? 'wav'
  : mime.includes('mpeg') ? 'mp3'
  : 'webm';

async function transcribe(body: any, key: string) {
  const audio = Buffer.from(String(body.audio || ''), 'base64');
  if (audio.length < 1000) return { text: '' }; // silence / empty segment
  const mime = String(body.mimeType || 'audio/webm').split(';')[0];
  const hindi = body.language === 'hi';
  const form = new FormData();
  form.append('file', new Blob([audio], { type: mime }), `segment.${extFor(mime)}`);
  form.append('model', TRANSCRIBE_MODEL);
  form.append('response_format', 'json');
  if (!hindi) form.append('language', 'en');
  const context = String(body.context || '').slice(-600);
  form.append(
    'prompt',
    (hindi
      ? 'OPD consultation in India between a doctor and a patient, in Hindi or mixed Hindi-English (Hinglish). Keep medicine names, doses and test names exactly as spoken. '
      : 'OPD consultation in India between a doctor and a patient, in English with Indian accents. Medical terms, medicine names, doses and lab test names. ') +
      (context ? `Previous: ${context}` : '')
  );
  const r = await fetch('https://api.openai.com/v1/audio/transcriptions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });
  if (!r.ok) throw new Error(`Transcription failed (${r.status}): ${(await r.text()).slice(0, 300)}`);
  const j = (await r.json()) as { text?: string };
  return { text: (j.text || '').trim() };
}

const str = { type: 'string' };
const arr = (items: object) => ({ type: 'array', items });
const obj = (properties: Record<string, object>) => ({
  type: 'object',
  additionalProperties: false,
  properties,
  required: Object.keys(properties),
});
const en = (values: string[]) => ({ type: 'string', enum: values });

const SCHEMA = obj({
  patient: obj({
    fullName: str,
    ageYears: str,
    sex: en(['Male', 'Female', 'Other', '']),
    occupation: str,
    address: str,
    knownAllergies: str,
    isPregnant: en(['Yes', 'No', '']),
  }),
  chiefComplaints: arr(
    obj({ name: str, duration: str, onsetCourse: str, aggravating: str, relieving: str, others: str })
  ),
  pertinentHistory: arr(obj({ label: str, status: en(['yes', 'no']) })),
  pastHistory: obj({ selected: arr(str), others: str }),
  familyHistory: obj({ selected: arr(str), others: str }),
  vitals: obj({ bp: str, pulse: str, temp: str, tempUnit: en(['°F', '°C', '']), spo2: str, rr: str, weightKg: str, heightCm: str }),
  exam: obj({
    generalExamStatus: en(['Normal', 'Abnormal', '']),
    generalExamNotes: str,
    cvs: str,
    rs: str,
    pa: str,
    cns: str,
    examOthers: str,
  }),
  diagnosis: obj({ selected: arr(str), others: str }),
  medications: arr(
    obj({
      genericName: str,
      brandName: str,
      dosageForm: en(['Tab', 'Cap', 'Syp', 'Inj', 'Drops', 'Oint', 'Inhaler', 'Powder', 'Others']),
      strength: str,
      dose: str,
      frequency: str,
      timing: str,
      duration: str,
      totalQuantity: str,
      instructions: str,
    })
  ),
  labTests: arr(obj({ testName: str, department: en(['Biochemistry', 'Pathology', 'Microbiology']) })),
  advice: obj({ generalAdviceIds: arr(str), redFlagIds: arr(str), customAdvice: str, followUp: str }),
  remarks: str,
});

const SYSTEM = `You are a careful medical scribe for an Indian OPD (outpatient) clinic.
You receive the transcript of a consultation between a doctor and a patient (sometimes a relative speaks for the patient).
Speakers are not labelled: work out who is speaking from context.
Fill the OPD visit sheet in ENGLISH, even when the conversation is in Hindi or Hinglish (translate faithfully).

Rules:
- Only record what was actually said. Never guess, never invent. Leave a string "" or an array [] when not mentioned.
- Doctor's spoken instructions count, including dictation such as "BP 130 by 85", "add CBC and LFT", "diagnosis viral fever", "follow up after 5 days".
- When the conversation corrects itself, use the latest statement.
- Prefer the EXACT names from the provided lists (complaints, pertinent history, past/family history, diagnoses, lab tests, advice ids). Use a free-text name only when nothing in the list fits.
- Chief complaints: one entry per complaint with duration ("3 days"), onset/course, aggravating and relieving factors, and other qualifiers, each short.
- Pertinent history: questions asked and the answer (yes = present, no = denied).
- Medicines: ONLY those the doctor prescribes in this visit. genericName in CAPITAL letters (e.g. PARACETAMOL). Map brand names to the generic when you are certain and keep the brand in brandName. frequency like "1-0-1" or "TDS", timing like "After food", duration like "5 days". totalQuantity only if said or obviously computable (e.g. 1-0-1 for 5 days = 10 tabs).
- Vitals: numbers with units as said (bp "130/85", pulse "88", temp "101", spo2 "98", rr "18", weightKg "70", heightCm "165").
- Exam: systemic findings the doctor states (cvs "S1 S2 heard, no murmur" etc.). generalExamStatus only when stated or clearly implied.
- ageYears: a number of years as a string ("32"); for infants write e.g. "8 months".
- knownAllergies: drug allergies mentioned, or "NKDA" if the patient clearly denies allergies, else "".
- advice: pick matching advice ids from the list; anything else in customAdvice. followUp: the review plan as said.
- remarks: other important points the doctor wants on record that fit nowhere else; usually "".`;

async function extract(body: any, key: string) {
  const transcript = String(body.transcript || '').slice(0, 60000);
  if (!transcript.trim()) throw new Error('Transcript is empty.');
  const vocab = body.vocab ? JSON.stringify(body.vocab).slice(0, 40000) : '{}';
  const r = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: EXTRACT_MODEL,
      temperature: 0,
      response_format: { type: 'json_schema', json_schema: { name: 'opd_visit', strict: true, schema: SCHEMA } },
      messages: [
        { role: 'system', content: SYSTEM },
        { role: 'user', content: `Preset lists (use these exact names when they fit):\n${vocab}` },
        {
          role: 'user',
          content: `Conversation language: ${body.language === 'hi' ? 'Hindi / Hinglish' : 'English'}.\nTranscript:\n"""\n${transcript}\n"""`,
        },
      ],
    }),
  });
  if (!r.ok) throw new Error(`Form filling failed (${r.status}): ${(await r.text()).slice(0, 300)}`);
  const j = (await r.json()) as { choices?: { message?: { content?: string; refusal?: string } }[] };
  const msg = j.choices?.[0]?.message;
  if (!msg?.content) throw new Error(msg?.refusal || 'No result from the model.');
  return { visit: JSON.parse(msg.content) };
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return fail(res, 405, 'Use POST.');

  const key = process.env.OPENAI_API_KEY;
  if (!key) return fail(res, 503, 'Voice scribe is not set up yet: add OPENAI_API_KEY in Vercel.');

  try {
    const uid = await requireActiveDoctor(req);
    if (!uid) return fail(res, 401, 'Please sign in with an approved doctor account.');
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    if (body.action === 'transcribe') return res.status(200).json(await transcribe(body, key));
    if (body.action === 'extract') return res.status(200).json(await extract(body, key));
    return fail(res, 400, 'Unknown action.');
  } catch (e) {
    return fail(res, 502, e instanceof Error ? e.message : 'Scribe failed.');
  }
}

export const config = { maxDuration: 60 };
