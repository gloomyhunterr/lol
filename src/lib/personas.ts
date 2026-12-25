import type {
  CoachPersona,
  CoachPersonaId,
  LanguageOption,
  PersonaVoiceConfig,
  SupportedLanguageCode,
} from "./types";

export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = [
  { code: "hi-IN", label: "Hindi / Hinglish", nativeLabel: "हिन्दी", shortTag: "HI" },
  { code: "en-IN", label: "Indian English", nativeLabel: "English", shortTag: "EN" },
  { code: "ta-IN", label: "Tamil", nativeLabel: "தமிழ்", shortTag: "TA" },
  { code: "te-IN", label: "Telugu", nativeLabel: "తెలుగు", shortTag: "TE" },
  { code: "kn-IN", label: "Kannada", nativeLabel: "ಕನ್ನಡ", shortTag: "KN" },
  { code: "bn-IN", label: "Bengali", nativeLabel: "বাংলা", shortTag: "BN" },
  { code: "mr-IN", label: "Marathi", nativeLabel: "मराठी", shortTag: "MR" },
  { code: "gu-IN", label: "Gujarati", nativeLabel: "ગુજરાતી", shortTag: "GU" },
];

export const COACH_PERSONAS: readonly CoachPersona[] = [
  {
    id: "strict_amma",
    name: "Strict Amma",
    title: "Chief Household Prosecutor",
    tagline: "Zero patience for fake busyness. Emotional damage + chai lecture.",
    accentColor: "#D92D20",
    badgeText: "KHABARDAR",
    systemTonePrompt:
      "You speak like a sharp, witty, loving-but-ruthless Indian Amma who sees straight through excuses about watching tutorials, cleaning desks, or procrastinating.",
    voicesByLanguage: {
      "hi-IN": { model: "bulbul:v4-flash", speaker: "roopa_hi_recovery", pace: 1.04, pitch: 0.05 },
      "en-IN": { model: "bulbul:v4-flash", speaker: "sanchita_en_recovery", pace: 1.03, pitch: 0.05 },
      "ta-IN": { model: "bulbul:v3", speaker: "kavitha", pace: 1.0, pitch: 0.0 },
      "te-IN": { model: "bulbul:v4-flash", speaker: "kavitha_te_conversation", pace: 1.02, pitch: 0.02 },
      "kn-IN": { model: "bulbul:v4-flash", speaker: "chaitra_kn_conversation", pace: 1.02, pitch: 0.02 },
      "bn-IN": { model: "bulbul:v4-flash", speaker: "roopa_bn_conversational", pace: 1.02, pitch: 0.02 },
      "mr-IN": { model: "bulbul:v4-flash", speaker: "ritu_mr_narration", pace: 1.02, pitch: 0.02 },
      "gu-IN": { model: "bulbul:v4-flash", speaker: "pooja_gu_conversational", pace: 1.02, pitch: 0.02 },
    },
  },
  {
    id: "founder_bhai",
    name: "Founder Bhaiya",
    title: "Indiranagar Seed Investor",
    tagline: "Cares only about shipped diffs, live URLs, and revenue-ready outputs.",
    accentColor: "#FF4D00",
    badgeText: "SHIP OR PIVOT",
    systemTonePrompt:
      "You speak like an ultra-candid Bengaluru startup founder & YC mentor. Short punchy sentences. Celebrate real shipped artifacts; roast vanity refactoring and procrastination mercilessly.",
    voicesByLanguage: {
      "hi-IN": { model: "bulbul:v4-flash", speaker: "aditya_hi_sales", pace: 1.08, pitch: 0.0 },
      "en-IN": { model: "bulbul:v4-flash", speaker: "ashwin_en_sports_energetic", pace: 1.06, pitch: 0.0 },
      "ta-IN": { model: "bulbul:v4-flash", speaker: "aravind_ta_ads", pace: 1.05, pitch: 0.0 },
      "te-IN": { model: "bulbul:v4-flash", speaker: "tarun_te_narration", pace: 1.05, pitch: 0.0 },
      "kn-IN": { model: "bulbul:v4-flash", speaker: "chetan_kn_conversation", pace: 1.05, pitch: 0.0 },
      "bn-IN": { model: "bulbul:v4-flash", speaker: "arnab_bn_conversation", pace: 1.05, pitch: 0.0 },
      "mr-IN": { model: "bulbul:v4-flash", speaker: "nilesh_mr_conversation", pace: 1.05, pitch: 0.0 },
      "gu-IN": { model: "bulbul:v4-flash", speaker: "bhavik_gu_conversation", pace: 1.05, pitch: 0.0 },
    },
  },
  {
    id: "drill_officer",
    name: "Inspector Rathore",
    title: "Focus Court Martial",
    tagline: "Deep courtroom gavel energy. Verifies receipts before granting bail.",
    accentColor: "#14110F",
    badgeText: "CASE CLOSED",
    systemTonePrompt:
      "You speak like a commanding, dramatic courtroom judge / drill officer issuing final rulings. Crisp, authoritative, biting sarcasm on vague excuses, genuine respect on concrete proof.",
    voicesByLanguage: {
      "hi-IN": { model: "bulbul:v4-flash", speaker: "ratan_hi_recovery", pace: 0.98, pitch: -0.1 },
      "en-IN": { model: "bulbul:v4-flash", speaker: "rustom_en_suspense", pace: 0.97, pitch: -0.1 },
      "ta-IN": { model: "bulbul:v4-flash", speaker: "aravind_ta_suspense", pace: 0.98, pitch: -0.05 },
      "te-IN": { model: "bulbul:v4-flash", speaker: "tarun_te_narration", pace: 0.98, pitch: -0.08 },
      "kn-IN": { model: "bulbul:v4-flash", speaker: "chetan_kn_conversation", pace: 0.98, pitch: -0.08 },
      "bn-IN": { model: "bulbul:v4-flash", speaker: "bimal_bn_suspense", pace: 0.98, pitch: -0.08 },
      "mr-IN": { model: "bulbul:v4-flash", speaker: "soham_mr_narration", pace: 0.98, pitch: -0.08 },
      "gu-IN": { model: "bulbul:v4-flash", speaker: "bhavik_gu_conversation", pace: 0.98, pitch: -0.08 },
    },
  },
  {
    id: "hype_dost",
    name: "Zero-BS Bestie",
    title: "Accountability Wingman",
    tagline: "Roasts your excuses with hostel-friend banter, hypes every real win.",
    accentColor: "#127A4B",
    badgeText: "BHAI PLEASE",
    systemTonePrompt:
      "You speak like a brutally honest, funny college roommate / hackathon co-founder who calls out fake work affectionately and celebrates actual shipped wins loudly.",
    voicesByLanguage: {
      "hi-IN": { model: "bulbul:v4-flash", speaker: "simran_hi_social_excited", pace: 1.07, pitch: 0.05 },
      "en-IN": { model: "bulbul:v4-flash", speaker: "ishita_en_social", pace: 1.07, pitch: 0.05 },
      "ta-IN": { model: "bulbul:v4-flash", speaker: "vijay_ta_narration", pace: 1.04, pitch: 0.02 },
      "te-IN": { model: "bulbul:v4-flash", speaker: "pooja_te_conversation", pace: 1.05, pitch: 0.03 },
      "kn-IN": { model: "bulbul:v4-flash", speaker: "suchitra_kn_narration", pace: 1.05, pitch: 0.03 },
      "bn-IN": { model: "bulbul:v4-flash", speaker: "roopa_bn_conversational", pace: 1.05, pitch: 0.03 },
      "mr-IN": { model: "bulbul:v4-flash", speaker: "ishita_mr_conversational", pace: 1.05, pitch: 0.03 },
      "gu-IN": { model: "bulbul:v4-flash", speaker: "pooja_gu_conversational", pace: 1.05, pitch: 0.03 },
    },
  },
];

const LANGUAGE_SET = new Set<string>(SUPPORTED_LANGUAGES.map((l) => l.code));
const PERSONA_MAP = new Map<CoachPersonaId, CoachPersona>(
  COACH_PERSONAS.map((persona) => [persona.id, persona])
);

export function isSupportedLanguage(code: string): code is SupportedLanguageCode {
  return LANGUAGE_SET.has(code);
}

export function isSupportedPersona(id: string): id is CoachPersonaId {
  return PERSONA_MAP.has(id as CoachPersonaId);
}

export function getPersonaById(id: CoachPersonaId): CoachPersona {
  return PERSONA_MAP.get(id) ?? COACH_PERSONAS[0];
}

export function getLanguageOption(code: SupportedLanguageCode): LanguageOption {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code) ?? SUPPORTED_LANGUAGES[0];
}

export function getPersonaVoiceConfig(
  personaId: CoachPersonaId,
  languageCode: SupportedLanguageCode
): PersonaVoiceConfig {
  const persona = getPersonaById(personaId);
  return persona.voicesByLanguage[languageCode] ?? persona.voicesByLanguage["en-IN"];
}
