export interface ComplaintPreset {
  name: string;
  associatedSymptoms: string[];
  suggestedPertinent: string[];
  hopiDefaults?: {
    durationSuggestions: string[];
    onsetSuggestions: string[];
    aggravatingSuggestions: string[];
    relievingSuggestions: string[];
  };
}

export const COMMON_COMPLAINTS: ComplaintPreset[] = [
  {
    name: "Fever",
    associatedSymptoms: ["Chills / Rigors", "Body Ache", "Headache", "Sweating", "Loss of Appetite", "Burning Micturition", "Cough with Expectoration"],
    suggestedPertinent: ["Travel history in past 2 weeks", "Mosquito bite history / Water stagnation", "Prior episode of similar fever", "Contact with TB patient", "Rash accompanying fever", "Joint pains with swelling"],
    hopiDefaults: {
      durationSuggestions: ["2 days", "3-5 days", "1 week", "2 weeks"],
      onsetSuggestions: ["Acute onset, continuous", "Intermittent with evening rise", "High grade with chills", "Low grade remittent"],
      aggravatingSuggestions: ["Night time", "Physical exertion"],
      relievingSuggestions: ["Antipyretics / Paracetamol", "Cold sponging", "Rest"]
    }
  },
  {
    name: "Dysuria (Burning Micturition)",
    associatedSymptoms: ["Increased Frequency", "Urgency", "Suprapubic Pain", "Hematuria (Red urine)", "Fever with Chills", "Flank / Loin Pain"],
    suggestedPertinent: ["History of renal calculus / stones", "Catheterization in past month", "Inadequate water intake", "Vaginal/Urethral discharge", "Uncontrolled Diabetes"],
    hopiDefaults: {
      durationSuggestions: ["2 days", "4 days", "1 week"],
      onsetSuggestions: ["Sudden onset, severe burning", "Gradual onset with increased frequency"],
      aggravatingSuggestions: ["During terminal micturition", "Postponing urination", "Dehydration"],
      relievingSuggestions: ["Increased fluid intake", "Alkalinizing agents", "Analgesics"]
    }
  },
  {
    name: "Flank / Loin Pain",
    associatedSymptoms: ["Dysuria", "Gross Hematuria", "Nausea / Vomiting", "Radiation to Groin", "Fever"],
    suggestedPertinent: ["Known kidney stone (Nephrolithiasis)", "History of gout / hyperuricemia", "Decreased urine output", "Similar colic pain in past"],
    hopiDefaults: {
      durationSuggestions: ["1 day (Acute)", "2-3 days", "Recurrent episodes"],
      onsetSuggestions: ["Colicky, spasmodic severe pain", "Dull ache radiating to groin/testes", "Sudden sharp agonizing pain"],
      aggravatingSuggestions: ["Movement / Jerks", "Dehydration"],
      relievingSuggestions: ["Antispasmodics", "Intravenous analgesics", "Rest in flexed posture"]
    }
  },
  {
    name: "Abdominal Pain",
    associatedSymptoms: ["Nausea / Vomiting", "Abdominal Distension", "Constipation", "Diarrhea", "Heartburn / Acid Reflux", "Jaundice (Yellow eyes)"],
    suggestedPertinent: ["Relationship to meals (Fast / Fatty foods)", "NSAID / Painkiller abuse", "Alcohol consumption history", "Prior abdominal surgery", "Loss of weight / appetite"],
    hopiDefaults: {
      durationSuggestions: ["Few hours", "2 days", "1 week", "Episodic for 1 month"],
      onsetSuggestions: ["Epigastric burning post-meals", "Right hypochondriac colic", "Generalized cramping", "Periumbilical shifting to RIF"],
      aggravatingSuggestions: ["Spicy or fatty food", "Empty stomach", "Lying down flat"],
      relievingSuggestions: ["Antacids / PPIs", "Vomiting", "Leaning forward", "Passing flatus"]
    }
  },
  {
    name: "Vomiting / Nausea",
    associatedSymptoms: ["Abdominal Cramps", "Watery Diarrhea", "Dehydration / Dry Mouth", "Fever", "Headache"],
    suggestedPertinent: ["Food intake from outside / Street food", "Others in family also affected", "Blood in vomitus (Hematemesis)", "Head injury or vertigo"],
    hopiDefaults: {
      durationSuggestions: ["1 day", "2 days", "Persistent since morning"],
      onsetSuggestions: ["Frequent non-bilious vomitus", "Post-prandial vomiting", "Projectile vomiting"],
      aggravatingSuggestions: ["Oral intake of food / water"],
      relievingSuggestions: ["Antiemetics (Ondansetron)", "Oral Rehydration Salts (ORS) sips", "Complete stomach rest"]
    }
  },
  {
    name: "Cough",
    associatedSymptoms: ["Sputum (Expectoration)", "Shortness of Breath", "Chest Tightness", "Wheezing", "Fever", "Sore Throat"],
    suggestedPertinent: ["Hemoptysis (Blood in sputum)", "History of Asthma / Bronchitis", "Smoking history", "Night sweats and weight loss", "Recent cold / viral prodrome"],
    hopiDefaults: {
      durationSuggestions: ["3 days", "1 week", "2-3 weeks", "> 3 weeks (Chronic)"],
      onsetSuggestions: ["Dry hacking paroxysmal", "Productive with yellowish/greenish sputum", "Nocturnal dry cough"],
      aggravatingSuggestions: ["Cold air / Dust / Pollen", "Lying down at night", "Exertion"],
      relievingSuggestions: ["Warm fluids / Steam inhalation", "Bronchodilators / Inhaler", "Cough suppressants"]
    }
  },
  {
    name: "Headache",
    associatedSymptoms: ["Photophobia / Phonophobia", "Nausea", "Neck Stiffness", "Blurred Vision", "Dizziness"],
    suggestedPertinent: ["Aura or visual flashes before onset", "Stress / Lack of sleep", "History of Hypertension", "Recent head trauma", "Family history of Migraine"],
    hopiDefaults: {
      durationSuggestions: ["Few hours", "2 days", "Chronic episodic"],
      onsetSuggestions: ["Throbbing unilateral hemicrania", "Band-like tightness (Tension)", "Sudden thunderclap severity"],
      aggravatingSuggestions: ["Bright light / Loud sound", "Stress / Screen time", "Coughing / Bending forward"],
      relievingSuggestions: ["Sleep in dark quiet room", "NSAIDs / Triptans", "Caffeine"]
    }
  },
  {
    name: "Loose Stools (Diarrhea)",
    associatedSymptoms: ["Abdominal Cramping / Tenesmus", "Vomiting", "Fever", "Extreme Weakness", "Thirst"],
    suggestedPertinent: ["Blood or mucus in stool (Dysentery)", "Recent antibiotic usage", "History of outside food or contaminated water", "Reduced urine output"],
    hopiDefaults: {
      durationSuggestions: ["1-2 days", "3-5 days"],
      onsetSuggestions: ["Acute watery copious stools (Rice-water)", "Frequent small volume with tenesmus", "Semi-formed loose stools 4-6 times/day"],
      aggravatingSuggestions: ["Oral solid food intake"],
      relievingSuggestions: ["ORS solutions / Coconut water", "Probiotics", "Antispasmodics"]
    }
  },
  {
    name: "Shortness of Breath (Dyspnea)",
    associatedSymptoms: ["Wheezing / Stridor", "Chest Discomfort", "Orthopnea / PND", "Pedal Edema", "Palpitations"],
    suggestedPertinent: ["Known Cardiac / Heart Failure", "Known Asthma / COPD", "Sudden onset vs gradual on exertion", "Fever or deep vein thrombosis risk"],
    hopiDefaults: {
      durationSuggestions: ["Few hours", "2 days", "Chronic progressive on exertion"],
      onsetSuggestions: ["Acute nocturnal worsening", "Grade II - III NYHA Dyspnea on walking"],
      aggravatingSuggestions: ["Exertion / Climbing stairs", "Lying flat on back (Orthopnea)"],
      relievingSuggestions: ["Sitting upright / Propped up", "Oxygen / Nebulization / Inhalers", "Rest"]
    }
  },
  {
    name: "Joint Pain (Arthralgia)",
    associatedSymptoms: ["Morning Stiffness", "Joint Swelling & Warmth", "Redness", "Restricted Movements", "Skin Rash"],
    suggestedPertinent: ["Symmetrical small joint involvement (Hands/Feet)", "Large weight-bearing joints (Knees/Hips)", "History of Chikungunya / Dengue", "High serum uric acid"],
    hopiDefaults: {
      durationSuggestions: ["1 week", "1 month", "Chronic recurrent > 6 months"],
      onsetSuggestions: ["Morning stiffness > 30 mins", "Pain worse on weight bearing / walking", "Migratory polyarthritis"],
      aggravatingSuggestions: ["Prolonged walking / Squatting", "Cold weather", "Morning awakening"],
      relievingSuggestions: ["Hot fermentation", "Gentle mobilization", "NSAIDs / Analgesic gels"]
    }
  }
];

export const PAST_HISTORY_PRESETS = [
  "Hypertension (HTN)",
  "Type 2 Diabetes Mellitus (T2DM)",
  "Type 1 Diabetes Mellitus (T1DM)",
  "Coronary Artery Disease (CAD / IHD)",
  "Bronchial Asthma",
  "COPD",
  "Chronic Kidney Disease (CKD)",
  "Acid Peptic Disease / GERD",
  "Hypothyroidism",
  "Hyperthyroidism",
  "Dyslipidemia",
  "Cerebrovascular Accident (Stroke)",
  "Tuberculosis (Past Completed Rx)",
  "Known Drug Allergy (KDA)"
];

export const FAMILY_HISTORY_PRESETS = [
  "Diabetes Mellitus in First Degree Relative",
  "Hypertension in Parents",
  "Early CAD / Myocardial Infarction (<55 yrs in family)",
  "Bronchial Asthma / Atopy",
  "Malignancy / Cancer History",
  "Thyroid Disorders"
];

export const WORKING_DIAGNOSES_PRESETS = [
  "Acute Febrile Illness (AFI) - Under Evaluation",
  "Acute Gastroenteritis (AGE) with Mild/Moderate Dehydration",
  "Urinary Tract Infection (UTI) - Uncomplicated",
  "Upper Respiratory Tract Infection (URTI) / Viral Rhinitis",
  "Acute Bronchitis / Viral Bronchitis",
  "Bronchial Asthma Exacerbation",
  "GERD / Acute Gastritis",
  "Acid Peptic Disease (APD)",
  "Ureteric Colic / Suspected Nephrolithiasis",
  "Tension-Type Headache",
  "Migraine Without Aura",
  "Essential Hypertension",
  "Type 2 Diabetes Mellitus - Uncontrolled / Routine",
  "Osteoarthritis - Bilateral Knees",
  "Acute Viral Exanthem",
  "Dyspepsia (Functional)"
];
