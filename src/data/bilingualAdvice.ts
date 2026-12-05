import { LabOrderItem } from '../types/labs';

export interface BilingualItem {
  id: string;
  english: string;
  hindi: string;
  category: 'general' | 'diet' | 'redFlags' | 'followUp';
}

export const BILINGUAL_ADVICE_PRESETS: BilingualItem[] = [
  // General Medication & Rest
  {
    id: 'rest_plenty',
    english: 'Take adequate physical rest and drink plenty of clean, boiled water.',
    hindi: 'पर्याप्त विश्राम करें और स्वच्छ, उबला हुआ पानी प्रचुर मात्रा में पिएं।',
    category: 'general'
  },
  {
    id: 'complete_course',
    english: 'Complete the full course of prescribed medicines; do not stop abruptly.',
    hindi: 'दवाइयों का निर्धारित कोर्स पूरा करें; बीच में बिना परामर्श दवा बंद न करें।',
    category: 'general'
  },
  {
    id: 'take_after_food',
    english: 'Take medications strictly after meals to prevent gastric irritation.',
    hindi: 'पेट में जलन व एसिडिटी से बचाव के लिए दवाइयां भोजन के बाद ही लें।',
    category: 'general'
  },
  {
    id: 'avoid_self_medication',
    english: 'Strictly avoid self-medication and over-the-counter painkillers without prescription.',
    hindi: 'बिना डॉक्टर की सलाह के मेडिकल स्टोर से दर्द निवारक दवाइयां बिल्कुल न लें।',
    category: 'general'
  },

  // Diet & Lifestyle
  {
    id: 'light_diet',
    english: 'Consume light, easily digestible, home-cooked food (Khichdi, Dalia, Soups).',
    hindi: 'हल्का, सुपाच्य और ताजा घर का बना भोजन (खिचड़ी, दलिया, सूप) ही खाएं।',
    category: 'diet'
  },
  {
    id: 'avoid_oily_spicy',
    english: 'Avoid excessively oily, deep-fried, spicy, and outside street food.',
    hindi: 'अत्यधिक तला-भुना, मसालेदार, तीखा एवं बाहर का खुला खाना खाने से परहेज करें।',
    category: 'diet'
  },
  {
    id: 'ors_hydration',
    english: 'Take Oral Rehydration Salts (ORS) solution, fresh coconut water, and lemon water frequently.',
    hindi: 'ओ.आर.एस. (ORS) घोल, नारियल पानी और नींबू पानी का बार-बार सेवन करें।',
    category: 'diet'
  },
  {
    id: 'steam_warm_water',
    english: 'Take steam inhalation twice daily and gargle with lukewarm salt water.',
    hindi: 'दिन में दो बार भाप (स्टीम) लें और हल्के गुनगुने नमक के पानी से गरारे करें।',
    category: 'diet'
  },

  // Red Flags / Danger Signs
  {
    id: 'red_flag_fever',
    english: 'If fever persists above 102°F or is accompanied by confusion/chills, seek immediate emergency care.',
    hindi: 'यदि बुखार १०२ डिग्री से अधिक बना रहे या बेहोशी व कंपकंपी हो, तो तुरंत आपातकालीन कक्ष में संपर्क करें।',
    category: 'redFlags'
  },
  {
    id: 'red_flag_breathing',
    english: 'Rush to emergency immediately if you experience shortness of breath, chest pain, or severe weakness.',
    hindi: 'सांस फूलने, छाती में दर्द, अत्यधिक बेचैनी या चक्कर आने पर तुरंत आपातकालीन चिकित्सा सहायता लें।',
    category: 'redFlags'
  },
  {
    id: 'red_flag_dehydration',
    english: 'Seek immediate consultation if urine output is markedly reduced or in case of persistent vomiting.',
    hindi: 'पेशाब बहुत कम होने या लगातार उल्टी होने की स्थिति में तुरंत नजदीकी अस्पताल पहुंचे।',
    category: 'redFlags'
  },
  {
    id: 'red_flag_bleeding',
    english: 'Visit emergency room immediately in case of blood in vomiting, cough, or black tarry stools.',
    hindi: 'उल्टी, खांसी में खून आने अथवा काले रंग का मल आने की स्थिति में तुरंत आपातकालीन विभाग में दिखाएं।',
    category: 'redFlags'
  },

  // Follow-up
  {
    id: 'fu_3_days',
    english: 'Review in OPD after 3 days with all investigation reports, or earlier if symptoms worsen.',
    hindi: 'सभी जांच रिपोर्टों के साथ ३ दिन बाद ओपीडी में पुनः दिखाएं, अथवा तबीयत बिगड़ने पर तुरंत आएं।',
    category: 'followUp'
  },
  {
    id: 'fu_5_days',
    english: 'Follow up in OPD after 5 days for routine clinical re-evaluation.',
    hindi: '५ दिन बाद स्वास्थ्य के पुनः परीक्षण हेतु ओपीडी में संपर्क करें।',
    category: 'followUp'
  },
  {
    id: 'fu_sos',
    english: 'Review in OPD as and when needed (SOS) if symptoms recur or persist.',
    hindi: 'लक्षण दोबारा उभरने अथवा बने रहने पर आवश्यकतानुसार (SOS) ओपीडी में परामर्श लें।',
    category: 'followUp'
  }
];

export const TIMING_TRANSLATIONS: Record<string, string> = {
  'Before food': 'भोजन से पहले (खाली पेट)',
  'After food': 'भोजन के बाद',
  'With food': 'भोजन के साथ',
  'Empty stomach': 'सुबह खाली पेट',
  'At bedtime (HS)': 'रात को सोते समय',
  'Bedtime': 'रात को सोते समय',
  'SOS / As needed': 'जरूरत पड़ने पर',
  'SOS': 'जरूरत पड़ने पर',
  '1-0-0': 'सुबह १ बार',
  '0-1-0': 'दोपहर १ बार',
  '0-0-1': 'रात १ बार',
  '1-0-1': 'सुबह और रात (दिन में २ बार)',
  '1-1-1': 'सुबह, दोपहर और रात (दिन में ३ बार)',
  '1-1-1-1': 'दिन में ४ बार (हर ६ घंटे में)',
  'STAT': 'तुरंत (अभी एक बार)'
};

export interface LabPrerequisiteRule {
  id: string;
  testPattern: RegExp;
  english: string;
  hindi: string;
}

export const LAB_PREREQUISITE_RULES: LabPrerequisiteRule[] = [
  {
    id: 'overnight_fasting',
    testPattern: /\b(fbs|fasting blood sugar|lipid profile|cholesterol|triglycerides|fasting insulin|ogtt)\b/i,
    english: '10–12 hours of overnight fasting is required (plain water permitted).',
    hindi: '१०-१२ घंटे रात भर खाली पेट रहना आवश्यक है (सादा पानी पी सकते हैं)।'
  },
  {
    id: 'post_meal_glucose',
    testPattern: /\b(ppbs|post prandial|post-meal|2-hour post|2 hour post)\b/i,
    english: 'Sample to be collected exactly 2 hours after completing a normal meal.',
    hindi: 'सामान्य भोजन पूरा करने के ठीक २ घंटे बाद नमूना लिया जाना चाहिए।'
  },
  {
    id: 'ogct_dipsi',
    testPattern: /\b(ogct|dipsi|75 gm glucose|75g oral glucose)\b/i,
    english: 'Sample collected 2 hours after 75 g oral glucose load (fasting not required).',
    hindi: '७५ ग्राम ग्लूकोज लेने के २ घंटे बाद नमूना एकत्र किया जाता है (उपवास की आवश्यकता नहीं है)।'
  },
  {
    id: 'urine_routine',
    testPattern: /\b(urine routine|urine microscopy|urine protein|urine sugar|urine ketone|urine culture|urine c\/s|clean-catch)\b/i,
    english: 'Collect a clean-catch midstream first-morning urine sample in a sterile container.',
    hindi: 'सुबह का पहला पेशाब, बीच की धार से स्वच्छ बाँझ कंटेनर में एकत्र करें।'
  },
  {
    id: 'urine_24h',
    testPattern: /\b(24 hour|24-hour|24 hrs|24 hours|vma)\b/i,
    english: 'Discard first morning void, then collect all urine for the next 24 hours in the lab-provided container.',
    hindi: 'सुबह का पहला पेशाब त्याग दें, फिर अगले २४ घंटे का सारा पेशाब लैब द्वारा दिए गए कंटेनर में एकत्र करें।'
  },
  {
    id: 'semen_analysis',
    testPattern: /\b(semen)\b/i,
    english: '2 to 5 days of sexual abstinence is required prior to sample collection.',
    hindi: 'नमूना एकत्र करने से पहले २ से ५ दिनों का यौन परहेज आवश्यक है।'
  },
  {
    id: 'cortisol',
    testPattern: /\b(cortisol)\b/i,
    english: 'Morning sample to be drawn between 8:00 AM and 9:00 AM (or evening sample around 4:00 PM as advised).',
    hindi: 'सुबह का नमूना प्रातः ८:०० से ९:०० के बीच लिया जाना चाहिए (या परामर्श अनुसार शाम लगभग ४:०० बजे)।'
  },
  {
    id: 'stool',
    testPattern: /\b(stool|hanging drop|occult blood)\b/i,
    english: 'Collect fresh stool sample in a clean, dry container without urine contamination.',
    hindi: 'पेशाब के संदूषण के बिना स्वच्छ, सूखे कंटेनर में ताजा मल का नमूना एकत्र करें।'
  },
  {
    id: 'sputum',
    testPattern: /\b(sputum|afb|zn stain)\b/i,
    english: 'Collect early morning deep-cough sputum sample after rinsing mouth with plain water.',
    hindi: 'सादे पानी से मुँह धोने के बाद सुबह जल्दी गहरी खाँसी से बलगम का नमूना एकत्र करें।'
  }
];

/**
 * Returns dynamic test-specific patient preparation instructions based only on ordered lab tests.
 * If none of the tests need preparation, returns an empty array.
 */
export const getActiveLabPrerequisites = (labOrders: LabOrderItem[]): { id: string; english: string; hindi: string }[] => {
  if (!labOrders || labOrders.length === 0) return [];

  const matched = new Map<string, { id: string; english: string; hindi: string }>();

  for (const order of labOrders) {
    const testText = `${order.testName} ${order.category || ''} ${order.notes || ''}`;
    for (const rule of LAB_PREREQUISITE_RULES) {
      // Avoid matching general urine for 24-hour urine tests
      if (rule.id === 'urine_routine' && /\b(24 hour|24-hour|24 hrs|24 hours)\b/i.test(testText)) {
        continue;
      }
      if (rule.testPattern.test(testText)) {
        matched.set(rule.id, { id: rule.id, english: rule.english, hindi: rule.hindi });
      }
    }
  }

  return Array.from(matched.values());
};
