export interface SurahMeta {
  number: number;
  nameArabic: string;
  nameTransliteration: string;
  nameTranslationEn: string;
  nameTranslationId: string;
  revelationPlace: 'makkah' | 'madinah';
  ayahCount: number;
  bismillahPre: boolean;
  startJuz: number;
  endJuz: number;
}

export interface JuzIndexEntry {
  juz: number;
  startSurah: number;
  startAyah: number;
  endSurah: number;
  endAyah: number;
}

export interface AyahSeed {
  surahNumber: number;
  ayahNumber: number;
  textUthmani: string;
  textSimple: string;
  transliteration: string;
  translationId: string;
  translationEn: string;
}

export interface ReciterSeed {
  id: string;
  slug: string;
  displayName: string;
  style: 'murattal' | 'mujawwad' | 'warsh';
  bitrateKbps: number;
  sourceProvider: 'alquran_cloud' | 'everyayah';
  /** Template supporting `{surahPad3}`, `{ayahPad3}`, `{surah}` */
  baseUrlTemplate: string;
  licenseAttribution: string;
  isBundled: boolean;
}

export const FULL_SEEDED_SURAH_NUMBERS = [1, 112, 113, 114] as const;
export const PARTIAL_SEEDED_SURAH_NUMBERS = [2, 18, 36, 67] as const;

export const SURAHS_SEED: readonly SurahMeta[] = [
  { number: 1, nameArabic: 'الفاتحة', nameTransliteration: 'Al-Fatihah', nameTranslationEn: 'The Opening', nameTranslationId: 'Pembukaan', revelationPlace: 'makkah', ayahCount: 7, bismillahPre: false, startJuz: 1, endJuz: 1 },
  { number: 2, nameArabic: 'البقرة', nameTransliteration: 'Al-Baqarah', nameTranslationEn: 'The Cow', nameTranslationId: 'Sapi Betina', revelationPlace: 'madinah', ayahCount: 286, bismillahPre: true, startJuz: 1, endJuz: 3 },
  { number: 3, nameArabic: 'آل عمران', nameTransliteration: "Ali 'Imran", nameTranslationEn: 'Family of Imran', nameTranslationId: 'Keluarga Imran', revelationPlace: 'madinah', ayahCount: 200, bismillahPre: true, startJuz: 3, endJuz: 4 },
  { number: 4, nameArabic: 'النساء', nameTransliteration: 'An-Nisa', nameTranslationEn: 'The Women', nameTranslationId: 'Wanita', revelationPlace: 'madinah', ayahCount: 176, bismillahPre: true, startJuz: 4, endJuz: 6 },
  { number: 5, nameArabic: 'المائدة', nameTransliteration: "Al-Ma'idah", nameTranslationEn: 'The Table Spread', nameTranslationId: 'Hidangan', revelationPlace: 'madinah', ayahCount: 120, bismillahPre: true, startJuz: 6, endJuz: 7 },
  { number: 6, nameArabic: 'الأنعام', nameTransliteration: "Al-An'am", nameTranslationEn: 'The Cattle', nameTranslationId: 'Binatang Ternak', revelationPlace: 'makkah', ayahCount: 165, bismillahPre: true, startJuz: 7, endJuz: 8 },
  { number: 7, nameArabic: 'الأعراف', nameTransliteration: "Al-A'raf", nameTranslationEn: 'The Heights', nameTranslationId: 'Tempat Tertinggi', revelationPlace: 'makkah', ayahCount: 206, bismillahPre: true, startJuz: 8, endJuz: 9 },
  { number: 8, nameArabic: 'الأنفال', nameTransliteration: 'Al-Anfal', nameTranslationEn: 'The Spoils of War', nameTranslationId: 'Harta Rampasan Perang', revelationPlace: 'madinah', ayahCount: 75, bismillahPre: true, startJuz: 9, endJuz: 10 },
  { number: 9, nameArabic: 'التوبة', nameTransliteration: 'At-Tawbah', nameTranslationEn: 'The Repentance', nameTranslationId: 'Pengampunan', revelationPlace: 'madinah', ayahCount: 129, bismillahPre: false, startJuz: 10, endJuz: 11 },
  { number: 10, nameArabic: 'يونس', nameTransliteration: 'Yunus', nameTranslationEn: 'Jonah', nameTranslationId: 'Yunus', revelationPlace: 'makkah', ayahCount: 109, bismillahPre: true, startJuz: 11, endJuz: 11 },
  { number: 11, nameArabic: 'هود', nameTransliteration: 'Hud', nameTranslationEn: 'Hud', nameTranslationId: 'Hud', revelationPlace: 'makkah', ayahCount: 123, bismillahPre: true, startJuz: 11, endJuz: 12 },
  { number: 12, nameArabic: 'يوسف', nameTransliteration: 'Yusuf', nameTranslationEn: 'Joseph', nameTranslationId: 'Yusuf', revelationPlace: 'makkah', ayahCount: 111, bismillahPre: true, startJuz: 12, endJuz: 13 },
  { number: 13, nameArabic: 'الرعد', nameTransliteration: "Ar-Ra'd", nameTranslationEn: 'The Thunder', nameTranslationId: 'Guruh', revelationPlace: 'madinah', ayahCount: 43, bismillahPre: true, startJuz: 13, endJuz: 13 },
  { number: 14, nameArabic: 'إبراهيم', nameTransliteration: 'Ibrahim', nameTranslationEn: 'Abraham', nameTranslationId: 'Ibrahim', revelationPlace: 'makkah', ayahCount: 52, bismillahPre: true, startJuz: 13, endJuz: 13 },
  { number: 15, nameArabic: 'الحجر', nameTransliteration: 'Al-Hijr', nameTranslationEn: 'The Rocky Tract', nameTranslationId: 'Bukit Al-Hijr', revelationPlace: 'makkah', ayahCount: 99, bismillahPre: true, startJuz: 14, endJuz: 14 },
  { number: 16, nameArabic: 'النحل', nameTransliteration: 'An-Nahl', nameTranslationEn: 'The Bee', nameTranslationId: 'Lebah', revelationPlace: 'makkah', ayahCount: 128, bismillahPre: true, startJuz: 14, endJuz: 14 },
  { number: 17, nameArabic: 'الإسراء', nameTransliteration: "Al-Isra'", nameTranslationEn: 'The Night Journey', nameTranslationId: 'Perjalanan Malam', revelationPlace: 'makkah', ayahCount: 111, bismillahPre: true, startJuz: 15, endJuz: 15 },
  { number: 18, nameArabic: 'الكهف', nameTransliteration: 'Al-Kahf', nameTranslationEn: 'The Cave', nameTranslationId: 'Penghuni Gua', revelationPlace: 'makkah', ayahCount: 110, bismillahPre: true, startJuz: 15, endJuz: 16 },
  { number: 19, nameArabic: 'مريم', nameTransliteration: 'Maryam', nameTranslationEn: 'Mary', nameTranslationId: 'Maryam', revelationPlace: 'makkah', ayahCount: 98, bismillahPre: true, startJuz: 16, endJuz: 16 },
  { number: 20, nameArabic: 'طه', nameTransliteration: 'Taha', nameTranslationEn: 'Ta-Ha', nameTranslationId: 'Taha', revelationPlace: 'makkah', ayahCount: 135, bismillahPre: true, startJuz: 16, endJuz: 16 },
  { number: 21, nameArabic: 'الأنبياء', nameTransliteration: "Al-Anbiya'", nameTranslationEn: 'The Prophets', nameTranslationId: 'Para Nabi', revelationPlace: 'makkah', ayahCount: 112, bismillahPre: true, startJuz: 17, endJuz: 17 },
  { number: 22, nameArabic: 'الحج', nameTransliteration: 'Al-Hajj', nameTranslationEn: 'The Pilgrimage', nameTranslationId: 'Haji', revelationPlace: 'madinah', ayahCount: 78, bismillahPre: true, startJuz: 17, endJuz: 17 },
  { number: 23, nameArabic: 'المؤمنون', nameTransliteration: "Al-Mu'minun", nameTranslationEn: 'The Believers', nameTranslationId: 'Orang-Orang Mukmin', revelationPlace: 'makkah', ayahCount: 118, bismillahPre: true, startJuz: 18, endJuz: 18 },
  { number: 24, nameArabic: 'النور', nameTransliteration: 'An-Nur', nameTranslationEn: 'The Light', nameTranslationId: 'Cahaya', revelationPlace: 'madinah', ayahCount: 64, bismillahPre: true, startJuz: 18, endJuz: 18 },
  { number: 25, nameArabic: 'الفرقان', nameTransliteration: 'Al-Furqan', nameTranslationEn: 'The Criterion', nameTranslationId: 'Pembeda', revelationPlace: 'makkah', ayahCount: 77, bismillahPre: true, startJuz: 18, endJuz: 19 },
  { number: 26, nameArabic: 'الشعراء', nameTransliteration: "Ash-Shu'ara'", nameTranslationEn: 'The Poets', nameTranslationId: 'Penyair', revelationPlace: 'makkah', ayahCount: 227, bismillahPre: true, startJuz: 19, endJuz: 19 },
  { number: 27, nameArabic: 'النمل', nameTransliteration: 'An-Naml', nameTranslationEn: 'The Ant', nameTranslationId: 'Semut', revelationPlace: 'makkah', ayahCount: 93, bismillahPre: true, startJuz: 19, endJuz: 20 },
  { number: 28, nameArabic: 'القصص', nameTransliteration: 'Al-Qasas', nameTranslationEn: 'The Stories', nameTranslationId: 'Kisah-Kisah', revelationPlace: 'makkah', ayahCount: 88, bismillahPre: true, startJuz: 20, endJuz: 20 },
  { number: 29, nameArabic: 'العنكبوت', nameTransliteration: "Al-'Ankabut", nameTranslationEn: 'The Spider', nameTranslationId: 'Laba-Laba', revelationPlace: 'makkah', ayahCount: 69, bismillahPre: true, startJuz: 20, endJuz: 21 },
  { number: 30, nameArabic: 'الروم', nameTransliteration: 'Ar-Rum', nameTranslationEn: 'The Romans', nameTranslationId: 'Bangsa Romawi', revelationPlace: 'makkah', ayahCount: 60, bismillahPre: true, startJuz: 21, endJuz: 21 },
  { number: 31, nameArabic: 'لقمان', nameTransliteration: 'Luqman', nameTranslationEn: 'Luqman', nameTranslationId: 'Luqman', revelationPlace: 'makkah', ayahCount: 34, bismillahPre: true, startJuz: 21, endJuz: 21 },
  { number: 32, nameArabic: 'السجدة', nameTransliteration: 'As-Sajdah', nameTranslationEn: 'The Prostration', nameTranslationId: 'Sujud', revelationPlace: 'makkah', ayahCount: 30, bismillahPre: true, startJuz: 21, endJuz: 21 },
  { number: 33, nameArabic: 'الأحزاب', nameTransliteration: 'Al-Ahzab', nameTranslationEn: 'The Combined Forces', nameTranslationId: 'Golongan yang Bersekutu', revelationPlace: 'madinah', ayahCount: 73, bismillahPre: true, startJuz: 21, endJuz: 22 },
  { number: 34, nameArabic: 'سبإ', nameTransliteration: 'Saba', nameTranslationEn: 'Sheba', nameTranslationId: "Saba'", revelationPlace: 'makkah', ayahCount: 54, bismillahPre: true, startJuz: 22, endJuz: 22 },
  { number: 35, nameArabic: 'فاطر', nameTransliteration: 'Fatir', nameTranslationEn: 'Originator', nameTranslationId: 'Pencipta', revelationPlace: 'makkah', ayahCount: 45, bismillahPre: true, startJuz: 22, endJuz: 22 },
  { number: 36, nameArabic: 'يس', nameTransliteration: 'Ya-Sin', nameTranslationEn: 'Ya-Sin', nameTranslationId: 'Yasin', revelationPlace: 'makkah', ayahCount: 83, bismillahPre: true, startJuz: 22, endJuz: 23 },
  { number: 37, nameArabic: 'الصافات', nameTransliteration: 'As-Saffat', nameTranslationEn: 'Those Ranged in Ranks', nameTranslationId: 'Barisan-Barisan', revelationPlace: 'makkah', ayahCount: 182, bismillahPre: true, startJuz: 23, endJuz: 23 },
  { number: 38, nameArabic: 'ص', nameTransliteration: 'Sad', nameTranslationEn: 'The Letter Sad', nameTranslationId: 'Shad', revelationPlace: 'makkah', ayahCount: 88, bismillahPre: true, startJuz: 23, endJuz: 23 },
  { number: 39, nameArabic: 'الزمر', nameTransliteration: 'Az-Zumar', nameTranslationEn: 'The Troops', nameTranslationId: 'Rombongan-Rombongan', revelationPlace: 'makkah', ayahCount: 75, bismillahPre: true, startJuz: 23, endJuz: 24 },
  { number: 40, nameArabic: 'غافر', nameTransliteration: 'Ghafir', nameTranslationEn: 'The Forgiver', nameTranslationId: 'Yang Mengampuni', revelationPlace: 'makkah', ayahCount: 85, bismillahPre: true, startJuz: 24, endJuz: 24 },
  { number: 41, nameArabic: 'فصلت', nameTransliteration: 'Fussilat', nameTranslationEn: 'Explained in Detail', nameTranslationId: 'Yang Dijelaskan', revelationPlace: 'makkah', ayahCount: 54, bismillahPre: true, startJuz: 24, endJuz: 25 },
  { number: 42, nameArabic: 'الشورى', nameTransliteration: 'Ash-Shura', nameTranslationEn: 'The Consultation', nameTranslationId: 'Musyawarah', revelationPlace: 'makkah', ayahCount: 53, bismillahPre: true, startJuz: 25, endJuz: 25 },
  { number: 43, nameArabic: 'الزخرف', nameTransliteration: 'Az-Zukhruf', nameTranslationEn: 'Ornaments of Gold', nameTranslationId: 'Perhiasan', revelationPlace: 'makkah', ayahCount: 89, bismillahPre: true, startJuz: 25, endJuz: 25 },
  { number: 44, nameArabic: 'الدخان', nameTransliteration: 'Ad-Dukhan', nameTranslationEn: 'The Smoke', nameTranslationId: 'Kabut', revelationPlace: 'makkah', ayahCount: 59, bismillahPre: true, startJuz: 25, endJuz: 25 },
  { number: 45, nameArabic: 'الجاثية', nameTransliteration: 'Al-Jathiyah', nameTranslationEn: 'The Crouching', nameTranslationId: 'Yang Bertekuk Lutut', revelationPlace: 'makkah', ayahCount: 37, bismillahPre: true, startJuz: 25, endJuz: 25 },
  { number: 46, nameArabic: 'الأحقاف', nameTransliteration: 'Al-Ahqaf', nameTranslationEn: 'The Wind-Curved Sandhills', nameTranslationId: 'Bukit-Bukit Pasir', revelationPlace: 'makkah', ayahCount: 35, bismillahPre: true, startJuz: 26, endJuz: 26 },
  { number: 47, nameArabic: 'محمد', nameTransliteration: 'Muhammad', nameTranslationEn: 'Muhammad', nameTranslationId: 'Muhammad', revelationPlace: 'madinah', ayahCount: 38, bismillahPre: true, startJuz: 26, endJuz: 26 },
  { number: 48, nameArabic: 'الفتح', nameTransliteration: 'Al-Fath', nameTranslationEn: 'The Victory', nameTranslationId: 'Kemenangan', revelationPlace: 'madinah', ayahCount: 29, bismillahPre: true, startJuz: 26, endJuz: 26 },
  { number: 49, nameArabic: 'الحجرات', nameTransliteration: 'Al-Hujurat', nameTranslationEn: 'The Rooms', nameTranslationId: 'Kamar-Kamar', revelationPlace: 'madinah', ayahCount: 18, bismillahPre: true, startJuz: 26, endJuz: 26 },
  { number: 50, nameArabic: 'ق', nameTransliteration: 'Qaf', nameTranslationEn: 'The Letter Qaf', nameTranslationId: 'Qaf', revelationPlace: 'makkah', ayahCount: 45, bismillahPre: true, startJuz: 26, endJuz: 26 },
  { number: 51, nameArabic: 'الذاريات', nameTransliteration: 'Adh-Dhariyat', nameTranslationEn: 'The Winnowing Winds', nameTranslationId: 'Angin yang Menerbangkan', revelationPlace: 'makkah', ayahCount: 60, bismillahPre: true, startJuz: 26, endJuz: 27 },
  { number: 52, nameArabic: 'الطور', nameTransliteration: 'At-Tur', nameTranslationEn: 'The Mount', nameTranslationId: 'Bukit Tur', revelationPlace: 'makkah', ayahCount: 49, bismillahPre: true, startJuz: 27, endJuz: 27 },
  { number: 53, nameArabic: 'النجم', nameTransliteration: 'An-Najm', nameTranslationEn: 'The Star', nameTranslationId: 'Bintang', revelationPlace: 'makkah', ayahCount: 62, bismillahPre: true, startJuz: 27, endJuz: 27 },
  { number: 54, nameArabic: 'القمر', nameTransliteration: 'Al-Qamar', nameTranslationEn: 'The Moon', nameTranslationId: 'Bulan', revelationPlace: 'makkah', ayahCount: 55, bismillahPre: true, startJuz: 27, endJuz: 27 },
  { number: 55, nameArabic: 'الرحمن', nameTransliteration: 'Ar-Rahman', nameTranslationEn: 'The Beneficent', nameTranslationId: 'Yang Maha Pemurah', revelationPlace: 'madinah', ayahCount: 78, bismillahPre: true, startJuz: 27, endJuz: 27 },
  { number: 56, nameArabic: 'الواقعة', nameTransliteration: "Al-Waqi'ah", nameTranslationEn: 'The Inevitable', nameTranslationId: 'Hari Kiamat', revelationPlace: 'makkah', ayahCount: 96, bismillahPre: true, startJuz: 27, endJuz: 27 },
  { number: 57, nameArabic: 'الحديد', nameTransliteration: 'Al-Hadid', nameTranslationEn: 'The Iron', nameTranslationId: 'Besi', revelationPlace: 'madinah', ayahCount: 29, bismillahPre: true, startJuz: 27, endJuz: 27 },
  { number: 58, nameArabic: 'المجادلة', nameTransliteration: 'Al-Mujadila', nameTranslationEn: 'The Pleading Woman', nameTranslationId: 'Wanita yang Mengajukan Gugatan', revelationPlace: 'madinah', ayahCount: 22, bismillahPre: true, startJuz: 28, endJuz: 28 },
  { number: 59, nameArabic: 'الحشر', nameTransliteration: 'Al-Hashr', nameTranslationEn: 'The Exile', nameTranslationId: 'Pengusiran', revelationPlace: 'madinah', ayahCount: 24, bismillahPre: true, startJuz: 28, endJuz: 28 },
  { number: 60, nameArabic: 'الممتحنة', nameTransliteration: 'Al-Mumtahanah', nameTranslationEn: 'She That Is Examined', nameTranslationId: 'Wanita yang Diuji', revelationPlace: 'madinah', ayahCount: 13, bismillahPre: true, startJuz: 28, endJuz: 28 },
  { number: 61, nameArabic: 'الصف', nameTransliteration: 'As-Saf', nameTranslationEn: 'The Ranks', nameTranslationId: 'Barisan', revelationPlace: 'madinah', ayahCount: 14, bismillahPre: true, startJuz: 28, endJuz: 28 },
  { number: 62, nameArabic: 'الجمعة', nameTransliteration: "Al-Jumu'ah", nameTranslationEn: 'The Congregation', nameTranslationId: 'Hari Jumat', revelationPlace: 'madinah', ayahCount: 11, bismillahPre: true, startJuz: 28, endJuz: 28 },
  { number: 63, nameArabic: 'المنافقون', nameTransliteration: 'Al-Munafiqun', nameTranslationEn: 'The Hypocrites', nameTranslationId: 'Orang-Orang Munafik', revelationPlace: 'madinah', ayahCount: 11, bismillahPre: true, startJuz: 28, endJuz: 28 },
  { number: 64, nameArabic: 'التغابن', nameTransliteration: 'At-Taghabun', nameTranslationEn: 'Mutual Disillusion', nameTranslationId: 'Hari Ditampakkan Kesalahan', revelationPlace: 'madinah', ayahCount: 18, bismillahPre: true, startJuz: 28, endJuz: 28 },
  { number: 65, nameArabic: 'الطلاق', nameTransliteration: 'At-Talaq', nameTranslationEn: 'The Divorce', nameTranslationId: 'Talak', revelationPlace: 'madinah', ayahCount: 12, bismillahPre: true, startJuz: 28, endJuz: 28 },
  { number: 66, nameArabic: 'التحريم', nameTransliteration: 'At-Tahrim', nameTranslationEn: 'The Prohibition', nameTranslationId: 'Mengharamkan', revelationPlace: 'madinah', ayahCount: 12, bismillahPre: true, startJuz: 28, endJuz: 28 },
  { number: 67, nameArabic: 'الملك', nameTransliteration: 'Al-Mulk', nameTranslationEn: 'The Sovereignty', nameTranslationId: 'Kerajaan', revelationPlace: 'makkah', ayahCount: 30, bismillahPre: true, startJuz: 29, endJuz: 29 },
  { number: 68, nameArabic: 'القلم', nameTransliteration: 'Al-Qalam', nameTranslationEn: 'The Pen', nameTranslationId: 'Pena', revelationPlace: 'makkah', ayahCount: 52, bismillahPre: true, startJuz: 29, endJuz: 29 },
  { number: 69, nameArabic: 'الحاقة', nameTransliteration: 'Al-Haqqah', nameTranslationEn: 'The Reality', nameTranslationId: 'Hari Kiamat yang Pasti', revelationPlace: 'makkah', ayahCount: 52, bismillahPre: true, startJuz: 29, endJuz: 29 },
  { number: 70, nameArabic: 'المعارج', nameTransliteration: "Al-Ma'arij", nameTranslationEn: 'The Ascending Stairways', nameTranslationId: 'Tempat Naik', revelationPlace: 'makkah', ayahCount: 44, bismillahPre: true, startJuz: 29, endJuz: 29 },
  { number: 71, nameArabic: 'نوح', nameTransliteration: 'Nuh', nameTranslationEn: 'Noah', nameTranslationId: 'Nuh', revelationPlace: 'makkah', ayahCount: 28, bismillahPre: true, startJuz: 29, endJuz: 29 },
  { number: 72, nameArabic: 'الجن', nameTransliteration: 'Al-Jinn', nameTranslationEn: 'The Jinn', nameTranslationId: 'Jin', revelationPlace: 'makkah', ayahCount: 28, bismillahPre: true, startJuz: 29, endJuz: 29 },
  { number: 73, nameArabic: 'المزمل', nameTransliteration: 'Al-Muzzammil', nameTranslationEn: 'The Enshrouded One', nameTranslationId: 'Orang yang Berselimut', revelationPlace: 'makkah', ayahCount: 20, bismillahPre: true, startJuz: 29, endJuz: 29 },
  { number: 74, nameArabic: 'المدثر', nameTransliteration: 'Al-Muddaththir', nameTranslationEn: 'The Cloaked One', nameTranslationId: 'Orang yang Berkemul', revelationPlace: 'makkah', ayahCount: 56, bismillahPre: true, startJuz: 29, endJuz: 29 },
  { number: 75, nameArabic: 'القيامة', nameTransliteration: 'Al-Qiyamah', nameTranslationEn: 'The Resurrection', nameTranslationId: 'Hari Kiamat', revelationPlace: 'makkah', ayahCount: 40, bismillahPre: true, startJuz: 29, endJuz: 29 },
  { number: 76, nameArabic: 'الإنسان', nameTransliteration: 'Al-Insan', nameTranslationEn: 'The Human', nameTranslationId: 'Manusia', revelationPlace: 'madinah', ayahCount: 31, bismillahPre: true, startJuz: 29, endJuz: 29 },
  { number: 77, nameArabic: 'المرسلات', nameTransliteration: 'Al-Mursalat', nameTranslationEn: 'The Emissaries', nameTranslationId: 'Malaikat yang Diutus', revelationPlace: 'makkah', ayahCount: 50, bismillahPre: true, startJuz: 29, endJuz: 29 },
  { number: 78, nameArabic: 'النبإ', nameTransliteration: "An-Naba'", nameTranslationEn: 'The Tidings', nameTranslationId: 'Berita Besar', revelationPlace: 'makkah', ayahCount: 40, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 79, nameArabic: 'النازعات', nameTransliteration: "An-Nazi'at", nameTranslationEn: 'Those Who Drag Forth', nameTranslationId: 'Malaikat yang Mencabut', revelationPlace: 'makkah', ayahCount: 46, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 80, nameArabic: 'عبس', nameTransliteration: "'Abasa", nameTranslationEn: 'He Frowned', nameTranslationId: 'Ia Bermuka Masam', revelationPlace: 'makkah', ayahCount: 42, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 81, nameArabic: 'التكوير', nameTransliteration: 'At-Takwir', nameTranslationEn: 'The Overthrowing', nameTranslationId: 'Menggulung', revelationPlace: 'makkah', ayahCount: 29, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 82, nameArabic: 'الإنفطار', nameTransliteration: 'Al-Infitar', nameTranslationEn: 'The Cleaving', nameTranslationId: 'Terbelah', revelationPlace: 'makkah', ayahCount: 19, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 83, nameArabic: 'المطففين', nameTransliteration: 'Al-Mutaffifin', nameTranslationEn: 'The Defrauding', nameTranslationId: 'Orang-Orang yang Curang', revelationPlace: 'makkah', ayahCount: 36, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 84, nameArabic: 'الإنشقاق', nameTransliteration: 'Al-Inshiqaq', nameTranslationEn: 'The Sundering', nameTranslationId: 'Terbelah', revelationPlace: 'makkah', ayahCount: 25, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 85, nameArabic: 'البروج', nameTransliteration: 'Al-Buruj', nameTranslationEn: 'The Mansions of the Stars', nameTranslationId: 'Gugusan Bintang', revelationPlace: 'makkah', ayahCount: 22, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 86, nameArabic: 'الطارق', nameTransliteration: 'At-Tariq', nameTranslationEn: 'The Nightcommer', nameTranslationId: 'Yang Datang di Malam Hari', revelationPlace: 'makkah', ayahCount: 17, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 87, nameArabic: 'الأعلى', nameTransliteration: "Al-A'la", nameTranslationEn: 'The Most High', nameTranslationId: 'Yang Paling Tinggi', revelationPlace: 'makkah', ayahCount: 19, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 88, nameArabic: 'الغاشية', nameTransliteration: 'Al-Ghashiyah', nameTranslationEn: 'The Overwhelming', nameTranslationId: 'Hari Pembalasan', revelationPlace: 'makkah', ayahCount: 26, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 89, nameArabic: 'الفجر', nameTransliteration: 'Al-Fajr', nameTranslationEn: 'The Dawn', nameTranslationId: 'Fajar', revelationPlace: 'makkah', ayahCount: 30, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 90, nameArabic: 'البلد', nameTransliteration: 'Al-Balad', nameTranslationEn: 'The City', nameTranslationId: 'Negeri', revelationPlace: 'makkah', ayahCount: 20, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 91, nameArabic: 'الشمس', nameTransliteration: 'Ash-Shams', nameTranslationEn: 'The Sun', nameTranslationId: 'Matahari', revelationPlace: 'makkah', ayahCount: 15, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 92, nameArabic: 'الليل', nameTransliteration: 'Al-Layl', nameTranslationEn: 'The Night', nameTranslationId: 'Malam', revelationPlace: 'makkah', ayahCount: 21, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 93, nameArabic: 'الضحى', nameTransliteration: 'Ad-Duha', nameTranslationEn: 'The Morning Hours', nameTranslationId: 'Waktu Duha', revelationPlace: 'makkah', ayahCount: 11, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 94, nameArabic: 'الشرح', nameTransliteration: 'Ash-Sharh', nameTranslationEn: 'The Relief', nameTranslationId: 'Melapangkan', revelationPlace: 'makkah', ayahCount: 8, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 95, nameArabic: 'التين', nameTransliteration: 'At-Tin', nameTranslationEn: 'The Fig', nameTranslationId: 'Buah Tin', revelationPlace: 'makkah', ayahCount: 8, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 96, nameArabic: 'العلق', nameTransliteration: "Al-'Alaq", nameTranslationEn: 'The Clot', nameTranslationId: 'Segumpal Darah', revelationPlace: 'makkah', ayahCount: 19, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 97, nameArabic: 'القدر', nameTransliteration: 'Al-Qadr', nameTranslationEn: 'The Power', nameTranslationId: 'Kemuliaan', revelationPlace: 'makkah', ayahCount: 5, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 98, nameArabic: 'البينة', nameTransliteration: 'Al-Bayyinah', nameTranslationEn: 'The Clear Proof', nameTranslationId: 'Pembuktian', revelationPlace: 'madinah', ayahCount: 8, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 99, nameArabic: 'الزلزلة', nameTransliteration: 'Az-Zalzalah', nameTranslationEn: 'The Earthquake', nameTranslationId: 'Kegoncangan', revelationPlace: 'madinah', ayahCount: 8, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 100, nameArabic: 'العاديات', nameTransliteration: "Al-'Adiyat", nameTranslationEn: 'The Courser', nameTranslationId: 'Kuda Perang yang Berlari', revelationPlace: 'makkah', ayahCount: 11, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 101, nameArabic: 'القارعة', nameTransliteration: "Al-Qari'ah", nameTranslationEn: 'The Calamity', nameTranslationId: 'Hari Kiamat', revelationPlace: 'makkah', ayahCount: 11, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 102, nameArabic: 'التكاثر', nameTransliteration: 'At-Takathur', nameTranslationEn: 'The Rivalry', nameTranslationId: 'Bermegah-Megahan', revelationPlace: 'makkah', ayahCount: 8, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 103, nameArabic: 'العصر', nameTransliteration: "Al-'Asr", nameTranslationEn: 'The Declining Day', nameTranslationId: 'Masa', revelationPlace: 'makkah', ayahCount: 3, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 104, nameArabic: 'الهمزة', nameTransliteration: 'Al-Humazah', nameTranslationEn: 'The Traducer', nameTranslationId: 'Pengumpat', revelationPlace: 'makkah', ayahCount: 9, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 105, nameArabic: 'الفيل', nameTransliteration: 'Al-Fil', nameTranslationEn: 'The Elephant', nameTranslationId: 'Gajah', revelationPlace: 'makkah', ayahCount: 5, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 106, nameArabic: 'قريش', nameTransliteration: 'Quraysh', nameTranslationEn: 'Quraysh', nameTranslationId: 'Suku Quraisy', revelationPlace: 'makkah', ayahCount: 4, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 107, nameArabic: 'الماعون', nameTransliteration: "Al-Ma'un", nameTranslationEn: 'The Small Kindnesses', nameTranslationId: 'Barang yang Berguna', revelationPlace: 'makkah', ayahCount: 7, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 108, nameArabic: 'الكوثر', nameTransliteration: 'Al-Kawthar', nameTranslationEn: 'The Abundance', nameTranslationId: 'Nikmat yang Berlimpah', revelationPlace: 'makkah', ayahCount: 3, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 109, nameArabic: 'الكافرون', nameTransliteration: 'Al-Kafirun', nameTranslationEn: 'The Disbelievers', nameTranslationId: 'Orang-Orang Kafir', revelationPlace: 'makkah', ayahCount: 6, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 110, nameArabic: 'النصر', nameTransliteration: 'An-Nasr', nameTranslationEn: 'The Divine Support', nameTranslationId: 'Pertolongan', revelationPlace: 'madinah', ayahCount: 3, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 111, nameArabic: 'المسد', nameTransliteration: 'Al-Masad', nameTranslationEn: 'The Palm Fiber', nameTranslationId: 'Gejolak Api', revelationPlace: 'makkah', ayahCount: 5, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 112, nameArabic: 'الإخلاص', nameTransliteration: 'Al-Ikhlas', nameTranslationEn: 'The Sincerity', nameTranslationId: 'Ikhlas', revelationPlace: 'makkah', ayahCount: 4, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 113, nameArabic: 'الفلق', nameTransliteration: 'Al-Falaq', nameTranslationEn: 'The Daybreak', nameTranslationId: 'Waktu Subuh', revelationPlace: 'makkah', ayahCount: 5, bismillahPre: true, startJuz: 30, endJuz: 30 },
  { number: 114, nameArabic: 'الناس', nameTransliteration: 'An-Nas', nameTranslationEn: 'Mankind', nameTranslationId: 'Manusia', revelationPlace: 'makkah', ayahCount: 6, bismillahPre: true, startJuz: 30, endJuz: 30 },
] as const;

export const JUZ_INDEX_SEED: readonly JuzIndexEntry[] = [
  { juz: 1, startSurah: 1, startAyah: 1, endSurah: 2, endAyah: 141 },
  { juz: 2, startSurah: 2, startAyah: 142, endSurah: 2, endAyah: 252 },
  { juz: 3, startSurah: 2, startAyah: 253, endSurah: 3, endAyah: 92 },
  { juz: 4, startSurah: 3, startAyah: 93, endSurah: 4, endAyah: 23 },
  { juz: 5, startSurah: 4, startAyah: 24, endSurah: 4, endAyah: 147 },
  { juz: 6, startSurah: 4, startAyah: 148, endSurah: 5, endAyah: 81 },
  { juz: 7, startSurah: 5, startAyah: 82, endSurah: 6, endAyah: 110 },
  { juz: 8, startSurah: 6, startAyah: 111, endSurah: 7, endAyah: 87 },
  { juz: 9, startSurah: 7, startAyah: 88, endSurah: 8, endAyah: 40 },
  { juz: 10, startSurah: 8, startAyah: 41, endSurah: 9, endAyah: 92 },
  { juz: 11, startSurah: 9, startAyah: 93, endSurah: 11, endAyah: 5 },
  { juz: 12, startSurah: 11, startAyah: 6, endSurah: 12, endAyah: 52 },
  { juz: 13, startSurah: 12, startAyah: 53, endSurah: 14, endAyah: 52 },
  { juz: 14, startSurah: 15, startAyah: 1, endSurah: 16, endAyah: 128 },
  { juz: 15, startSurah: 17, startAyah: 1, endSurah: 18, endAyah: 74 },
  { juz: 16, startSurah: 18, startAyah: 75, endSurah: 20, endAyah: 135 },
  { juz: 17, startSurah: 21, startAyah: 1, endSurah: 22, endAyah: 78 },
  { juz: 18, startSurah: 23, startAyah: 1, endSurah: 25, endAyah: 20 },
  { juz: 19, startSurah: 25, startAyah: 21, endSurah: 27, endAyah: 55 },
  { juz: 20, startSurah: 27, startAyah: 56, endSurah: 29, endAyah: 45 },
  { juz: 21, startSurah: 29, startAyah: 46, endSurah: 33, endAyah: 30 },
  { juz: 22, startSurah: 33, startAyah: 31, endSurah: 36, endAyah: 27 },
  { juz: 23, startSurah: 36, startAyah: 28, endSurah: 39, endAyah: 31 },
  { juz: 24, startSurah: 39, startAyah: 32, endSurah: 41, endAyah: 46 },
  { juz: 25, startSurah: 41, startAyah: 47, endSurah: 45, endAyah: 37 },
  { juz: 26, startSurah: 46, startAyah: 1, endSurah: 51, endAyah: 30 },
  { juz: 27, startSurah: 51, startAyah: 31, endSurah: 57, endAyah: 29 },
  { juz: 28, startSurah: 58, startAyah: 1, endSurah: 66, endAyah: 12 },
  { juz: 29, startSurah: 67, startAyah: 1, endSurah: 77, endAyah: 50 },
  { juz: 30, startSurah: 78, startAyah: 1, endSurah: 114, endAyah: 6 },
] as const;

export const SEEDED_AYAHS: readonly AyahSeed[] = [
  // Surah 1: Al-Fatihah (complete, 7 ayahs)
  {
    surahNumber: 1, ayahNumber: 1,
    textUthmani: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    textSimple: 'بسم الله الرحمن الرحيم',
    transliteration: 'Bismillahir-rahmanir-rahim.',
    translationId: 'Dengan nama Allah Yang Maha Pengasih, Maha Penyayang.',
    translationEn: 'In the name of Allah, the Entirely Merciful, the Especially Merciful.',
  },
  {
    surahNumber: 1, ayahNumber: 2,
    textUthmani: 'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
    textSimple: 'الحمد لله رب العالمين',
    transliteration: "Al-hamdu lillahi rabbil-'alamin.",
    translationId: 'Segala puji bagi Allah, Tuhan seluruh alam.',
    translationEn: '[All] praise is [due] to Allah, Lord of the worlds.',
  },
  {
    surahNumber: 1, ayahNumber: 3,
    textUthmani: 'الرَّحْمَٰنِ الرَّحِيمِ',
    textSimple: 'الرحمن الرحيم',
    transliteration: 'Ar-rahmanir-rahim.',
    translationId: 'Yang Maha Pengasih, Maha Penyayang.',
    translationEn: 'The Entirely Merciful, the Especially Merciful.',
  },
  {
    surahNumber: 1, ayahNumber: 4,
    textUthmani: 'مَالِكِ يَوْمِ الدِّينِ',
    textSimple: 'مالك يوم الدين',
    transliteration: 'Maliki yawmid-din.',
    translationId: 'Pemilik hari pembalasan.',
    translationEn: 'Sovereign of the Day of Recompense.',
  },
  {
    surahNumber: 1, ayahNumber: 5,
    textUthmani: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
    textSimple: 'إياك نعبد وإياك نستعين',
    transliteration: "Iyyaka na'budu wa iyyaka nasta'in.",
    translationId: 'Hanya kepada Engkaulah kami menyembah dan hanya kepada Engkaulah kami mohon pertolongan.',
    translationEn: 'It is You we worship and You we ask for help.',
  },
  {
    surahNumber: 1, ayahNumber: 6,
    textUthmani: 'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
    textSimple: 'اهدنا الصراط المستقيم',
    transliteration: 'Ihdinas-siratal-mustaqim.',
    translationId: 'Tunjukilah kami jalan yang lurus.',
    translationEn: 'Guide us to the straight path.',
  },
  {
    surahNumber: 1, ayahNumber: 7,
    textUthmani: 'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
    textSimple: 'صراط الذين أنعمت عليهم غير المغضوب عليهم ولا الضالين',
    transliteration: "Siratal-ladhina an'amta 'alayhim ghayril-maghdubi 'alayhim wa lad-dallin.",
    translationId: '(Yaitu) jalan orang-orang yang telah Engkau beri nikmat kepadanya; bukan (jalan) mereka yang dimurkai, dan bukan (pula jalan) mereka yang sesat.',
    translationEn: 'The path of those upon whom You have bestowed favor, not of those who have evoked [Your] anger or of those who are astray.',
  },

  // Surah 2:255 (Ayat Kursi)
  {
    surahNumber: 2, ayahNumber: 255,
    textUthmani: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    textSimple: 'الله لا إله إلا هو الحي القيوم لا تأخذه سنة ولا نوم له ما في السماوات وما في الأرض من ذا الذي يشفع عنده إلا بإذنه يعلم ما بين أيديهم وما خلفهم ولا يحيطون بشيء من علمه إلا بما شاء وسع كرسيه السماوات والأرض ولا يؤوده حفظهما وهو العلي العظيم',
    transliteration: "Allahu la ilaha illa huwal-hayyul-qayyum. La ta'khudhuhu sinatun wa la nawm. Lahu ma fis-samawati wa ma fil-ard. Man dhal-ladhi yashfa'u 'indahu illa bi-idhnih. Ya'lamu ma bayna aydihim wa ma khalfahum, wa la yuhituna bishay'in min 'ilmihi illa bima sha'. Wasi'a kursiyyuhus-samawati wal-ard, wa la ya'uduhu hifzuhuma, wa huwal-'aliyyul-'azim.",
    translationId: 'Allah, tidak ada tuhan selain Dia. Yang Mahahidup, Yang terus menerus mengurus (makhluk-Nya), tidak mengantuk dan tidak tidur. Milik-Nya apa yang ada di langit dan apa yang ada di bumi. Kursi-Nya meliputi langit dan bumi. Dan Dia tidak merasa berat memelihara keduanya, dan Dia Mahatinggi, Mahabesar.',
    translationEn: 'Allah — there is no deity except Him, the Ever-Living, the Sustainer of [all] existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth. His Kursi extends over the heavens and the earth, and their preservation tires Him not. And He is the Most High, the Most Great.',
  },

  // Surah 18: Al-Kahf (sample 1–5 & 108–110)
  {
    surahNumber: 18, ayahNumber: 1,
    textUthmani: 'الْحَمْدُ لِلَّهِ الَّذِي أَنزَلَ عَلَىٰ عَبْدِهِ الْكِتَابَ وَلَمْ يَجْعَل لَّهُ عِوَجَا',
    textSimple: 'الحمد لله الذي أنزل على عبده الكتاب ولم يجعل له عوجا',
    transliteration: "Al-hamdu lillahil-ladhi anzala 'ala 'abdihil-kitaba wa lam yaj'al lahu 'iwaja.",
    translationId: 'Segala puji bagi Allah yang telah menurunkan Kitab (Al-Qur\'an) kepada hamba-Nya dan Dia tidak menjadikannya bengkok.',
    translationEn: '[All] praise is [due] to Allah, who has sent down upon His Servant the Book and has not made therein any deviance.',
  },
  {
    surahNumber: 18, ayahNumber: 2,
    textUthmani: 'قَيِّمًا لِّيُنذِرَ بَأْسًا شَدِيدًا مِّن لَّدُنْهُ وَيُبَشِّرَ الْمُؤْمِنِينَ الَّذِينَ يَعْمَلُونَ الصَّالِحَاتِ أَنَّ لَهُمْ أَجْرًا حَسَنًا',
    textSimple: 'قيما لينذر بأسا شديدا من لدنه ويبشر المؤمنين الذين يعملون الصالحات أن لهم أجرا حسنا',
    transliteration: "Qayyiman liyundhira ba'san shadidan min ladunhu wa yubashshiral-mu'mininal-ladhina ya'malunas-salihati anna lahum ajran hasana.",
    translationId: 'Sebagai bimbingan yang lurus, untuk memperingatkan akan siksa yang sangat pedih dari sisi-Nya dan memberi kabar gembira kepada orang-orang mukmin yang mengerjakan kebajikan bahwa mereka akan mendapat balasan yang baik.',
    translationEn: '[He has made it] straight, to warn of severe punishment from Him and to give good tidings to the believers who do righteous deeds that they will have a good reward.',
  },
  {
    surahNumber: 18, ayahNumber: 3,
    textUthmani: 'مَّاكِثِينَ فِيهِ أَبَدًا',
    textSimple: 'ماكثين فيه أبدا',
    transliteration: 'Makithina fihi abada.',
    translationId: 'Mereka kekal di dalamnya untuk selama-lamanya.',
    translationEn: 'In which they will remain forever.',
  },
  {
    surahNumber: 18, ayahNumber: 4,
    textUthmani: 'وَيُنذِرَ الَّذِينَ قَالُوا اتَّخَذَ اللَّهُ وَلَدًا',
    textSimple: 'وينذر الذين قالوا اتخذ الله ولدا',
    transliteration: 'Wa yundhiral-ladhina qalut-takhadhallahu walada.',
    translationId: 'Dan untuk memperingatkan kepada orang yang berkata, "Allah mengambil seorang anak."',
    translationEn: 'And to warn those who say, "Allah has taken a son."',
  },
  {
    surahNumber: 18, ayahNumber: 5,
    textUthmani: 'مَّا لَهُم بِهِ مِنْ عِلْمٍ وَلَا لِآبَائِهِمْ ۚ كَبُرَتْ كَلِمَةً تَخْرُجُ مِنْ أَفْوَاهِهِمْ ۚ إِن يَقُولُونَ إِلَّا كَذِبًا',
    textSimple: 'ما لهم به من علم ولا لآبائهم كبرت كلمة تخرج من أفواههم إن يقولون إلا كذبا',
    transliteration: "Ma lahum bihi min 'ilmin wa la li-aba'ihim. Kaburat kalimatan takhruju min afwahihim. In yaquluna illa kadhiba.",
    translationId: 'Mereka sama sekali tidak mempunyai pengetahuan tentang hal itu, begitu pula nenek moyang mereka. Alangkah jeleknya kata-kata yang keluar dari mulut mereka; mereka hanya mengatakan kebohongan belaka.',
    translationEn: 'They have no knowledge of it, nor had their fathers. Grave is the word that comes out of their mouths; they speak not except a lie.',
  },
  {
    surahNumber: 18, ayahNumber: 108,
    textUthmani: 'خَالِدِينَ فِيهَا لَا يَبْغُونَ عَنْهَا حِوَلًا',
    textSimple: 'خالدين فيها لا يبغون عنها حولا',
    transliteration: "Khalidina fiha la yabghuna 'anha hiwala.",
    translationId: 'Mereka kekal di dalamnya, tidak ingin pindah dari sana.',
    translationEn: 'Wherein they abide eternally. They will not desire from it any transfer.',
  },
  {
    surahNumber: 18, ayahNumber: 109,
    textUthmani: 'قُل لَّوْ كَانَ الْبَحْرُ مِدَادًا لِّكَلِمَاتِ رَبِّي لَنَفِدَ الْبَحْرُ قَبْلَ أَن تَنفَدَ كَلِمَاتُ رَبِّي وَلَوْ جِئْنَا بِمِثْلِهِ مَدَدًا',
    textSimple: 'قل لو كان البحر مدادا لكلمات ربي لنفد البحر قبل أن تنفد كلمات ربي ولو جئنا بمثله مددا',
    transliteration: "Qul law kanal-bahru midadan likalimati rabbi lanafidal-bahru qabla an tanfada kalimatu rabbi wa law ji'na bimithlihi madada.",
    translationId: 'Katakanlah (Muhammad), "Seandainya lautan menjadi tinta untuk (menulis) kalimat-kalimat Tuhanku, maka pasti habislah lautan itu sebelum selesai (penulisan) kalimat-kalimat Tuhanku, meskipun Kami datangkan tambahan sebanyak itu (pula)."',
    translationEn: 'Say, "If the sea were ink for [writing] the words of my Lord, the sea would be exhausted before the words of my Lord were exhausted, even if We brought the like of it as a supplement."',
  },
  {
    surahNumber: 18, ayahNumber: 110,
    textUthmani: 'قُلْ إِنَّمَا أَنَا بَشَرٌ مِّثْلُكُمْ يُوحَىٰ إِلَيَّ أَنَّمَا إِلَٰهُكُمْ إِلَٰهٌ وَاحِدٌ ۖ فَمَن كَانَ يَرْجُو لِقَاءَ رَبِّهِ فَلْيَعْمَلْ عَمَلًا صَالِحًا وَلَا يُشْرِكْ بِعِبَادَةِ رَبِّهِ أَحَدًا',
    textSimple: 'قل إنما أنا بشر مثلكم يوحى إلي أنما إلهكم إله واحد فمن كان يرجو لقاء ربه فليعمل عملا صالحا ولا يشرك بعبادة ربه أحدا',
    transliteration: "Qul innama ana basharun mithlukum yuha ilayya annama ilahukum ilahun wahid. Faman kana yarju liqa'a rabbihi falya'mal 'amalan salihan wa la yushrik bi-'ibadati rabbihi ahada.",
    translationId: 'Katakanlah (Muhammad), "Sesungguhnya aku ini hanya seorang manusia seperti kamu, yang telah menerima wahyu, bahwa sesungguhnya Tuhan kamu adalah Tuhan Yang Esa." Maka barang siapa mengharap pertemuan dengan Tuhannya maka hendaklah dia mengerjakan kebajikan dan janganlah dia mempersekutukan dengan sesuatu pun dalam beribadah kepada Tuhannya.',
    translationEn: 'Say, "I am only a man like you, to whom has been revealed that your god is one God. So whoever would hope for the meeting with his Lord — let him do righteous work and not associate in the worship of his Lord anyone."',
  },

  // Surah 36: Ya-Sin (sample 1–5)
  {
    surahNumber: 36, ayahNumber: 1,
    textUthmani: 'يس',
    textSimple: 'يس',
    transliteration: 'Ya-Sin.',
    translationId: 'Ya Sin.',
    translationEn: 'Ya, Seen.',
  },
  {
    surahNumber: 36, ayahNumber: 2,
    textUthmani: 'وَالْقُرْآنِ الْحَكِيمِ',
    textSimple: 'والقرآن الحكيم',
    transliteration: "Wal-qur'anil-hakim.",
    translationId: 'Demi Al-Qur\'an yang penuh hikmah.',
    translationEn: 'By the wise Qur\'an.',
  },
  {
    surahNumber: 36, ayahNumber: 3,
    textUthmani: 'إِنَّكَ لَمِنَ الْمُرْسَلِينَ',
    textSimple: 'إنك لمن المرسلين',
    transliteration: 'Innaka laminal-mursalin.',
    translationId: 'Sungguh, engkau (Muhammad) adalah salah seorang dari rasul-rasul.',
    translationEn: 'Indeed you, [O Muhammad], are from among the messengers.',
  },
  {
    surahNumber: 36, ayahNumber: 4,
    textUthmani: 'عَلَىٰ صِرَاطٍ مُّسْتَقِيمٍ',
    textSimple: 'على صراط مستقيم',
    transliteration: "'Ala siratin mustaqim.",
    translationId: '(Yang berada) di atas jalan yang lurus.',
    translationEn: 'On a straight path.',
  },
  {
    surahNumber: 36, ayahNumber: 5,
    textUthmani: 'تَنزِيلَ الْعَزِيزِ الرَّحِيمِ',
    textSimple: 'تنزيل العزيز الرحيم',
    transliteration: "Tanzilal-'azizir-rahim.",
    translationId: '(Sebagai wahyu) yang diturunkan oleh (Allah) Yang Mahaperkasa, Maha Penyayang.',
    translationEn: '[This is] a revelation of the Exalted in Might, the Merciful.',
  },

  // Surah 67: Al-Mulk (sample 1–5)
  {
    surahNumber: 67, ayahNumber: 1,
    textUthmani: 'تَبَارَكَ الَّذِي بِيَدِهِ الْمُلْكُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ',
    textSimple: 'تبارك الذي بيده الملك وهو على كل شيء قدير',
    transliteration: "Tabarakal-ladhi biyadihil-mulku wa huwa 'ala kulli shay'in qadir.",
    translationId: 'Mahasuci Allah yang menguasai (segala) kerajaan, dan Dia Mahakuasa atas segala sesuatu.',
    translationEn: 'Blessed is He in whose hand is dominion, and He is over all things competent.',
  },
  {
    surahNumber: 67, ayahNumber: 2,
    textUthmani: 'الَّذِي خَلَقَ الْمَوْتَ وَالْحَيَاةَ لِيَبْلُوَكُمْ أَيُّكُمْ أَحْسَنُ عَمَلًا ۚ وَهُوَ الْعَزِيزُ الْغَفُورُ',
    textSimple: 'الذي خلق الموت والحياة ليبلوكم أيكم أحسن عملا وهو العزيز الغفور',
    transliteration: "Alladhi khalaqal-mawta wal-hayata liyabluwakum ayyukum ahsanu 'amala. Wa huwal-'azizul-ghafur.",
    translationId: 'Yang menciptakan mati dan hidup, untuk menguji kamu, siapa di antara kamu yang lebih baik amalnya. Dan Dia Mahaperkasa, Maha Pengampun.',
    translationEn: '[He] who created death and life to test you [as to] which of you is best in deed — and He is the Exalted in Might, the Forgiving.',
  },
  {
    surahNumber: 67, ayahNumber: 3,
    textUthmani: 'الَّذِي خَلَقَ سَبْعَ سَمَاوَاتٍ طِبَاقًا ۖ مَّا تَرَىٰ فِي خَلْقِ الرَّحْمَٰنِ مِن تَفَاوُتٍ ۖ فَارْجِعِ الْبَصَرَ هَلْ تَرَىٰ مِن فُطُورٍ',
    textSimple: 'الذي خلق سبع سماوات طباقا ما ترى في خلق الرحمن من تفاوت فارجع البصر هل ترى من فطور',
    transliteration: "Alladhi khalaqa sab'a samawatin tibaqa. Ma tara fi khalqir-rahmani min tafawut. Farji'il-basara hal tara min futur.",
    translationId: 'Yang menciptakan tujuh langit berlapis-lapis. Tidak akan kamu lihat sesuatu yang tidak seimbang pada ciptaan Tuhan Yang Maha Pengasih. Maka lihatlah sekali lagi, adakah kamu lihat sesuatu yang cacat?',
    translationEn: '[And] who created seven heavens in layers. You do not see in the creation of the Most Merciful any inconsistency. So return [your] vision to the sky; do you see any breaks?',
  },
  {
    surahNumber: 67, ayahNumber: 4,
    textUthmani: 'ثُمَّ ارْجِعِ الْبَصَرَ كَرَّتَيْنِ يَنقَلِبْ إِلَيْكَ الْبَصَرُ خَاسِئًا وَهُوَ حَسِيرٌ',
    textSimple: 'ثم ارجع البصر كرتين ينقلب إليك البصر خاسئا وهو حسير',
    transliteration: "Thummar-ji'il-basara karratayni yanqalib ilaykal-basaru khasi'an wa huwa hasir.",
    translationId: 'Kemudian ulangi pandangan(mu) sekali lagi (dan) sekali lagi, niscaya pandanganmu akan kembali kepadamu tanpa menemukan cacat dan ia dalam keadaan letih.',
    translationEn: 'Then return [your] vision twice again. [Your] vision will return to you humbled while it is fatigued.',
  },
  {
    surahNumber: 67, ayahNumber: 5,
    textUthmani: 'وَلَقَدْ زَيَّنَّا السَّمَاءَ الدُّنْيَا بِمَصَابِيحَ وَجَعَلْنَاهَا رُجُومًا لِّلشَّيَاطِينِ ۖ وَأَعْتَدْنَا لَهُمْ عَذَابَ السَّعِيرِ',
    textSimple: 'ولقد زينا السماء الدنيا بمصابيح وجعلناها رجوما للشياطين وأعتدنا لهم عذاب السعير',
    transliteration: "Wa laqad zayyannas-sama'ad-dunya bimasabiha wa ja'alnaha rujuman lish-shayatini wa a'tadna lahum 'adhabas-sa'ir.",
    translationId: 'Dan sungguh, telah Kami hiasi langit yang dekat dengan bintang-bintang dan Kami jadikannya (bintang-bintang itu) sebagai alat-alat pelempar setan, dan Kami sediakan bagi mereka azab neraka yang menyala-nyala.',
    translationEn: 'And We have certainly beautified the nearest heaven with stars and have made [from] them what is thrown at the devils and have prepared for them the punishment of the Blaze.',
  },

  // Surah 112: Al-Ikhlas (complete, 4 ayahs)
  {
    surahNumber: 112, ayahNumber: 1,
    textUthmani: 'قُلْ هُوَ اللَّهُ أَحَدٌ',
    textSimple: 'قل هو الله أحد',
    transliteration: 'Qul huwallahu ahad.',
    translationId: 'Katakanlah (Muhammad), "Dialah Allah, Yang Maha Esa."',
    translationEn: 'Say, "He is Allah, [who is] One,"',
  },
  {
    surahNumber: 112, ayahNumber: 2,
    textUthmani: 'اللَّهُ الصَّمَدُ',
    textSimple: 'الله الصمد',
    transliteration: 'Allahus-samad.',
    translationId: 'Allah tempat meminta segala sesuatu.',
    translationEn: 'Allah, the Eternal Refuge.',
  },
  {
    surahNumber: 112, ayahNumber: 3,
    textUthmani: 'لَمْ يَلِدْ وَلَمْ يُولَدْ',
    textSimple: 'لم يلد ولم يولد',
    transliteration: 'Lam yalid wa lam yulad.',
    translationId: '(Allah) tidak beranak dan tidak pula diperanakkan.',
    translationEn: 'He neither begets nor is born,',
  },
  {
    surahNumber: 112, ayahNumber: 4,
    textUthmani: 'وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ',
    textSimple: 'ولم يكن له كفوا أحد',
    transliteration: 'Wa lam yakun lahu kufuwan ahad.',
    translationId: 'Dan tidak ada sesuatu yang setara dengan Dia.',
    translationEn: 'Nor is there to Him any equivalent.',
  },

  // Surah 113: Al-Falaq (complete, 5 ayahs)
  {
    surahNumber: 113, ayahNumber: 1,
    textUthmani: 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ',
    textSimple: 'قل أعوذ برب الفلق',
    transliteration: "Qul a'udhu birabbil-falaq.",
    translationId: 'Katakanlah, "Aku berlindung kepada Tuhan yang menguasai subuh (fajar),',
    translationEn: 'Say, "I seek refuge in the Lord of daybreak',
  },
  {
    surahNumber: 113, ayahNumber: 2,
    textUthmani: 'مِن شَرِّ مَا خَلَقَ',
    textSimple: 'من شر ما خلق',
    transliteration: 'Min sharri ma khalaq.',
    translationId: 'dari kejahatan (makhluk yang) Dia ciptakan,',
    translationEn: 'From the evil of that which He created',
  },
  {
    surahNumber: 113, ayahNumber: 3,
    textUthmani: 'وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ',
    textSimple: 'ومن شر غاسق إذا وقب',
    transliteration: 'Wa min sharri ghasiqin idha waqab.',
    translationId: 'dan dari kejahatan malam apabila telah gelap gulita,',
    translationEn: 'And from the evil of darkness when it settles',
  },
  {
    surahNumber: 113, ayahNumber: 4,
    textUthmani: 'وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ',
    textSimple: 'ومن شر النفاثات في العقد',
    transliteration: "Wa min sharrin-naffathati fil-'uqad.",
    translationId: 'dan dari kejahatan (perempuan-perempuan) penyihir yang meniup pada buhul-buhul (talinya),',
    translationEn: 'And from the evil of the blowers in knots',
  },
  {
    surahNumber: 113, ayahNumber: 5,
    textUthmani: 'وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ',
    textSimple: 'ومن شر حاسد إذا حسد',
    transliteration: 'Wa min sharri hasidin idha hasad.',
    translationId: 'dan dari kejahatan orang yang dengki apabila dia dengki."',
    translationEn: 'And from the evil of an envier when he envies."',
  },

  // Surah 114: An-Nas (complete, 6 ayahs)
  {
    surahNumber: 114, ayahNumber: 1,
    textUthmani: 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ',
    textSimple: 'قل أعوذ برب الناس',
    transliteration: "Qul a'udhu birabbin-nas.",
    translationId: 'Katakanlah, "Aku berlindung kepada Tuhannya manusia,',
    translationEn: 'Say, "I seek refuge in the Lord of mankind,',
  },
  {
    surahNumber: 114, ayahNumber: 2,
    textUthmani: 'مَلِكِ النَّاسِ',
    textSimple: 'ملك الناس',
    transliteration: 'Malikin-nas.',
    translationId: 'Raja manusia,',
    translationEn: 'The Sovereign of mankind,',
  },
  {
    surahNumber: 114, ayahNumber: 3,
    textUthmani: 'إِلَٰهِ النَّاسِ',
    textSimple: 'إله الناس',
    transliteration: 'Ilahin-nas.',
    translationId: 'sembahan manusia,',
    translationEn: 'The God of mankind,',
  },
  {
    surahNumber: 114, ayahNumber: 4,
    textUthmani: 'مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ',
    textSimple: 'من شر الوسواس الخناس',
    transliteration: 'Min sharril-waswasil-khannas.',
    translationId: 'dari kejahatan (bisikan) setan yang bersembunyi,',
    translationEn: 'From the evil of the retreating whisperer —',
  },
  {
    surahNumber: 114, ayahNumber: 5,
    textUthmani: 'الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ',
    textSimple: 'الذي يوسوس في صدور الناس',
    transliteration: 'Alladhi yuwaswisu fi sudurin-nas.',
    translationId: 'yang membisikkan (kejahatan) ke dalam dada manusia,',
    translationEn: 'Who whispers [evil] into the breasts of mankind —',
  },
  {
    surahNumber: 114, ayahNumber: 6,
    textUthmani: 'مِنَ الْجِنَّةِ وَالنَّاسِ',
    textSimple: 'من الجنة والناس',
    transliteration: 'Minal-jinnati wan-nas.',
    translationId: 'dari (golongan) jin dan manusia."',
    translationEn: 'From among the jinn and mankind."',
  },
] as const;

export const RECITERS_SEED: readonly ReciterSeed[] = [
  {
    id: 'ar.alafasy',
    slug: 'mishary-alafasy',
    displayName: 'Mishary Rashid Alafasy',
    style: 'murattal',
    bitrateKbps: 128,
    sourceProvider: 'alquran_cloud',
    baseUrlTemplate: 'https://cdn.islamic.network/quran/audio-surah/128/ar.alafasy/{surah}.mp3',
    licenseAttribution: 'AlQuran.Cloud CDN — Personal & educational streaming',
    isBundled: false,
  },
  {
    id: 'ar.abdulbasit',
    slug: 'abdul-basit-murattal',
    displayName: 'Abdul Basit Abdus Samad',
    style: 'murattal',
    bitrateKbps: 192,
    sourceProvider: 'everyayah',
    baseUrlTemplate: 'https://everyayah.com/data/Abdul_Basit_Murattal_192kbps/{surahPad3}{ayahPad3}.mp3',
    licenseAttribution: 'EveryAyah.com public audio archive',
    isBundled: false,
  },
  {
    id: 'ar.husary',
    slug: 'mahmoud-khalil-al-husary',
    displayName: 'Mahmoud Khalil Al-Husary',
    style: 'murattal',
    bitrateKbps: 128,
    sourceProvider: 'alquran_cloud',
    baseUrlTemplate: 'https://cdn.islamic.network/quran/audio-surah/128/ar.husary/{surah}.mp3',
    licenseAttribution: 'AlQuran.Cloud CDN — Personal & educational streaming',
    isBundled: false,
  },
  {
    id: 'ar.minshawi',
    slug: 'muhammad-siddiq-al-minshawi',
    displayName: 'Muhammad Siddiq Al-Minshawi',
    style: 'mujawwad',
    bitrateKbps: 128,
    sourceProvider: 'everyayah',
    baseUrlTemplate: 'https://everyayah.com/data/Minshawy_Mujawwad_192kbps/{surahPad3}{ayahPad3}.mp3',
    licenseAttribution: 'EveryAyah.com public audio archive',
    isBundled: false,
  },
] as const;

/** Check whether a surah has any seeded ayahs bundled locally offline. */
export function isSeededSurah(surahNumber: number): boolean {
  return SEEDED_AYAHS.some((a) => a.surahNumber === surahNumber);
}

/** Check whether a surah includes ALL of its ayahs locally offline. */
export function hasFullSurahAyahs(surahNumber: number): boolean {
  return (FULL_SEEDED_SURAH_NUMBERS as readonly number[]).includes(surahNumber);
}

export function getSurahMeta(surahNumber: number): SurahMeta | undefined {
  return SURAHS_SEED.find((s) => s.number === surahNumber);
}

export function getSeededAyahsForSurah(surahNumber: number): AyahSeed[] {
  return SEEDED_AYAHS.filter((a) => a.surahNumber === surahNumber);
}

const DAILY_VERSE_POOL: readonly AyahSeed[] = SEEDED_AYAHS.filter(
  (a) =>
    (a.surahNumber === 1 && (a.ayahNumber === 2 || a.ayahNumber === 5 || a.ayahNumber === 6)) ||
    (a.surahNumber === 2 && a.ayahNumber === 255) ||
    (a.surahNumber === 18 && a.ayahNumber === 109) ||
    (a.surahNumber === 67 && (a.ayahNumber === 1 || a.ayahNumber === 2)) ||
    (a.surahNumber === 112 && a.ayahNumber === 1) ||
    (a.surahNumber === 113 && a.ayahNumber === 1) ||
    (a.surahNumber === 114 && a.ayahNumber === 1),
);

/** Deterministic offline daily verse rotation keyed by local calendar date. */
export function getDailyVerse(date: Date = new Date()): AyahSeed {
  const dayOrdinal = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000,
  );
  const idx = ((dayOrdinal % DAILY_VERSE_POOL.length) + DAILY_VERSE_POOL.length) % DAILY_VERSE_POOL.length;
  return DAILY_VERSE_POOL[idx] ?? SEEDED_AYAHS[0];
}
