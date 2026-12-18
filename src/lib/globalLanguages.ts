export type AppLanguage = 'ar' | 'en' | 'ur' | 'id' | 'tr' | 'fr';

export interface GlobalLangMeta {
  code: AppLanguage;
  nativeLabel: string;
  shortLabel: string;
  dir: 'rtl' | 'ltr';
  coreLang: 'ar' | 'en';
}

export const GLOBAL_LANGUAGES: GlobalLangMeta[] = [
  { code: 'ar', nativeLabel: 'العربية', shortLabel: 'AR', dir: 'rtl', coreLang: 'ar' },
  { code: 'en', nativeLabel: 'English', shortLabel: 'EN', dir: 'ltr', coreLang: 'en' },
  { code: 'ur', nativeLabel: 'اردو', shortLabel: 'UR', dir: 'rtl', coreLang: 'ar' },
  { code: 'id', nativeLabel: 'Bahasa Indonesia', shortLabel: 'ID', dir: 'ltr', coreLang: 'en' },
  { code: 'tr', nativeLabel: 'Türkçe', shortLabel: 'TR', dir: 'ltr', coreLang: 'en' },
  { code: 'fr', nativeLabel: 'Français', shortLabel: 'FR', dir: 'ltr', coreLang: 'en' },
];

export function getLangMeta(code: AppLanguage): GlobalLangMeta {
  return GLOBAL_LANGUAGES.find((l) => l.code === code) || GLOBAL_LANGUAGES[0];
}

export interface GlobalCopy {
  navHome: string;
  navCore: string;
  navModel1: string;
  navModel2: string;
  navComparison: string;
  fontSizeLabel: string;
  languageLabel: string;
  heroEyebrow: string;
  heroBismillah: string;
  heroTitle: string;
  heroSubtitle: string;
  ctaReport: string;
  ctaOps: string;
  ctaProvider: string;
  ctaEcosystem: string;
  statsTitle: string;
  statTotal: string;
  statActive: string;
  statResolved: string;
  statSla: string;
  pillarsTitle: string;
  pillar1Title: string;
  pillar1Desc: string;
  pillar2Title: string;
  pillar2Desc: string;
  pillar3Title: string;
  pillar3Desc: string;
  pillar4Title: string;
  pillar4Desc: string;
  languagesTitle: string;
  languagesSubtitle: string;
  footerNotice: string;
}

export const GLOBAL_COPY: Record<AppLanguage, GlobalCopy> = {
  ar: {
    navHome: 'الرئيسية',
    navCore: 'المنصة الأساسية',
    navModel1: 'مدمجة بالتطبيقات',
    navModel2: 'التفعيل بالهوية',
    navComparison: 'المقارنة',
    fontSizeLabel: 'حجم الخط',
    languageLabel: 'اللغة',
    heroEyebrow: 'سُرى · في خدمة ضيوف الرحمن',
    heroBismillah: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    heroTitle: 'منصة سُرى الذكية لرعاية ضيوف الرحمن وجودة خدمات الحج والعمرة',
    heroSubtitle:
      'نحو رحلة إيمانية مطمئنة تحفظ كرامة الضيف وجودة الخدمة. نحوّل كل بلاغ بلغة الضيف إلى حالة تشغيلية واضحة وموثّقة حتى تمام المعالجة.',
    ctaReport: 'تقديم بلاغ خدمة',
    ctaOps: 'مركز العمليات',
    ctaProvider: 'بوابة مقدم الخدمة',
    ctaEcosystem: 'نماذج التكامل',
    statsTitle: 'نبض العمليات الحالية (بيانات تجريبية)',
    statTotal: 'إجمالي البلاغات',
    statActive: 'قيد المتابعة',
    statResolved: 'تم الإغلاق',
    statSla: 'الالتزام بالمهلة',
    pillarsTitle: 'بوابات منظومة سُرى',
    pillar1Title: 'بوابة ضيف الرحمن',
    pillar1Desc: 'أبلغ عن أي ملاحظة كتابةً أو صوتاً بـ 6 لغات مع تتبع مباشر وتأكيد وصول الحل.',
    pillar2Title: 'مركز قيادة العمليات',
    pillar2Desc: 'فرز ذكي استرشادي، مراقبة مهل SLA، مؤشر مخاطر المزودين، وتحليل الأنماط المتكررة.',
    pillar3Title: 'بوابة مزودي الخدمة',
    pillar3Desc: 'استعراض البلاغات المسندة، توثيق المعالجة التصحيحية، ورفع أدلة الإنجاز.',
    pillar4Title: 'نماذج التكامل المقترحة',
    pillar4Desc: 'عرض مرئي لنموذجي دمج سُرى داخل نسك وتوكلنا أو التفعيل التلقائي حسب الهوية.',
    languagesTitle: 'تجربة متعددة اللغات لضيوف الرحمن',
    languagesSubtitle: 'اختر لغتك لتتحول الواجهة واتجاه القراءة وتقديم البلاغ فوراً.',
    footerNotice: 'بيئة عرض تجريبية محاكاة — جميع بيانات المزودين والبنود والربط مع نسك وتوكلنا و1966 لأغراض العرض فقط.',
  },
  en: {
    navHome: 'Home',
    navCore: 'Core Platform',
    navModel1: 'Embedded Service',
    navModel2: 'Identity-Auto',
    navComparison: 'Comparison',
    fontSizeLabel: 'Font size',
    languageLabel: 'Language',
    heroEyebrow: 'SURA · In Service of the Guests of Allah',
    heroBismillah: 'In the Name of Allah, the Most Gracious, the Most Merciful',
    heroTitle: 'SURA — Intelligent Care & Accountability for Hajj & Umrah Services',
    heroSubtitle:
      'Supporting a serene, dignified pilgrimage experience. Every service report in the pilgrim’s own language becomes a structured, traceable operational case through verified resolution.',
    ctaReport: 'Report an Issue',
    ctaOps: 'Operations Center',
    ctaProvider: 'Provider Portal',
    ctaEcosystem: 'Integration Models',
    statsTitle: 'Live Operations Snapshot (Simulated)',
    statTotal: 'Total Reports',
    statActive: 'Active Cases',
    statResolved: 'Resolved',
    statSla: 'SLA Compliance',
    pillarsTitle: 'Explore SURA Workspaces',
    pillar1Title: 'Pilgrim Portal',
    pillar1Desc: 'Submit text or voice reports in 6 languages with live tracking and resolution confirmation.',
    pillar2Title: 'Operations Command',
    pillar2Desc: 'Advisory AI triage, SLA monitoring, weighted Provider Risk Index, and recurring patterns.',
    pillar3Title: 'Provider Portal',
    pillar3Desc: 'Manage assigned cases, submit corrective responses, and attach completion evidence.',
    pillar4Title: 'Integration Models',
    pillar4Desc: 'Explore embedded Nusuk & Tawakkalna shells alongside automatic role-based activation.',
    languagesTitle: 'Multilingual Care for Pilgrims Worldwide',
    languagesSubtitle: 'Switch language to immediately adapt interface copy, reading direction, and reporting.',
    footerNotice: 'Simulated demonstration environment — sample providers, clauses, and proposed integrations only.',
  },
  ur: {
    navHome: 'ہوم',
    navCore: 'مرکزی پلیٹ فارم',
    navModel1: 'منسلک سروس',
    navModel2: 'شناخت پر مبنی',
    navComparison: 'موازنہ',
    fontSizeLabel: 'فونٹ سائز',
    languageLabel: 'زبان',
    heroEyebrow: 'سُریٰ · اللہ کے مہمانوں کی خدمت میں',
    heroBismillah: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    heroTitle: 'سُریٰ — حج و عمرہ خدمات کے لیے ذہین نگہداشت اور جوابدہی پلیٹ فارم',
    heroSubtitle:
      'ایک پرامن اور باوقار حج و عمرہ سفر کے لیے۔ مہمان کی اپنی زبان میں ہر شکایت کو حل کی تصدیق تک مکمل ٹریس ایبل کیس میں بدلا جاتا ہے۔',
    ctaReport: 'شکایت درج کریں',
    ctaOps: 'آپریشنز سینٹر',
    ctaProvider: 'سروس فراہم کنندہ',
    ctaEcosystem: 'انضمام کے ماڈلز',
    statsTitle: 'آپریشنز کی موجودہ صورتحال (نمونہ)',
    statTotal: 'کل رپورٹس',
    statActive: 'زیرِ کارروائی',
    statResolved: 'حل شدہ',
    statSla: 'SLA پابندی',
    pillarsTitle: 'سُریٰ پورٹلز',
    pillar1Title: 'زائرین پورٹل',
    pillar1Desc: '6 زبانوں میں تحریری یا صوتی شکایت درج کریں اور حل کی لائیو تصدیق کریں۔',
    pillar2Title: 'آپریشنز کمانڈ',
    pillar2Desc: 'ذہین درجہ بندی، SLA مانیٹرنگ، اور فراہم کنندگان کے رسک انڈیکس کا جائزہ۔',
    pillar3Title: 'فراہم کنندہ پورٹل',
    pillar3Desc: 'تفویض کردہ کیسز دیکھیں، اصلاحی جواب اور ثبوت اپ لوڈ کریں۔',
    pillar4Title: 'مجوزہ انضمام ماڈلز',
    pillar4Desc: 'نسک اور توکلنا میں منسلک ماڈل اور شناخت کی بنیاد پر خودکار ایکٹیویشن دیکھیں۔',
    languagesTitle: 'دنیا بھر کے مہمانوں کے لیے کثیر لسانی سہولت',
    languagesSubtitle: 'زبان تبدیل کریں تاکہ پورا پلیٹ فارم اور رپورٹنگ فوراً مطابقت اختیار کرے۔',
    footerNotice: 'یہ نمائشی ماحول ہے — تمام فراہم کنندگان، شرائط اور مجوزہ رابطے صرف نمونے کے لیے ہیں۔',
  },
  id: {
    navHome: 'Beranda',
    navCore: 'Platform Inti',
    navModel1: 'Layanan Terpadu',
    navModel2: 'Aktivasi Identitas',
    navComparison: 'Perbandingan',
    fontSizeLabel: 'Ukuran huruf',
    languageLabel: 'Bahasa',
    heroEyebrow: 'SURA · Melayani Tamu Allah',
    heroBismillah: 'Dengan Menyebut Nama Allah Yang Maha Pengasih lagi Maha Penyayang',
    heroTitle: 'SURA — Layanan Cerdas & Akuntabilitas untuk Haji dan Umrah',
    heroSubtitle:
      'Mendukung perjalanan ibadah yang tenang dan bermartabat. Setiap laporan dalam bahasa jemaah diubah menjadi kasus operasional yang terlacak hingga selesai dan terverifikasi.',
    ctaReport: 'Laporkan Masalah',
    ctaOps: 'Pusat Operasi',
    ctaProvider: 'Portal Penyedia',
    ctaEcosystem: 'Model Integrasi',
    statsTitle: 'Ringkasan Operasi Langsung (Simulasi)',
    statTotal: 'Total Laporan',
    statActive: 'Aktif',
    statResolved: 'Selesai',
    statSla: 'Kepatuhan SLA',
    pillarsTitle: 'Ruang Kerja SURA',
    pillar1Title: 'Portal Jemaah',
    pillar1Desc: 'Kirim laporan teks atau suara dalam 6 bahasa dengan pelacakan & konfirmasi langsung.',
    pillar2Title: 'Komando Operasi',
    pillar2Desc: 'Triase AI penasihat, pantauan SLA, indeks risiko penyedia, dan deteksi pola berulang.',
    pillar3Title: 'Portal Penyedia',
    pillar3Desc: 'Kelola laporan yang ditugaskan, kirim tanggapan korektif, dan lampirkan bukti.',
    pillar4Title: 'Model Integrasi',
    pillar4Desc: 'Lihat prototipe terpadu Nusuk & Tawakkalna serta aktivasi otomatis berbasis identitas.',
    languagesTitle: 'Layanan Multibahasa untuk Tamu Allah',
    languagesSubtitle: 'Pilih bahasa Anda untuk langsung menyesuaikan antarmuka dan pelaporan.',
    footerNotice: 'Lingkungan simulasi demonstrasi — data penyedia, klausul, dan integrasi hanya contoh.',
  },
  tr: {
    navHome: 'Ana Sayfa',
    navCore: 'Ana Platform',
    navModel1: 'Gömülü Hizmet',
    navModel2: 'Kimlik Odaklı',
    navComparison: 'Karşılaştırma',
    fontSizeLabel: 'Yazı boyutu',
    languageLabel: 'Dil',
    heroEyebrow: "SURA · Allah'ın Misafirlerinin Hizmetinde",
    heroBismillah: 'Rahmân ve Rahîm olan Allah’ın adıyla',
    heroTitle: 'SURA — Hac ve Umre Hizmetlerinde Akıllı Bakım ve Hesap Verebilirlik',
    heroSubtitle:
      'Huzurlu ve saygın bir ibadet yolculuğu için. Misafirin kendi dilinde ilettiği her bildirim, çözüm doğrulanana kadar izlenebilir bir operasyonel vakaya dönüştürülür.',
    ctaReport: 'Sorun Bildir',
    ctaOps: 'Operasyon Merkezi',
    ctaProvider: 'Hizmet Sağlayıcı',
    ctaEcosystem: 'Entegrasyon Modelleri',
    statsTitle: 'Canlı Operasyon Özeti (Simülasyon)',
    statTotal: 'Toplam Bildirim',
    statActive: 'Aktif Vakalar',
    statResolved: 'Çözüldü',
    statSla: 'SLA Uyumu',
    pillarsTitle: 'SURA Çalışma Alanları',
    pillar1Title: 'Misafir Portalı',
    pillar1Desc: '6 dilde yazılı veya sesli bildirim oluşturun, canlı takip edin ve çözümü onaylayın.',
    pillar2Title: 'Operasyon Komuta',
    pillar2Desc: 'Danışman yapay zekâ sınıflandırması, SLA takibi, risk endeksi ve örüntü analizi.',
    pillar3Title: 'Sağlayıcı Portalı',
    pillar3Desc: 'Atanan vakaları inceleyin, düzeltici yanıt gönderin ve kanıt yükleyin.',
    pillar4Title: 'Entegrasyon Modelleri',
    pillar4Desc: 'Nusuk ve Tawakkalna gömülü arayüzleri ile otomatik kimlik aktivasyonunu inceleyin.',
    languagesTitle: 'Dünya Genelinde Çok Dilli Hizmet',
    languagesSubtitle: 'Arayüzü ve bildirim dilini anında değiştirmek için dilinizi seçin.',
    footerNotice: 'Simülasyon gösterim ortamı — sağlayıcılar, koşullar ve önerilen bağlantılar örnektir.',
  },
  fr: {
    navHome: 'Accueil',
    navCore: 'Plateforme',
    navModel1: 'Service Intégré',
    navModel2: 'Par Identité',
    navComparison: 'Comparaison',
    fontSizeLabel: 'Taille du texte',
    languageLabel: 'Langue',
    heroEyebrow: 'SURA · Au service des invités d’Allah',
    heroBismillah: 'Au nom d’Allah, le Tout Miséricordieux, le Très Miséricordieux',
    heroTitle: 'SURA — Suivi intelligent et responsabilité pour les services du Hajj et de la Omra',
    heroSubtitle:
      'Pour un pèlerinage serein et digne. Chaque signalement dans la langue du pèlerin devient un dossier opérationnel traçable jusqu’à la confirmation de résolution.',
    ctaReport: 'Signaler un problème',
    ctaOps: 'Centre d’opérations',
    ctaProvider: 'Portail prestataire',
    ctaEcosystem: 'Modèles d’intégration',
    statsTitle: 'Aperçu des opérations (Simulation)',
    statTotal: 'Total',
    statActive: 'En cours',
    statResolved: 'Résolus',
    statSla: 'Conformité SLA',
    pillarsTitle: 'Espaces de travail SURA',
    pillar1Title: 'Portail Pèlerin',
    pillar1Desc: 'Envoyez un signalement écrit ou vocal en 6 langues avec suivi et confirmation.',
    pillar2Title: 'Centre de contrôle',
    pillar2Desc: 'Tri assisté par IA, suivi SLA, indice de risque prestataire et analyse des motifs.',
    pillar3Title: 'Portail Prestataire',
    pillar3Desc: 'Consultez vos dossiers assignés, répondez et joignez les preuves de résolution.',
    pillar4Title: 'Modèles d’intégration',
    pillar4Desc: 'Explorez les prototypes intégrés Nusuk/Tawakkalna et l’activation automatique.',
    languagesTitle: 'Accueil multilingue pour tous les pèlerins',
    languagesSubtitle: 'Changez de langue pour adapter immédiatement l’interface et le signalement.',
    footerNotice: 'Environnement de démonstration simulé — prestataires, clauses et connexions fictifs.',
  },
};
