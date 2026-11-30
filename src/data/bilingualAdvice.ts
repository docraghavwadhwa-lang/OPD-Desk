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
  'Bedtime': 'रात को सोते समय',
  'Empty stomach': 'सुबह खाली पेट',
  '1-0-0': 'सुबह १ बार',
  '0-1-0': 'दोपहर १ बार',
  '0-0-1': 'रात १ बार',
  '1-0-1': 'सुबह और रात (दिन में २ बार)',
  '1-1-1': 'सुबह, दोपहर और रात (दिन में ३ बार)',
  '1-1-1-1': 'दिन में ४ बार (हर ६ घंटे में)',
  'SOS': 'जरूरत पड़ने पर (दर्द / बुखार होने पर)',
  'STAT': 'तुरंत (अभी एक बार)'
};
