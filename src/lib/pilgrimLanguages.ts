export type PilgrimLangCode = 'ar' | 'en' | 'id' | 'ur' | 'tr' | 'fr';

export interface PilgrimLangPack {
  code: PilgrimLangCode;
  nativeLabel: string;
  dir: 'rtl' | 'ltr';
  speechLocale: string;
  hi: string;
  reportTitle: string;
  reportSub: string;
  pkgTitle: string;
  examples: string[];
  clauses: Record<'س-01' | 'ع-02' | 'ن-03' | 'ن-04', string>;
  gotResolved: string;
  yesLabel: string;
  noLabel: string;
}

export const PILGRIM_LANG_PACKS: Record<PilgrimLangCode, PilgrimLangPack> = {
  ar: {
    code: 'ar',
    nativeLabel: 'العربية',
    dir: 'rtl',
    speechLocale: 'ar-SA',
    hi: 'أهلاً بك، ضيف الرحمن',
    reportTitle: 'بلّغ عن مشكلتك',
    reportSub: 'صف المشكلة صوتاً أو كتابة بأي لغة، ويمكنك إرفاق صورة.',
    pkgTitle: 'بنود باقتك (نموذج تجريبي — باقة عمرة 7 ليالٍ)',
    examples: [
      'الباص الترددي ما جا من ساعتين',
      'العشا ما وصل والساعة صارت 11',
      'الغرفة فيها 7 أشخاص والمكيف خربان',
    ],
    clauses: {
      'س-01': 'غرفة رباعية كحد أقصى 4 أشخاص، مكيّفة، مع دورة مياه خاصة.',
      'ع-02': 'ثلاث وجبات يومياً وفق الجدول المعتمد: فطور 6–9، غداء 12–3، عشاء 7–10، مع بديل صحي عند الطلب.',
      'ن-03': 'حافلة ترددية مكيّفة إلى الحرم كل 30 دقيقة من 4 فجراً حتى 12 ليلاً.',
      'ن-04': 'نقل بين مكة والمدينة بحافلة مكيّفة في الموعد المحدد، مع مساعدة لكبار السن.',
    },
    gotResolved: 'هل وصلك الحل فعلياً؟',
    yesLabel: 'نعم، تم الحل',
    noLabel: 'لا، تصعيد البلاغ',
  },
  en: {
    code: 'en',
    nativeLabel: 'English',
    dir: 'ltr',
    speechLocale: 'en-US',
    hi: 'Welcome, Guest of Allah',
    reportTitle: 'Report a problem',
    reportSub: 'Describe the issue by voice or text in any language, and optionally attach a photo.',
    pkgTitle: 'Your package terms (Sample — 7-Night Umrah)',
    examples: [
      'The shuttle bus has not come for 2 hours',
      'Dinner has not arrived and it is already 11 pm',
      'Our room has 7 people and the AC is broken',
    ],
    clauses: {
      'س-01': 'Quad room for a maximum of 4 people, air-conditioned, with a private bathroom.',
      'ع-02': 'Three meals a day on the approved schedule: breakfast 6–9, lunch 12–3, dinner 7–10, with a healthy alternative on request.',
      'ن-03': 'Air-conditioned shuttle bus to the Haram every 30 minutes from 4 am to midnight.',
      'ن-04': 'Transfer between Makkah and Madinah by air-conditioned bus on schedule, with assistance for the elderly.',
    },
    gotResolved: 'Was the issue resolved?',
    yesLabel: 'Yes, confirm closure',
    noLabel: 'No, escalate',
  },
  id: {
    code: 'id',
    nativeLabel: 'Bahasa Indonesia',
    dir: 'ltr',
    speechLocale: 'id-ID',
    hi: 'Selamat datang, Tamu Allah',
    reportTitle: 'Laporkan masalah',
    reportSub: 'Jelaskan masalah dengan suara atau teks. Anda bisa melampirkan foto.',
    pkgTitle: 'Ketentuan paket Anda (Contoh — Umrah 7 malam)',
    examples: [
      'Bus tidak datang sudah 2 jam, ibu saya sudah tua',
      'Makan malam belum datang, sudah jam 11',
      'Kamar kami diisi 7 orang dan AC rusak',
    ],
    clauses: {
      'س-01': 'Kamar berempat untuk maksimal 4 orang, ber-AC, dengan kamar mandi pribadi.',
      'ع-02': 'Tiga kali makan sehari sesuai jadwal: sarapan 6–9, makan siang 12–3, makan malam 7–10, dengan alternatif sehat atas permintaan.',
      'ن-03': 'Bus antar-jemput ber-AC ke Masjidil Haram setiap 30 menit dari pukul 4 pagi hingga tengah malam.',
      'ن-04': 'Perjalanan antara Makkah dan Madinah dengan bus ber-AC sesuai jadwal, dengan bantuan untuk lansia.',
    },
    gotResolved: 'Apakah masalah sudah teratasi?',
    yesLabel: 'Ya, konfirmasi',
    noLabel: 'Tidak, eskalasi',
  },
  ur: {
    code: 'ur',
    nativeLabel: 'اردو',
    dir: 'rtl',
    speechLocale: 'ur-PK',
    hi: 'خوش آمدید، اللہ کے مہمان',
    reportTitle: 'مسئلہ رپورٹ کریں',
    reportSub: 'آواز یا تحریر کے ذریعے مسئلہ بیان کریں۔ آپ تصویر بھی منسلک کر سکتے ہیں۔',
    pkgTitle: 'آپ کے پیکج کی شرائط (نمونہ — 7 راتیں)',
    examples: [
      'بس دو گھنٹے سے نہیں آئی',
      'رات کا کھانا ابھی تک نہیں آیا، گیارہ بج گئے',
      'کمرے میں 7 لوگ ہیں اور اے سی خراب ہے',
    ],
    clauses: {
      'س-01': 'زیادہ سے زیادہ 4 افراد کے لیے کمرہ، ایئر کنڈیشنڈ، نجی باتھ روم کے ساتھ۔',
      'ع-02': 'منظور شدہ شیڈول کے مطابق روزانہ تین کھانے: ناشتہ 6–9، دوپہر کا کھانا 12–3، رات کا کھانا 7–10۔',
      'ن-03': 'صبح 4 بجے سے آدھی رات تک ہر 30 منٹ بعد حرم کے لیے ایئر کنڈیشنڈ شٹل بس۔',
      'ن-04': 'مکہ اور مدینہ کے درمیان مقررہ وقت پر ایئر کنڈیشنڈ بس سے سفر، بزرگوں کی مدد کے ساتھ۔',
    },
    gotResolved: 'کیا مسئلہ حل ہو گیا؟',
    yesLabel: 'ہاں، تصدیق کریں',
    noLabel: 'نہیں، آگے بھیجیں',
  },
  tr: {
    code: 'tr',
    nativeLabel: 'Türkçe',
    dir: 'ltr',
    speechLocale: 'tr-TR',
    hi: "Hoş geldiniz, Allah'ın misafiri",
    reportTitle: 'Sorun bildirin',
    reportSub: 'Sorunu sesli veya yazılı anlatın. Fotoğraf ekleyebilirsiniz.',
    pkgTitle: 'Paket koşullarınız (Örnek — 7 gece Umre)',
    examples: [
      'Servis otobüsü 2 saattir gelmedi',
      'Akşam yemeği gelmedi, saat 11 oldu',
      'Odamızda 7 kişi var ve klima bozuk',
    ],
    clauses: {
      'س-01': 'En fazla 4 kişilik, klimalı, özel banyolu oda.',
      'ع-02': 'Onaylı programa göre günde üç öğün: kahvaltı 6–9, öğle yemeği 12–3, akşam yemeği 7–10.',
      'ن-03': 'Sabah 4’ten gece yarısına kadar her 30 dakikada bir Harem’e klimalı servis otobüsü.',
      'ن-04': 'Mekke ile Medine arasında, zamanında, klimalı otobüsle ulaşım ve yaşlılara yardım.',
    },
    gotResolved: 'Sorun çözüldü mü?',
    yesLabel: 'Evet, onaylıyorum',
    noLabel: 'Hayır, yükselt',
  },
  fr: {
    code: 'fr',
    nativeLabel: 'Français',
    dir: 'ltr',
    speechLocale: 'fr-FR',
    hi: 'Bienvenue, Invité d’Allah',
    reportTitle: 'Signaler un problème',
    reportSub: 'Décrivez le problème par voix ou par texte. Vous pouvez joindre une photo.',
    pkgTitle: 'Conditions de votre forfait (Exemple — Omra 7 nuits)',
    examples: [
      'La navette n’est pas venue depuis 2 heures',
      'Le dîner n’est pas arrivé et il est déjà 23h',
      'Il y a 7 personnes dans notre chambre et la clim est en panne',
    ],
    clauses: {
      'س-01': 'Chambre quadruple pour 4 personnes maximum, climatisée, avec salle de bain privée.',
      'ع-02': 'Trois repas par jour selon le calendrier approuvé : petit-déjeuner 6–9, déjeuner 12–15, dîner 19–22.',
      'ن-03': 'Navette climatisée vers le Haram toutes les 30 minutes de 4h à minuit.',
      'ن-04': 'Transfert entre La Mecque et Médine en bus climatisé à l’heure, avec assistance aux personnes âgées.',
    },
    gotResolved: 'Le problème a-t-il été résolu ?',
    yesLabel: 'Oui, confirmer',
    noLabel: 'Non, escalader',
  },
};

export const PACKAGE_CLAUSES_META = [
  {
    id: 'س-01' as const,
    category: 'accommodation' as const,
    providerAr: 'فندق نُزل المروة (عينة)',
    providerEn: 'Nuzul Al-Marwah Hotel (Sample)',
    area: 'Al-Aziziyah, Makkah',
  },
  {
    id: 'ع-02' as const,
    category: 'catering' as const,
    providerAr: 'مطابخ الضيافة (عينة)',
    providerEn: 'Al-Diyafah Kitchens (Sample)',
    area: 'Al-Aziziyah, Makkah',
  },
  {
    id: 'ن-03' as const,
    category: 'transport' as const,
    providerAr: 'شركة ركب للنقل (عينة)',
    providerEn: 'Rakb Transport Co. (Sample)',
    area: 'Al-Aziziyah → Al-Haram',
  },
  {
    id: 'ن-04' as const,
    category: 'transport' as const,
    providerAr: 'شركة ركب للنقل (عينة)',
    providerEn: 'Rakb Transport Co. (Sample)',
    area: 'Makkah – Madinah',
  },
];
