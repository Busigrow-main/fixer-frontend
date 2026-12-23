/** The technician application form: its layout, words in two languages, and API types. */

export const JOIN_PATH = "/join";
export const JOIN_URL = "https://fixxer.in/join";

export const STEPS = ["about", "address", "skills", "experience", "work"] as const;
export type Step = (typeof STEPS)[number];
export type Answer = string | boolean | string[];
export type Answers = Record<string, Answer>;
export type Problem = "REQUIRED" | "INVALID" | "UNDER_18";
export type Problems = Partial<Record<Step, Record<string, Problem>>>;
export type Level = "REQUIRED" | "OPTIONAL" | "HIDDEN";

export type HiringForm = {
  open: boolean;
  questions: Record<string, Level>;
  /** Every list on the form comes from the API, in English. */
  choices: Record<string, string[]>;
};
export type MyApplication =
  | { sent: true; number: string }
  | { sent: false; answers: Record<Step, Answers>; problems: Problems; resumeAt: Step };

export type Lang = "en" | "hi";
export type Words = Record<Lang, string>;
const w = (en: string, hi: string): Words => ({ en, hi });

export type FieldSpec = {
  name: string;
  kind:
    "text" | "tel" | "digits" | "email" | "date" | "area" | "select" | "radio" | "many" | "tick";
  label: Words;
  hint?: Words;
  /** Heading above the first of a group of ticks. */
  group?: Words;
  question?: string;
  /** Belongs to a question but stays optional even when that is required. */
  extra?: boolean;
  /** Two fields next to each other. */
  half?: boolean;
  max?: number;
  autoComplete?: string;
};

export const FORM: Record<Step, { title: Words; intro: Words; fields: FieldSpec[] }> = {
  about: {
    title: w("About you", "आपके बारे में"),
    intro: w("You can apply without a CV.", "आवेदन के लिए CV की ज़रूरत नहीं है।"),
    fields: [
      {
        name: "fullName",
        kind: "text",
        label: w("Full name", "पूरा नाम"),
        hint: w("As written on your ID.", "जैसा आपके पहचान पत्र पर लिखा है।"),
        max: 80,
        autoComplete: "name",
      },
      {
        name: "phone",
        kind: "tel",
        label: w("Mobile number", "मोबाइल नंबर"),
        hint: w("We will call you on this number.", "हम इसी नंबर पर कॉल करेंगे।"),
        max: 16,
        autoComplete: "tel-national",
      },
      {
        name: "whatsapp",
        kind: "tick",
        label: w("This number is on WhatsApp", "यह नंबर WhatsApp पर है"),
      },
      {
        name: "dob",
        kind: "date",
        label: w("Date of birth", "जन्म तिथि"),
        hint: w("You must be 18 or older.", "आपकी उम्र 18 साल या उससे ज़्यादा होनी चाहिए।"),
        autoComplete: "bday",
      },
      {
        name: "email",
        kind: "email",
        label: w("Email", "ईमेल"),
        question: "email",
        max: 120,
        autoComplete: "email",
      },
      {
        name: "languages",
        kind: "many",
        label: w("Languages you speak with customers", "ग्राहकों से किन भाषाओं में बात करते हैं"),
        question: "languages",
      },
    ],
  },
  address: {
    title: w("Where you live", "आप कहाँ रहते हैं"),
    intro: w("So we can offer you jobs near home.", "ताकि हम घर के पास काम दे सकें।"),
    fields: [
      {
        name: "house",
        kind: "text",
        label: w("House number and street", "मकान नंबर और गली"),
        max: 120,
        autoComplete: "address-line1",
      },
      {
        name: "area",
        kind: "text",
        label: w("Area or landmark", "मोहल्ला या पास की जगह"),
        max: 120,
        autoComplete: "address-line2",
      },
      {
        name: "pincode",
        kind: "digits",
        label: w("Pincode", "पिनकोड"),
        max: 6,
        half: true,
        autoComplete: "postal-code",
      },
      {
        name: "city",
        kind: "text",
        label: w("City or town", "शहर या कस्बा"),
        max: 80,
        half: true,
        autoComplete: "address-level2",
      },
      { name: "state", kind: "select", label: w("State", "राज्य") },
      {
        name: "travel",
        kind: "select",
        label: w("How far can you travel for a job?", "काम के लिए कितनी दूर जा सकते हैं?"),
      },
      {
        name: "twoWheeler",
        kind: "tick",
        group: w("How you travel", "आने-जाने का साधन"),
        label: w("I have a two-wheeler", "मेरे पास बाइक या स्कूटर है"),
      },
      {
        name: "licence",
        kind: "tick",
        label: w("I have a driving licence", "मेरे पास ड्राइविंग लाइसेंस है"),
      },
    ],
  },
  skills: {
    title: w("What you repair", "आप क्या ठीक करते हैं"),
    intro: w(
      "Choose everything you have really worked on.",
      "जिन पर आपने सच में काम किया है, वे सब चुनें।",
    ),
    fields: [
      {
        name: "appliances",
        kind: "many",
        label: w("Which appliances can you repair?", "आप कौन-से उपकरण ठीक कर सकते हैं?"),
        hint: w("Tick all that apply.", "जो भी सही हों, सब पर टिक करें।"),
      },
      {
        name: "work",
        kind: "many",
        label: w("Work you can do without help", "जो काम आप अकेले कर सकते हैं"),
        hint: w(
          "Tick only what you can do alone. We check this in the skill test.",
          "वही चुनें जो आप अकेले कर सकते हैं। हम इसे टेस्ट में देखेंगे।",
        ),
        question: "work",
      },
      {
        name: "brands",
        kind: "many",
        label: w("Brands you have worked on", "किन ब्रांड पर काम किया है"),
        question: "brands",
      },
      {
        name: "otherBrand",
        kind: "text",
        label: w("Any other brand", "कोई और ब्रांड"),
        question: "brands",
        extra: true,
        max: 80,
      },
    ],
  },
  experience: {
    title: w("Your experience", "आपका अनुभव"),
    intro: w("Beginners can apply too.", "नए लोग भी आवेदन कर सकते हैं।"),
    fields: [
      {
        name: "years",
        kind: "select",
        label: w("How long have you done repair work?", "कितने समय से रिपेयर का काम कर रहे हैं?"),
      },
      {
        name: "lastWorkplace",
        kind: "text",
        label: w("Last workplace", "पिछली काम की जगह"),
        question: "lastWorkplace",
        max: 120,
        half: true,
      },
      {
        name: "lastRole",
        kind: "text",
        label: w("Your job there", "वहाँ आपका काम"),
        question: "lastWorkplace",
        extra: true,
        max: 80,
        half: true,
      },
      {
        name: "serviceCentre",
        kind: "tick",
        label: w(
          "I have worked at a brand's authorised service centre",
          "मैंने किसी ब्रांड के अधिकृत सर्विस सेंटर में काम किया है",
        ),
      },
      { name: "education", kind: "select", label: w("Highest education", "सबसे ऊँची पढ़ाई") },
      {
        name: "certificates",
        kind: "many",
        label: w("Certificates you have", "आपके पास कौन-से सर्टिफ़िकेट हैं"),
        question: "certificates",
      },
      {
        name: "summary",
        kind: "area",
        label: w("About your work", "अपने काम के बारे में"),
        hint: w(
          "Tell us what you repair most and a hard job you solved.",
          "बताएँ कि आप सबसे ज़्यादा क्या ठीक करते हैं और कौन-सा मुश्किल काम सुलझाया।",
        ),
        question: "summary",
        max: 500,
      },
      {
        name: "referenceName",
        kind: "text",
        label: w("Reference name", "जानने वाले का नाम"),
        question: "reference",
        max: 80,
        half: true,
      },
      {
        name: "referencePhone",
        kind: "tel",
        label: w("Reference mobile", "उनका मोबाइल"),
        question: "reference",
        max: 16,
        half: true,
      },
    ],
  },
  work: {
    title: w("Working with Fixxer", "Fixxer के साथ काम"),
    intro: w("Last step.", "आखिरी कदम।"),
    fields: [
      {
        name: "joinAs",
        kind: "radio",
        label: w("How do you want to work?", "आप कैसे काम करना चाहते हैं?"),
      },
      {
        name: "startWhen",
        kind: "select",
        label: w("When can you start?", "कब से शुरू कर सकते हैं?"),
        half: true,
      },
      {
        name: "expectedPay",
        kind: "digits",
        label: w("Expected monthly pay (₹)", "हर महीने कितनी तनख्वाह चाहिए (₹)"),
        question: "expectedPay",
        max: 7,
        half: true,
      },
      {
        name: "tools",
        kind: "many",
        label: w("Tools you own", "आपके अपने औज़ार"),
        question: "tools",
      },
      {
        name: "has",
        kind: "many",
        label: w("Other things you have", "आपके पास और क्या है"),
        hint: w(
          "Only tick them. Do not send any numbers or photos now.",
          "सिर्फ़ टिक करें। अभी कोई नंबर या फ़ोटो न भेजें।",
        ),
      },
      {
        name: "heardFrom",
        kind: "select",
        label: w("How did you hear about us?", "हमारे बारे में कैसे पता चला?"),
        question: "heardFrom",
      },
      {
        name: "consent",
        kind: "tick",
        label: w(
          "Fixxer may use these details to consider me for work and call or WhatsApp me about it.",
          "Fixxer मुझे काम देने पर विचार करने के लिए ये जानकारी इस्तेमाल कर सकता है और मुझे कॉल या WhatsApp कर सकता है।",
        ),
        hint: w(
          "Only the Fixxer hiring team sees them. You can ask us to delete them at any time.",
          "इसे सिर्फ़ Fixxer की भर्ती टीम देखती है। आप कभी भी इसे हटाने को कह सकते हैं।",
        ),
      },
    ],
  },
};

/** Hindi for the choices the API sends. Brand names and anything new stay as they are. */
const HINDI: Record<string, string> = {
  Hindi: "हिंदी",
  English: "अंग्रेज़ी",
  Bhojpuri: "भोजपुरी",
  Maithili: "मैथिली",
  Magahi: "मगही",
  Urdu: "उर्दू",
  Bihar: "बिहार",
  Jharkhand: "झारखंड",
  "Uttar Pradesh": "उत्तर प्रदेश",
  "West Bengal": "पश्चिम बंगाल",
  Other: "अन्य",
  "Up to 5 km": "5 किमी तक",
  "Up to 10 km": "10 किमी तक",
  "Up to 20 km": "20 किमी तक",
  "Anywhere in Patna": "पटना में कहीं भी",
  "Outside Patna too": "पटना के बाहर भी",
  AC: "एसी",
  Refrigerator: "फ़्रिज",
  "Washing machine": "वॉशिंग मशीन",
  Microwave: "माइक्रोवेव",
  "Deep freezer": "डीप फ़्रीज़र",
  "Water purifier": "वॉटर प्यूरीफ़ायर",
  Geyser: "गीज़र",
  TV: "टीवी",
  Chimney: "चिमनी",
  "Gas charging": "गैस भरना",
  "AC fitting and removal": "एसी लगाना और निकालना",
  "Electrical wiring": "बिजली की वायरिंग",
  "Circuit board repair": "सर्किट बोर्ड (PCB) रिपेयर",
  "Compressor change": "कंप्रेसर बदलना",
  "Copper pipe brazing": "कॉपर पाइप की ब्रेज़िंग",
  "Inverter models": "इन्वर्टर मॉडल",
  "Motor and drum work": "मोटर और ड्रम का काम",
  "No experience yet": "अभी अनुभव नहीं है",
  "Less than 1 year": "1 साल से कम",
  "1 to 3 years": "1 से 3 साल",
  "3 to 5 years": "3 से 5 साल",
  "5 to 10 years": "5 से 10 साल",
  "More than 10 years": "10 साल से ज़्यादा",
  "Below Class 8": "आठवीं से कम",
  "Class 8 pass": "आठवीं पास",
  "Class 10 pass": "दसवीं पास",
  "Class 12 pass": "बारहवीं पास",
  ITI: "ITI",
  Diploma: "डिप्लोमा",
  Degree: "डिग्री",
  "ITI: refrigeration and AC": "ITI: रेफ़्रिजरेशन और एसी",
  "ITI: electrician": "ITI: इलेक्ट्रीशियन",
  "Government skill certificate": "सरकारी कौशल सर्टिफ़िकेट",
  "Brand training certificate": "ब्रांड ट्रेनिंग सर्टिफ़िकेट",
  "Full-time with Fixxer": "Fixxer में फ़ुल-टाइम",
  "As an independent partner": "स्वतंत्र पार्टनर के रूप में",
  "Either is fine": "दोनों ठीक हैं",
  "Right away": "अभी से",
  "Within 15 days": "15 दिन के अंदर",
  "Within 1 month": "1 महीने के अंदर",
  Later: "बाद में",
  Multimeter: "मल्टीमीटर",
  "Clamp meter": "क्लैंप मीटर",
  "Gas gauge set": "गैस गेज सेट",
  "Vacuum pump": "वैक्यूम पंप",
  "Brazing torch": "ब्रेज़िंग टॉर्च",
  "Drill machine": "ड्रिल मशीन",
  Smartphone: "स्मार्टफ़ोन",
  "Aadhaar card": "आधार कार्ड",
  "PAN card": "पैन कार्ड",
  "Bank account": "बैंक खाता",
  "Friend or relative": "दोस्त या रिश्तेदार",
  "Fixxer technician": "Fixxer का टेक्नीशियन",
  WhatsApp: "WhatsApp",
  "Facebook or Instagram": "Facebook या Instagram",
  Google: "Google",
};
export const choiceText = (choice: string, lang: Lang) =>
  lang === "hi" ? (HINDI[choice] ?? choice) : choice;

const CHOICE_NOTES: Record<string, Words> = {
  "Full-time with Fixxer": w("Fixxer plans your jobs each day.", "हर दिन का काम Fixxer तय करता है।"),
  "As an independent partner": w("You take jobs when you are free.", "जब समय हो, तब काम लें।"),
  "Either is fine": w("We will discuss it on the call.", "इस पर हम कॉल पर बात करेंगे।"),
};
export const choiceNote = (choice: string, lang: Lang) => CHOICE_NOTES[choice]?.[lang];

const INVALID: Record<string, Words> = {
  phone: w("Enter a 10-digit mobile number", "10 अंकों का मोबाइल नंबर लिखें"),
  referencePhone: w("Enter a 10-digit mobile number", "10 अंकों का मोबाइल नंबर लिखें"),
  pincode: w("Enter a 6-digit pincode", "6 अंकों का पिनकोड लिखें"),
  email: w("Enter a full email, like name@gmail.com", "पूरा ईमेल लिखें, जैसे name@gmail.com"),
  dob: w("Check the date of birth", "जन्म तिथि जाँच लें"),
  expectedPay: w("Enter the amount in numbers, like 18000", "रकम अंकों में लिखें, जैसे 18000"),
};
export function problemText(field: FieldSpec, problem: Problem, lang: Lang): string {
  if (problem === "UNDER_18")
    return w("You must be 18 or older to apply", "आवेदन के लिए उम्र 18 साल या ज़्यादा होनी चाहिए")[lang];
  if (problem === "INVALID" && INVALID[field.name]) return INVALID[field.name][lang];
  if (field.name === "consent")
    return w("Tick this box to send your application", "आवेदन भेजने के लिए इस पर टिक करें")[lang];
  if (field.kind === "many") return w("Tick at least one", "कम से कम एक पर टिक करें")[lang];
  if (field.kind === "select" || field.kind === "radio") return w("Choose one", "एक चुनें")[lang];
  return w("Please fill this in", "कृपया इसे भरें")[lang];
}

/** १२३ typed on a Hindi keyboard is 123. */
export const digits = (value: string) =>
  value.replace(/[\u0966-\u096F]/g, (d) => String(d.charCodeAt(0) - 0x0966)).replace(/\D/g, "");

/** "RAVI KUMAR" and "ravi kumar" become "Ravi Kumar"; "McDonald" stays. */
const properName = (value: string) =>
  value === value.toLowerCase() || value === value.toUpperCase()
    ? value
        .toLowerCase()
        .replace(
          /(^|[\s.'-])(\p{L})/gu,
          (_, before: string, letter: string) => `${before}${letter.toUpperCase()}`,
        )
    : value;

const FORMATS: Record<string, (value: string) => string> = {
  fullName: properName,
  referenceName: properName,
  city: properName,
  email: (value) => value.replace(/\s/g, "").toLowerCase(),
  // "+91 98765 43210" and "098765 43210" are the same number.
  phone: (value) => digits(value).replace(/^(?:91|0)(?=\d{10}$)/, ""),
  referencePhone: (value) => FORMATS.phone(value),
  pincode: digits,
  expectedPay: digits,
};

/** One way of writing each answer. The API repeats this (src/hiring/hiring.form.ts). */
export function tidy(name: string, value: string): string {
  const text = value
    .normalize("NFC")
    // Invisible characters that come along with copied text.
    .replace(/[\u200B\u2060\uFEFF]/g, "")
    .replace(/[^\S\n]+/g, " ")
    .replace(/ ?\n ?/g, "\n")
    .replace(/\n{3,}/g, "\n\n");
  const clean = (name === "summary" ? text : text.replace(/\n/g, " "))
    .replace(/<[^>]*>/g, "")
    .replace(/[<>]/g, "")
    .trim()
    .replace(/ {2,}/g, " ");
  return (FORMATS[name] ?? String)(clean);
}

/** Every save goes through this, so the server only ever receives clean answers. */
export const cleanAnswers = (answers: Answers): Answers =>
  Object.fromEntries(
    Object.entries(answers).map(([name, value]) => [
      name,
      typeof value === "string"
        ? tidy(name, value)
        : Array.isArray(value)
          ? [...new Set(value)]
          : value,
    ]),
  );

/** The questions the admin left on. */
export const shownFields = (step: Step, form: HiringForm) =>
  FORM[step].fields.filter((f) => !f.question || form.questions[f.question] !== "HIDDEN");

export const isOptional = (field: FieldSpec, form: HiringForm) =>
  field.question
    ? !!field.extra || form.questions[field.question] !== "REQUIRED"
    : field.kind === "many" && field.name !== "appliances";

/** Google refuses to sign people in inside these apps' own browsers. */
export const isInAppBrowser = (agent: string) => /FBAN|FBAV|FB_IAB|Instagram/i.test(agent);

export const WORDS = {
  heading: w("Technician application", "टेक्नीशियन आवेदन"),
  /** The words before and after the Fixxer name. */
  startTitle: {
    en: ["Good at repairs? Come work with ", ""],
    hi: ["मरम्मत का हुनर है? ", " के साथ काम करें"],
  },
  startIntro: w(
    "We find the customers and plan the visits. You fix ACs, fridges and washing machines across Patna.",
    "ग्राहक हम ढूँढते हैं और विज़िट हम तय करते हैं। आप पटना में एसी, फ़्रिज और वॉशिंग मशीन ठीक करते हैं।",
  ),
  photoAlt: w("A technician in a red shirt and work overalls", "लाल शर्ट और वर्कवियर में एक टेक्नीशियन"),
  applyNote: w(
    "5 short steps. Stop any time and continue later.",
    "5 छोटे कदम। कभी भी रुकें और बाद में जारी रखें।",
  ),
  applyNow: w("Apply now", "अभी आवेदन करें"),
  perksTitle: w("What you get with Fixxer", "Fixxer में आपको क्या मिलता है"),
  perks: [
    {
      icon: "payments",
      title: w("Pay every month", "हर महीने वेतन"),
      text: w(
        "Full-time technicians get a monthly salary. Tell us what you expect in the form.",
        "फ़ुल-टाइम टेक्नीशियन को मासिक वेतन मिलता है। आप कितना चाहते हैं, फ़ॉर्म में बताएँ।",
      ),
    },
    {
      icon: "event_available",
      title: w("Your day is planned", "आपका दिन पहले से तय"),
      text: w(
        "Each visit has a customer, an address and a time. You do not have to look for work.",
        "हर विज़िट का ग्राहक, पता और समय तय होता है। आपको काम ढूँढना नहीं पड़ता।",
      ),
    },
    {
      icon: "location_on",
      title: w("Work in and around Patna", "पटना और आसपास काम"),
      text: w(
        "You tell us where you live and how far you can travel.",
        "आप बताते हैं कि कहाँ रहते हैं और कितनी दूर जा सकते हैं।",
      ),
    },
    {
      icon: "school",
      title: w("Beginners can apply", "नए लोग भी आवेदन करें"),
      text: w(
        "Skill matters more than certificates. You show it in a short practical test.",
        "सर्टिफ़िकेट से ज़्यादा हुनर ज़रूरी है। आप उसे एक छोटे प्रैक्टिकल टेस्ट में दिखाते हैं।",
      ),
    },
    {
      icon: "handshake",
      title: w("Full-time or partner", "फ़ुल-टाइम या पार्टनर"),
      text: w(
        "Join our team full-time, or tell us you prefer to work independently.",
        "हमारी टीम में फ़ुल-टाइम जुड़ें, या बताएँ कि आप स्वतंत्र काम करना चाहते हैं।",
      ),
    },
    {
      icon: "money_off",
      title: w("No fee, ever", "कोई फ़ीस नहीं"),
      text: w(
        "Fixxer never asks for money to apply or to join.",
        "Fixxer आवेदन करने या जुड़ने के लिए कभी पैसे नहीं माँगता।",
      ),
    },
  ],
  repairTitle: w("What you will repair", "आप क्या ठीक करेंगे"),
  repairText: w(
    "You do not need to know all of them. Choose the ones you have worked on.",
    "सब कुछ आना ज़रूरी नहीं। जिन पर काम किया है, वही चुनें।",
  ),
  repairAlso: w("Also:", "और भी:"),
  howTitle: w("How to join", "कैसे जुड़ें"),
  howSteps: [
    {
      title: w("Fill the form", "फ़ॉर्म भरें"),
      text: w("On your phone, in Hindi or English.", "अपने फ़ोन पर, हिंदी या अंग्रेज़ी में।"),
    },
    {
      title: w("Talk to us", "हमसे बात करें"),
      text: w("We call you about your work.", "हम आपके काम के बारे में कॉल करते हैं।"),
    },
    {
      title: w("Take a skill test", "हुनर का टेस्ट दें"),
      text: w("A short practical repair test.", "मरम्मत का एक छोटा प्रैक्टिकल टेस्ट।"),
    },
    {
      title: w("Bring your papers", "काग़ज़ लाएँ"),
      text: w(
        "Original ID, PAN and bank proof. Then you join.",
        "असली पहचान पत्र, PAN और बैंक का प्रमाण। फिर आप जुड़ जाते हैं।",
      ),
    },
  ],
  asksTitle: w("Common questions", "आम सवाल"),
  asks: [
    {
      title: w("Do I need a CV?", "क्या CV चाहिए?"),
      text: w(
        "No. The form asks a few simple questions instead.",
        "नहीं। फ़ॉर्म में बस कुछ आसान सवाल हैं।",
      ),
    },
    {
      title: w("Do I upload my Aadhaar or PAN?", "क्या Aadhaar या PAN अपलोड करना है?"),
      text: w(
        "No. Do not send numbers or photos. We look at the originals in person after the skill test.",
        "नहीं। कोई नंबर या फ़ोटो न भेजें। टेस्ट के बाद हम असली काग़ज़ सामने देखते हैं।",
      ),
    },
    {
      title: w("Why do I need Gmail?", "Gmail क्यों चाहिए?"),
      text: w(
        "It keeps your answers private and lets you continue on any phone.",
        "इससे आपके जवाब सुरक्षित रहते हैं और आप किसी भी फ़ोन पर जारी रख सकते हैं।",
      ),
    },
    {
      title: w("Who sees my details?", "मेरी जानकारी कौन देखता है?"),
      text: w(
        "Only the Fixxer hiring team. You can ask us to delete them at any time.",
        "सिर्फ़ Fixxer की भर्ती टीम। आप कभी भी उसे हटाने को कह सकते हैं।",
      ),
    },
  ],
  endTitle: w("Ready to start?", "शुरू करने के लिए तैयार?"),
  callUs: w("Call us", "कॉल करें"),
  signIn: w("Sign in with Gmail to start or continue", "शुरू या जारी रखने के लिए Gmail से साइन इन करें"),
  phoneLogin: w(
    "You are signed in with a mobile number. Sign in with Gmail to apply, so only you can open your details.",
    "आप मोबाइल नंबर से साइन इन हैं। आवेदन के लिए Gmail से साइन इन करें, ताकि आपकी जानकारी सिर्फ़ आप खोल सकें।",
  ),
  inApp: w(
    "Gmail sign-in does not work inside this app. Open the menu (⋮) and choose “Open in browser”.",
    "इस ऐप के अंदर Gmail साइन इन नहीं चलता। मेन्यू (⋮) खोलें और “Open in browser” चुनें।",
  ),
  noGoogle: w(
    "Sign-in is not available right now. Please call us on +91 70047 71388.",
    "अभी साइन इन नहीं हो पा रहा। कृपया +91 70047 71388 पर कॉल करें।",
  ),
  closedTitle: w("We are not hiring right now", "अभी भर्ती बंद है"),
  closedText: w(
    "Please check this page again later. Anything you saved is kept.",
    "कृपया यह पेज बाद में फिर देखें। आपने जो सेव किया है, वह सुरक्षित है।",
  ),
  loadFailed: w("The form did not open. Check your internet.", "फ़ॉर्म नहीं खुला। अपना इंटरनेट जाँचें।"),
  retry: w("Try again", "फिर कोशिश करें"),
  optional: w("(optional)", "(ज़रूरी नहीं)"),
  choose: w("Choose one", "एक चुनें"),
  back: w("Back", "पीछे"),
  next: w("Continue", "आगे बढ़ें"),
  send: w("Send application", "आवेदन भेजें"),
  sending: w("Saving…", "सेव हो रहा है…"),
  saved: w("Saved", "सेव हो गया"),
  notSaved: w("Not saved yet. Check your internet.", "अभी सेव नहीं हुआ। अपना इंटरनेट जाँचें।"),
  fix: w("Please check the answers marked in red.", "लाल निशान वाले जवाब जाँचें।"),
  signedInAs: w("Signed in as", "साइन इन:"),
  notYou: w("Sign out", "साइन आउट"),
  discard: w("Delete my answers", "मेरे जवाब हटाएँ"),
  discardAsk: w(
    "Delete everything you filled in? This cannot be undone.",
    "भरी हुई सारी जानकारी हटा दें? इसे वापस नहीं लाया जा सकता।",
  ),
  sentTitle: w("We have your application", "आपका आवेदन मिल गया"),
  sentText: w("Keep this number for when we call:", "यह नंबर संभालकर रखें, हम कॉल करेंगे:"),
  nextTitle: w("What happens next", "आगे क्या होगा"),
  nextSteps: [
    w("We call you to talk about your work.", "हम कॉल करके आपके काम के बारे में बात करेंगे।"),
    w("You come for a short practical skill test.", "आप एक छोटे प्रैक्टिकल टेस्ट के लिए आएँगे।"),
    w(
      "If you pass, bring your original ID and bank details.",
      "पास होने पर अपना असली पहचान पत्र और बैंक की जानकारी लाएँ।",
    ),
  ],
  noMoney: w("Fixxer never asks for money to apply.", "Fixxer आवेदन के लिए कभी पैसे नहीं माँगता।"),
};
export const stepOf = (step: number, lang: Lang) =>
  lang === "hi" ? `कदम ${step} / ${STEPS.length}` : `Step ${step} of ${STEPS.length}`;
