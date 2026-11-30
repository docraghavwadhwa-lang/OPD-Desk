import { LabDepartmentData } from '../types/labs';

export const LAB_CATALOGUE: LabDepartmentData[] = [
  {
    department: 'Biochemistry',
    categories: [
      {
        name: 'Blood Glucose',
        tests: [
          'Fasting Blood Sugar (FBS)',
          'Post Prandial Blood Sugar (PPBS)',
          'Random Blood Sugar (RBS)',
          'OGTT (Fasting Plasma Glucose, 2nd hour Glucose)',
          'OGCT (DIPSI - 75 gm Glucose, 2nd hour glucose)',
          'HbA1c'
        ]
      },
      {
        name: 'Renal Function Test (Routine)',
        tests: [
          'RFT Routine Panel (Urea + Creatinine)',
          'Blood Urea',
          'Serum Creatinine',
          'Uric Acid',
          'Blood Urea Nitrogen (BUN)'
        ]
      },
      {
        name: 'Lipid Profile',
        tests: [
          'Complete Lipid Profile Panel',
          'Total Cholesterol',
          'Triglycerides',
          'HDL Cholesterol',
          'LDL Cholesterol',
          'VLDL Cholesterol'
        ]
      },
      {
        name: 'Electrolytes',
        tests: [
          'Serum Electrolytes Panel (Na, K, Cl)',
          'Serum Sodium (Na+)',
          'Serum Potassium (K+)',
          'Serum Chloride (Cl-)',
          'Bicarbonate',
          'Serum Calcium (Total / Ionized)',
          'Serum Magnesium',
          'Serum Phosphorus'
        ]
      },
      {
        name: 'Liver Function Test (LFT)',
        tests: [
          'LFT Complete Panel (With GGT)',
          'LFT Standard Panel (Without GGT)',
          'Total Bilirubin',
          'Direct Bilirubin',
          'Indirect Bilirubin',
          'SGPT / ALT',
          'SGOT / AST',
          'GGT (Gamma GT)',
          'Alkaline Phosphatase (ALP)',
          'Total Protein',
          'Serum Albumin',
          'Serum Globulin',
          'A:G Ratio'
        ]
      },
      {
        name: 'Iron Profile',
        tests: [
          'Iron Profile (With Ferritin)',
          'Iron Profile (Without Ferritin)',
          'Serum Iron',
          'Total Iron Binding Capacity (TIBC)',
          'Unbound Iron (UIBC)',
          'Transferrin Saturation',
          'Serum Ferritin'
        ]
      },
      {
        name: 'Thyroid Profiles',
        tests: [
          'Thyroid Profile I (Total T3, Total T4, TSH)',
          'Thyroid Profile II (Free T3, Free T4, TSH)',
          'Serum TSH (Ultrasensitive)',
          'Anti TPO Antibodies',
          'Anti Thyroglobulin (Anti TG)',
          'Anti Thyroid Antibodies (TPO + TG)'
        ]
      },
      {
        name: 'Cardiac Markers',
        tests: [
          'Troponin I (High Sensitive)',
          'Troponin T',
          'CPK (Total)',
          'CK-MB',
          'SGOT / AST',
          'LDH (Lactate Dehydrogenase)'
        ]
      },
      {
        name: 'Urine Biochemistry',
        tests: [
          '24 hours Urine Protein',
          '24 hours Urine Creatinine',
          'Protein / Creatinine Ratio (24 Hrs)',
          'Protein / Creatinine Ratio (Random)',
          'Urine Microalbumin',
          'Urine VMA (Vanillylmandelic Acid)'
        ]
      },
      {
        name: 'Body Fluid Analysis (CSF / Pleural / Ascitic / Synovial)',
        tests: [
          'Fluid Protein, Sugar, Chloride Panel',
          'Fluid ADA',
          'Fluid LDH',
          'Fluid Amylase',
          'Fluid Lipase'
        ]
      },
      {
        name: 'Hormones & Fertility',
        tests: [
          'FSH (Follicle Stimulating Hormone)',
          'LH (Luteinizing Hormone)',
          'Serum Prolactin',
          'Parathormone (PTH)',
          'Serum Estradiol (E2)',
          '17-OH Progesterone',
          'Estriol (Unconjugated)',
          'Serum Testosterone (Total)',
          'Serum Testosterone (Free)',
          'SHBG',
          'Beta HCG',
          'Insulin (Fasting)',
          'Insulin (Post Prandial / Random)',
          'Serum ACTH',
          'DHEA-Sulfate',
          'Growth Hormone (GH)',
          'Anti-Mullerian Hormone (AMH)',
          'Double Marker (PAPP-A, Free Beta-HCG)',
          'Triple Marker (Beta-HCG, Estriol, AFP)',
          'Quadruple Marker (Beta-HCG, AFP, Estriol, Inhibin-A)'
        ]
      },
      {
        name: 'Tumor Markers',
        tests: [
          'CEA (Carcinoembryonic Antigen)',
          'PSA (Prostate Specific Antigen) Total',
          'Free PSA',
          'Acid Phosphatase (Prostatic Fraction)',
          'Total Acid Phosphatase',
          'AFP (Alpha Fetoprotein)',
          'CA-125 (Ovarian)',
          'CA 19-9 (Pancreatic / GI)',
          'CA 15-3 (Breast)'
        ]
      },
      {
        name: 'Vitamins & Special Panels',
        tests: [
          'Vitamin D (Total / 25-OH)',
          'Vitamin D3',
          'Vitamin B12',
          'Serum Folic Acid',
          'Protein Electrophoresis',
          'Haemoglobin Electrophoresis (HPLC)'
        ]
      },
      {
        name: 'Packages & Workups',
        tests: [
          'APLA Workup Panel',
          'Extended APLA Workup',
          'Hepatitis B Profile',
          'Hep B PCR Viral Load (Quantitative)',
          'ANA Profile (Immunoblot)',
          'QuantiFERON-TB Gold Assay'
        ]
      },
      {
        name: 'Other Biochemistry Tests',
        tests: [
          'Serum Amylase',
          'Serum Lipase',
          'Adenosine Deaminase (ADA)',
          'Antinuclear Antibodies (ANA)',
          'Anti-dsDNA',
          'Anti-CCP Antibodies',
          'Arterial Blood Gas (ABG)',
          'Ceruloplasmin',
          'Serum Copper',
          'Serum Cortisol (Morning / Evening)',
          'C-Reactive Protein (CRP Routine)',
          'hs-CRP (High Sensitive CRP)',
          'D-Dimer',
          'G6PD Qualitative / Quantitative',
          'Total Serum IgE',
          'Serum Immunoglobulins (IgA, IgM, IgG)',
          'Pseudocholinesterase'
        ]
      }
    ]
  },
  {
    department: 'Pathology',
    categories: [
      {
        name: 'Haematology',
        tests: [
          'Complete Blood Count (CBC)',
          'Haemoglobin (Hb)',
          'RBC Indices (MCV, MCH, MCHC, RDW)',
          'Packed Cell Volume (PCV)',
          'Total RBC Count',
          'Total Leucocyte Count (TLC / WBC)',
          'Platelet Count',
          'Platelet Count - Manual (on request)',
          'Differential Leucocyte Count (DLC)',
          'Complete Hemogram (CBC + PS + ESR)',
          'Absolute Eosinophil Count (AEC)',
          'Absolute Neutrophil Count (ANC)',
          'Peripheral Smear Examination (PS)',
          'PS for Toxic Granules',
          'PS for Band Forms / IT Ratio',
          'PS for Malaria Parasite (MP)',
          'PS for Microfilaria',
          'Reticulocyte Count',
          'Sickling Test / Sickle Cell Prep',
          'Erythrocyte Sedimentation Rate (ESR)',
          'Osmotic Fragility Test'
        ]
      },
      {
        name: 'Coagulation Studies & Immunohematology',
        tests: [
          'Bleeding Time & Clotting Time (BT / CT)',
          'Blood Grouping & Rh Typing',
          'Prothrombin Time (PT with INR)',
          'Activated Partial Thromboplastin Time (APTT)',
          'Coombs Test - Direct (DCT)',
          'Coombs Test - Indirect (ICT)'
        ]
      },
      {
        name: 'Clinical Pathology',
        tests: [
          'Urine Routine & Microscopy (R/M)',
          'Urine for Protein / Albumin',
          'Urine for Sugar / Glucose',
          'Urine for Bile Salts and Bile Pigments',
          'Urine for Ketone Bodies',
          'Urine for Occult Blood',
          'Urine for Bence Jones Protein (BJP)',
          'Urine for Dysmorphic RBCs',
          'Stool Routine & Microscopy',
          'Stool for Occult Blood (FOBT)',
          'Stool for Reducing Substances'
        ]
      },
      {
        name: 'Cytology',
        tests: [
          'Fine Needle Aspiration Cytology (FNAC - Single Site)',
          'FNAC (Multiple Sites)',
          'CSF Cytology Analysis',
          'Pleural Fluid Cytology Analysis',
          'Ascitic Fluid Cytology Analysis',
          'Synovial Fluid Cytology Analysis',
          'Fluid for Cell Block Study',
          'Urine Sediment for Malignant Cells',
          'Sputum Cytology for Malignant Cells',
          'Imprint Cytology',
          'Squash Cytology',
          'Semen Analysis (Complete)',
          'Bone Marrow Aspiration (BMA)',
          'Cytology Slides for Second Review',
          'Cytochemical Stains (MPO, PAS)'
        ]
      },
      {
        name: 'Histopathology',
        tests: [
          'Histopathology Biopsy (Small)',
          'Histopathology Specimen (Medium)',
          'Histopathology Specimen (Large)',
          'Histopathology Radical / Extra Large Specimen',
          'Histopathology Second Review (Slide Only)',
          'Histopathology Second Review (With Block)',
          'Histopathology Cell Block Study',
          'Frozen Section with Intraoperative Reporting',
          'Bone Marrow Trephine Biopsy'
        ]
      },
      {
        name: 'Special Stains & IHC',
        tests: [
          'Periodic Acid Schiff (PAS) Stain',
          'De Galantha Stain for Uric Acid',
          'Congo Red Stain for Amyloid',
          'Grocott Silver Methanamine (GMS) Stain',
          'Tissue ZN Stain for Acid Fast Bacilli / Leprosy',
          'Tissue Gram Stain',
          'Masson Fontana Stain',
          'Masson Trichrome Stain',
          'MPO Stain',
          'Mallory PTAH Stain',
          'Perls Prussian Blue Iron Stain',
          'Reticulin Stain',
          'Mucicarmine Stain',
          'Sudan Black IV Stain',
          'Verhoeff Van Gieson Stain',
          'Von Kossa Calcium Stain',
          'Alcian Blue Stain for Acid Mucins (pH 2.5)',
          'Alizarin Red Stain',
          'IHC - Breast Predictive Panel (ER, PR, HER2-neu, Ki-67)',
          'IHC Single Marker (Specify)',
          'IHC Two Markers (Specify)',
          'IHC Three or More Markers (Specify)'
        ]
      }
    ]
  },
  {
    department: 'Microbiology',
    categories: [
      {
        name: 'Serology & Rapid Immunoassays',
        tests: [
          'RPR / VDRL Test for Syphilis',
          'TPHA for Syphilis',
          'Widal Slide Agglutination Test',
          'Widal Tube Agglutination Test',
          'Typhidot (IgM / IgG)',
          'Rheumatoid Factor (RA Test)',
          'Anti-Streptolysin O (ASLO Titre)',
          'HIV 1 & 2 Rapid Tridot Screen',
          'HIV 1 & 2 4th Gen ELISA',
          'HBsAg Rapid Card Test',
          'HBsAg Quantitative ELISA',
          'Anti-HCV Rapid Card Test',
          'Anti-HCV ELISA',
          'Malaria Rapid Antigen Test (Pan / Pf / Pv)',
          'Dengue Rapid Card (NS1 Ag + IgM/IgG Ab)',
          'Dengue NS1 ELISA / Dengue IgM ELISA',
          'Chikungunya Rapid Card / IgM ELISA',
          'Mantoux Tuberculin Skin Test',
          'Weil-Felix Test (Rickettsia)',
          'Leptospira IgM Rapid / ELISA',
          'Brucella Agglutination Test'
        ]
      },
      {
        name: 'Microscopy & Stains',
        tests: [
          'Gram Stain Direct Smear',
          'ZN Stain for Acid Fast Bacilli (TB Bacilli)',
          'ZN / Modified AFB Stain for Lepra Bacilli (Slit Skin)',
          'Modified Kinyoun Stain for Stool Parasites / Cryptosporidium',
          'Albert Stain for Corynebacterium diphtheriae',
          'India Ink / Negative Staining (Cryptococcus)',
          'KOH 10% / 20% Wet Mount for Fungus',
          'Hanging Drop Preparation (Vibrio cholerae motility)',
          'Stool Routine for Ova, Cysts and Trophozoites'
        ]
      },
      {
        name: 'Molecular Diagnostics / RT-PCR',
        tests: [
          'COVID-19 Qualitative RT-PCR (Nasopharyngeal / Oropharyngeal)',
          'COVID-19 RT-PCR (ET Secretion / BAL in VTM)',
          'GeneXpert / CBNAAT MTB & Rif Resistance',
          'Hepatitis B DNA Viral Load PCR',
          'Hepatitis C RNA Viral Load PCR'
        ]
      },
      {
        name: 'Culture & Sensitivity (Aerobic & Specialized)',
        tests: [
          'Aerobic Urine Culture & Sensitivity',
          'Aerobic Blood Culture & Sensitivity (Bact/ALERT)',
          'Sputum Culture & Sensitivity',
          'Throat Swab Culture & Sensitivity',
          'Stool Culture for Enteric Pathogens',
          'Body Fluids (CSF / Pleural / Ascitic / Synovial) Culture',
          'Pus Aspiration / Pus Swab Culture & Sensitivity',
          'Wound Swab / Ulcer Swab Culture',
          'Ear Swab Culture & Sensitivity',
          'Corneal Scraping / Conjunctival Swab Culture',
          'Nasal Swab Culture for MRSA / Pathogens',
          'Vaginal / High Vaginal / Cervical Swab Culture',
          'Endotracheal (ET) Tube / CVP Catheter Tip / Suction Tip Culture',
          'Bronchoalveolar Lavage (BAL) Culture & Sensitivity',
          'Tissue / Biopsy Culture & Sensitivity',
          'Fungal Culture & Identification',
          'Operation Theatre (OT) Air / Surface Surveillance Swab',
          'Mycobacterium Tuberculosis (MTB) Culture (LJ / MGIT)'
        ]
      }
    ]
  }
];
