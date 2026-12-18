// إعدادات الذكاء الاصطناعي (Gemini)
// المفتاح مخزّن في Netlify (Environment variables) باسم GEMINI_API_KEY
// والموقع يكلم Gemini عن طريق ملف السيرفر netlify/functions/gemini.mjs
window.CONFIG = {
  GEMINI_API_KEY: "",
  USE_PROXY: true,
  MODEL: "gemini-3.5-flash-lite",
  FALLBACK_MODEL: "gemini-3.8-flash"
};