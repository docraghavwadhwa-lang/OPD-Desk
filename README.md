# OPD Desk 🩺

**OPD-Desk** is a complete, high-efficiency OPD clinical workflow and electronic prescription web application engineered to replace repetitive handwriting. Designed specifically for Indian clinical practice and strictly compliant with **NMC / IMC Regulations** and **Drugs and Cosmetics Rules Rule 65(10)**.

Doctors can select and type structured clinical details on screen in seconds and generate **three separate, publication-ready A4 PDFs**.

---

## 🌟 Key Features

### 1. Persistent Doctor & Clinic Header
- Editable settings panel for:
  - Doctor Name, Qualifications, State Medical Council / NMC Registration Number
  - Clinic / Hospital Name, Full Address, Contact Number, OPD Timings
- Automatically persisted in browser storage (and synced to Supabase when connected).
- Displayed cleanly across all generated A4 PDFs.

### 2. Patient Particulars & Phone Follow-Up Lookup
- Captures Full Name, Age, Sex, Phone Number, Patient Address (mandatory for Indian prescription validity), Visit Date, Visit Type (New / Follow-up), and Known Drug Allergies (with 1-click **NKDA** toggle).
- Rapid lookup by Phone Number to pull up returning patients or family members sharing a contact number.

### 3. Single Symptom-Driven Clinical Workflow
- **No mode switcher:** A single, natural clinical workflow.
- **Chief Complaints & Smart Suggestions:** Selecting complaints (e.g., Fever, Dysuria, Flank Pain, Cough, Vomiting) auto-surfaces tailored associated symptoms.
- **Concise Micro-HOPI:** Structured qualifiers (Duration/Since, Onset/Course, Aggravating Factors, Relieving Factors) compile compactly without verbose paragraphs.
- **Pertinent Positive (+) & Negative (-) History:** Clickable Yes/No toggles based on presenting symptoms for clear medico-legal rule-outs.
- **Vitals & Examination:** Quick normal/abnormal toggles, automatic BMI calculation, vitals (BP, Pulse, Temp, SpO2, RR, Wt, Ht) and systemic exam fields (CVS, RS, P/A, CNS).
- **Working Diagnosis:** Quick presets + custom entries.
- **"Others, please specify" Everywhere:** Free-text inputs across every single dropdown, preset list, symptom group, HOPI block, history section, examination, diagnosis, medication, lab category, and advice.

### 4. Prescription Entry (Strict Indian Medico-Legal Compliance)
- Direct medication entry (no pre-population from third-party books).
- **Legible generic names formatted in CAPITAL letters** per NMC directives.
- Captures Optional Brand Name, Dosage Form (Tab/Cap/Syp/Inj/etc.), Strength, Dose, Frequency, Timing (Before/After meals), Duration, and **Total Quantity to dispense**.
- Dedicated blank **physical wet-ink signature and clinic stamp box** for pen sign-off after printing.

### 5. Lab Orders Catalogue (3 Departments)
- Comprehensive preset library organized under:
  - **Biochemistry:** Blood Glucose (FBS, PPBS, RBS, OGTT, OGCT), Renal Function Test (RFT), Lipid Profile, Electrolytes, Liver Function Test (LFT with & without GGT), Iron Profile (with & without Ferritin), Thyroid Profiles (I & II), Cardiac Markers, 24-hr Urine Biochemistry, Body Fluid Analysis, Hormones, Tumor Markers, Vitamins, Electrophoresis, Specialized Packages (APLA, Hep B, ANA, QuantiFERON-TB), and other biochemistry tests.
  - **Pathology:** Haematology (CBC, Haemoglobin, RBC Indices, PCV, TLC, DLC, Platelet counts, Peripheral Smear, AEC, ANC, Sickling, ESR), Coagulation Studies (BT/CT, Blood Grouping, PT/INR, APTT, Coombs), Clinical Pathology (Urine Routine/Microscopy, Stool tests), Cytology (FNAC, Fluid Analysis, Bone Marrow, Semen Analysis), Histopathology (Biopsy sizes, Frozen section), Special Stains & IHC (Breast Panel, single/multiple markers).
  - **Microbiology:** Serology (Widal, Typhidot, Dengue, Malaria, HIV, HBsAg, HCV, TPHA, RA, ASLO), Microscopy (Gram, ZN Stain, Albert, India Ink, KOH Mount, Stool Ova/Cysts), Molecular / RT-PCR (COVID-19, GeneXpert MTB), and Culture & Sensitivity (Urine, Blood, Sputum, Fluids, Pus, Swabs, Fungal, MTB).
- Instant search filter and "Others, please specify" available in every department.

### 6. Bilingual Mode & 3 Separate A4 PDFs
- **Language Toggle:** Switch between **English Only** or **Bilingual (English + Hindi)** where instructions and advice appear in English with pure Devanagari Hindi translation directly below.
- **Three Separate A4 PDFs:**
  1. **OPD Case Sheet PDF (A4):** Complete clinical documentation (Header, Demographics, Complaints, Micro-HOPI, Pertinent +/- History, Past & Family History, Vitals/Exam, Working Diagnosis, Prescriptions, Labs, Advice, Follow-up).
  2. **Prescription Slip PDF (A4):** Standalone medico-legally compliant A4 prescription with Rx symbol, generic medicines, timings, advice, follow-up, and wet-ink signature block.
  3. **Lab Orders PDF (A4):** Standalone laboratory investigation requisition grouped by department with patient preparation prerequisites (e.g. fasting guidelines), generated only when lab tests are ordered.

---

## 🚀 Getting Started

### Local Development
```bash
# Clone the repository
git clone https://github.com/docraghavwadhwa-lang/OPD-Desk.git
cd OPD-Desk

# Install dependencies
npm install

# Start local dev server
npm run dev
```

### Production Build
```bash
npm run build
npm run preview
```

---

## 🔐 Doctor Accounts, Analytics & Admin (Calm Indigo redesign)

OPD Desk now has doctor sign-in (email + password or **Continue with Google**), a **Patient Analytics** page and an **Admin · Business overview** for `niramayacare01@gmail.com`.

1. In Supabase > SQL Editor run `supabase/schema.sql` (if not done) and then **`supabase/accounts_schema.sql`**.
2. Supabase > Authentication > Providers: enable **Email** and **Google** (add your Google OAuth client ID/secret).
3. Supabase > Authentication > URL Configuration: set Site URL to your Vercel URL and add these Redirect URLs:
   - `https://<your-domain>/**`
   - `com.opddesk.app://auth-callback` (for the mobile app)
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel (and `.env` locally).
5. Sign up once with `niramayacare01@gmail.com`: that account automatically becomes the admin.

Privacy: analytics rows store only UHID, age, sex, diagnoses, medicine names and lab departments, never patient names, phone numbers or addresses. Each doctor sees only their own data; the admin sees only counts per doctor.

## 📱 Android & iOS app (Capacitor)

```bash
npm install
npx cap add android      # once
npx cap add ios          # once, macOS only
npm run cap:android      # build web, sync, open Android Studio
npm run cap:ios          # build web, sync, open Xcode
```

For Google sign-in in the app, register the deep link `com.opddesk.app` :
- **Android** `android/app/src/main/AndroidManifest.xml`, inside the main `<activity>`:
  ```xml
  <intent-filter>
    <action android:name="android.intent.action.VIEW" />
    <category android:name="android.intent.category.DEFAULT" />
    <category android:name="android.intent.category.BROWSABLE" />
    <data android:scheme="com.opddesk.app" />
  </intent-filter>
  ```
- **iOS** `ios/App/App/Info.plist`: add a URL Type with URL Scheme `com.opddesk.app`.

---

## 🎙️ AI Scribe (doctor–patient conversation → OPD visit sheet)

The **AI Scribe** panel at the top of the workspace listens to the consultation and fills the visit sheet on its own.

1. Tick that the patient agreed to recording, choose **English** or **Hindi / Hinglish**, and tap **Start listening**.
2. Audio is sent in 1-minute pieces; the **live transcript** appears as you talk, and the sheet is filled live about every 2 minutes.
3. Tap **Finish & fill sheet**. Complaints, micro-HOPI, pertinent +/− history, past/family history, vitals, examination, diagnosis, medicines (generic names in CAPITALS), lab tests, advice and follow-up are filled in.
4. Review and correct, then generate the PDFs as usual.

Safety rules built in: the AI only fills **empty** fields and adds **missing** items; it never overwrites or re-adds anything the doctor changed or deleted. Audio is never stored; the transcript lives only in the open visit. Only signed-in, **approved** doctors can use it. Doctors can also dictate ("BP 130 by 85, add CBC and LFT, follow up in 5 days").

**Setup (once, free):** create a free key at console.groq.com → API Keys. In Vercel → Project → Settings → Environment Variables, add `GROQ_API_KEY` for Production, then redeploy. The free plan allows roughly 10–15 patients a day. When one model's daily limit runs out, the scribe moves to a second model on its own; after that it shows "free AI limit used up" until the limit resets. Groq does not train on your data. To use OpenAI instead, add `OPENAI_API_KEY` and set `SCRIBE_PROVIDER=openai`.

The server code is `api/scribe.ts` (a Vercel Function). The app code is in `src/scribe/` and `src/components/AmbientScribePanel.tsx`. The Android build adds the microphone permission automatically. For iOS, add `NSMicrophoneUsageDescription` ("OPD Desk records the consultation to write the visit sheet") to `ios/App/App/Info.plist`.

---

## 🌐 Deploy to Vercel

1. Push this repository to your GitHub account (`docraghavwadhwa-lang/OPD-Desk`).
2. Go to [Vercel](https://vercel.com/) and click **Add New Project**.
3. Import `OPD-Desk`.
4. Framework Preset: **Vite** (automatically detected via `vercel.json`).
5. Click **Deploy**.

---

## 🗄️ Connect to Supabase (Optional Cloud Sync)

OPD-Desk runs **100% offline and locally** out of the box using browser storage. If you want cloud persistence:

1. Create a project at [supabase.com](https://supabase.com).
2. Go to the SQL Editor in Supabase and execute the script in [`supabase/schema.sql`](./supabase/schema.sql).
3. In your Vercel project settings (or local `.env`), add:
   ```env
   VITE_SUPABASE_URL=https://your-supabase-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   ```
4. OPD-Desk will automatically synchronize patient records and doctor header profiles to Supabase.

---

## 📜 License
MIT License. Built for clinical excellence and modern healthcare workflows.
