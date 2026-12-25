// OPD Desk ambient scribe: one Vercel Function, two actions.
//   POST /api/scribe  { action: "transcribe", audio: <base64>, mimeType, language, context, englishContext }
//     -> { text (English), original (as spoken; Hindi for language "hi") }
//   POST /api/scribe  { action: "extract", transcript, language, vocab }
// Only signed-in, approved doctors can call it. Audio is never stored.
// Needs GROQ_API_KEY (free plan, console.groq.com) or OPENAI_API_KEY in Vercel > Settings > Environment Variables.
// When both are set, Groq is used unless SCRIBE_PROVIDER=openai.

// Public Supabase settings (same values as .env.production; protected by row-level security)
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || 'https://ithecajagtmulybfqfak.supabase.co';
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Iml0aGVjYWphZ3RtdWx5YmZxZmFrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTYwMjc2NTksImV4cCI6MjExMTYwMzY1OX0.MSl5x-ZXlZZbidnMdWzogps8kgfP9mFAqvPNP-GVy4A';
type Provider = { name: 'groq' | 'openai'; key: string; base: string; transcribeModels: string[]; extractModels: string[] };
const list = (v: string | undefined, d: string[]) => (v ? v.split(',').map((x) => x.trim()).filter(Boolean) : d);

function pickProvider(): Provider | null {
  const groq = process.env.GROQ_API_KEY;
  const openai = process.env.OPENAI_API_KEY;
  const useGroq = groq && (process.env.SCRIBE_PROVIDER !== 'openai' || !openai);
  if (useGroq)
    return {
      name: 'groq',
      key: groq,
      base: 'https://api.groq.com/openai/v1',
      // Each model has its own free daily quota, so the second one takes over when the first runs out.
      transcribeModels: list(process.env.GROQ_TRANSCRIBE_MODELS, ['whisper-large-v3', 'whisper-large-v3-turbo']),
      extractModels: list(process.env.GROQ_EXTRACT_MODELS, ['openai/gpt-oss-120b', 'openai/gpt-oss-20b']),
    };
  if (openai)
    return {
      name: 'openai',
      key: openai,
      base: 'https://api.openai.com/v1',
      transcribeModels: [process.env.OPENAI_TRANSCRIBE_MODEL || 'gpt-4o-transcribe'],
      extractModels: [process.env.OPENAI_EXTRACT_MODEL || 'gpt-4.1'],
    };
  return null;
}

class QuotaError extends Error {}

/** Try each model in turn; move to the next one only when a model's quota is used up (HTTP 429). */
async function withModels(models: string[], run: (model: string) => Promise<Response>, what: string) {
  let last = '';
  for (const model of models) {
    const r = await run(model);
    if (r.status === 429) {
      last = (await r.text()).slice(0, 300);
      continue;
    }
    if (!r.ok) throw new Error(`${what} failed (${r.status}): ${(await r.text()).slice(0, 300)}`);
    return r;
  }
  throw new QuotaError(`The free AI limit is used up for now (${what.toLowerCase()}). It resets automatically; try again later. ${last}`);
}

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

// Whisper copies the style of its prompt, so the Hindi prompt is itself written the way a Hindi OPD conversation sounds.
const HINDI_PROMPT =
  'डॉक्टर: नमस्ते, बताइए क्या तकलीफ़ है? मरीज़: डॉक्टर साहब, तीन दिन से बुखार है और सिर में दर्द है, खाँसी भी है। ' +
  'डॉक्टर: BP 130/85 है। Paracetamol 650 दिन में तीन बार खाने के बाद, पाँच दिन। CBC और LFT करवा लीजिए। ';
const ENGLISH_PROMPT =
  'OPD consultation in India between a doctor and a patient, in English with Indian accents. Medical terms, medicine names, doses and lab test names. ';

async function transcribe(body: any, p: Provider) {
  const audio = Buffer.from(String(body.audio || ''), 'base64');
  if (audio.length < 1000) return { text: '', original: '' }; // silence / empty segment
  const mime = String(body.mimeType || 'audio/webm').split(';')[0];
  const hindi = body.language === 'hi';
  // Whisper reads at most ~224 tokens of prompt; Devanagari uses more tokens per word
  const context = String(body.context || '').slice(hindi ? -150 : p.name === 'groq' ? -300 : -600);
  const makeForm = (model: string) => {
    const form = new FormData();
    form.append('file', new Blob([audio], { type: mime }), `segment.${extFor(mime)}`);
    form.append('model', model);
    form.append('response_format', 'json');
    form.append('temperature', '0');
    // Always name the language: left to guess, Whisper drops or garbles much of a Hindi conversation
    form.append('language', hindi ? 'hi' : 'en');
    form.append('prompt', (hindi ? HINDI_PROMPT : ENGLISH_PROMPT) + context);
    return form;
  };
  const r = await withModels(
    p.transcribeModels,
    (model) =>
      fetch(`${p.base}/audio/transcriptions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${p.key}` },
        body: makeForm(model),
      }),
    'Transcription'
  );
  const j = (await r.json()) as { text?: string };
  const original = (j.text || '').trim();
  if (!hindi || !original) return { text: original, original };
  try {
    return { text: await translateToEnglish(original, String(body.englishContext || ''), p), original };
  } catch (e) {
    // Never lose the words: show the Hindi text when translation is unavailable
    return { text: original, original, warning: e instanceof Error ? e.message : 'Translation failed.' };
  }
}

const TRANSLATE_SYSTEM = `You translate part of a doctor-patient OPD consultation in India from Hindi / Hinglish into English.
- Translate EVERYTHING that was said, sentence by sentence. Do not summarise, shorten, explain or add anything.
- Medicine names, doses, test names, numbers and vitals stay exactly as said, written in English letters (e.g. पैरासिटामोल 650 -> Paracetamol 650, सीबीसी -> CBC, बीपी 130 बाई 85 -> BP 130/85).
- Hindi words written in Devanagari for English words (फीवर, शुगर, एक्स-रे) become the English word.
- Keep it as spoken conversation in plain English. The text is speech-to-text output and may start or end mid-sentence: translate it as it is.
- Reply with the English translation only.`;

async function translateToEnglish(hindiText: string, englishContext: string, p: Provider) {
  const r = await withModels(
    p.extractModels,
    (model) =>
      fetch(`${p.base}/chat/completions`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${p.key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          temperature: 0,
          ...(p.name === 'groq' ? { reasoning_effort: 'low', max_completion_tokens: 3000 } : {}),
          messages: [
            { role: 'system', content: TRANSLATE_SYSTEM },
            {
              role: 'user',
              content:
                (englishContext ? `Earlier in the conversation (for context only, do not translate again):\n${englishContext.slice(-500)}\n\n` : '') +
                `Translate:\n"""\n${hindiText}\n"""`,
            },
          ],
        }),
      }),
    'Translation'
  );
  const j = (await r.json()) as { choices?: { message?: { content?: string } }[] };
  const out = (j.choices?.[0]?.message?.content || '').trim().replace(/^"""\s*|\s*"""$/g, '').trim();
  if (!out) throw new Error('Translation came back empty.');
  return out;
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

// Words too common to tell lab tests apart
const LAB_STOP = new Set(['test', 'tests', 'serum', 'blood', 'level', 'levels', 'total', 'profile', 'panel', 'count', 'and', 'with', 'for', 'the', 'urine', 'random', 'fasting']);

/** Free plans allow few tokens per minute: keep only the lab tests whose words were actually spoken. */
function trimVocab(vocab: any, transcript: string) {
  if (!vocab || !Array.isArray(vocab.labTests)) return vocab;
  const said = new Set(transcript.toLowerCase().match(/[a-z0-9]+/g) || []);
  const hit = (name: string) =>
    (name.toLowerCase().match(/[a-z0-9]+/g) || []).some((w) => (w.length >= 3 || /\d/.test(w)) && !LAB_STOP.has(w) && said.has(w));
  const labTests = vocab.labTests
    .map((d: any) => ({ department: d.department, tests: (d.tests || []).filter((t: string) => hit(String(t))) }))
    .filter((d: any) => d.tests.length);
  return { ...vocab, labTests };
}

/** Make sure every field the app expects exists with the right type (best-effort output can skip some). */
function conform(schema: any, v: any): any {
  if (schema.type === 'object') {
    const o = v && typeof v === 'object' && !Array.isArray(v) ? v : {};
    return Object.fromEntries(Object.entries(schema.properties).map(([k, sub]) => [k, conform(sub, o[k])]));
  }
  if (schema.type === 'array') return Array.isArray(v) ? v.map((x) => conform(schema.items, x)) : [];
  const str = v == null ? '' : typeof v === 'string' ? v : String(v);
  return schema.enum && !schema.enum.includes(str) ? '' : str;
}

async function extract(body: any, p: Provider) {
  const groq = p.name === 'groq';
  const transcript = String(body.transcript || '').slice(groq ? -16000 : -60000);
  if (!transcript.trim()) throw new Error('Transcript is empty.');
  const vocab = body.vocab ? JSON.stringify(groq ? trimVocab(body.vocab, transcript) : body.vocab).slice(0, 40000) : '{}';
  const send = (model: string, strict: boolean) =>
      fetch(`${p.base}/chat/completions`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${p.key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      temperature: 0,
      ...(groq ? { reasoning_effort: 'low', max_completion_tokens: 4000 } : {}),
      response_format: { type: 'json_schema', json_schema: { name: 'opd_visit', strict, schema: SCHEMA } },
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
  const r = await withModels(
    p.extractModels,
    async (model) => {
      const first = await send(model, true);
      if (first.status !== 400) return first;
      // Some models only support best-effort schemas: retry once without strict mode
      const err = await first.clone().text();
      return /strict|schema|response_format/i.test(err) ? send(model, false) : first;
    },
    'Form filling'
  );
  const j = (await r.json()) as { choices?: { message?: { content?: string; refusal?: string } }[] };
  const msg = j.choices?.[0]?.message;
  if (!msg?.content) throw new Error(msg?.refusal || 'No result from the model.');
  return { visit: conform(SCHEMA, JSON.parse(msg.content)) };
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return fail(res, 405, 'Use POST.');

  const provider = pickProvider();
  if (!provider) return fail(res, 503, 'Voice scribe is not set up yet: add GROQ_API_KEY in Vercel.');

  try {
    const uid = await requireActiveDoctor(req);
    if (!uid) return fail(res, 401, 'Please sign in with an approved doctor account.');
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    if (body.action === 'transcribe') return res.status(200).json(await transcribe(body, provider));
    if (body.action === 'extract') return res.status(200).json(await extract(body, provider));
    return fail(res, 400, 'Unknown action.');
  } catch (e) {
    if (e instanceof QuotaError) return fail(res, 429, e.message);
    return fail(res, 502, e instanceof Error ? e.message : 'Scribe failed.');
  }
}

export const config = { maxDuration: 60 };
