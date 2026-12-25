export type HijriEventCategory = 'major' | 'fasting' | 'remembrance';

export interface HijriEventSeed {
  id: string;
  hijriMonth: number;
  hijriDay: number;
  durationDays: number;
  titleId: string;
  titleEn: string;
  descriptionId: string;
  descriptionEn: string;
  category: HijriEventCategory;
}

/**
 * 16 major Islamic calendar dates + Ayyamul Bidh fasting rule helper.
 */
export const HIJRI_EVENTS_SEED: readonly HijriEventSeed[] = [
  {
    id: 'islamic-new-year',
    hijriMonth: 1,
    hijriDay: 1,
    durationDays: 1,
    titleId: 'Tahun Baru Islam',
    titleEn: 'Islamic New Year',
    descriptionId: 'Awal bulan Muharram menandai dimulainya tahun Hijriah baru.',
    descriptionEn: 'First day of Muharram marking the start of the new Hijri year.',
    category: 'major',
  },
  {
    id: 'tasua',
    hijriMonth: 1,
    hijriDay: 9,
    durationDays: 1,
    titleId: "Puasa Tasu'a",
    titleEn: "Tasu'a Fast",
    descriptionId: 'Puasa sunnah pada tanggal 9 Muharram sebagai pengiring puasa Asyura.',
    descriptionEn: 'Recommended fast on 9 Muharram accompanying the Day of Ashura.',
    category: 'fasting',
  },
  {
    id: 'ashura',
    hijriMonth: 1,
    hijriDay: 10,
    durationDays: 1,
    titleId: 'Hari Asyura',
    titleEn: 'Day of Ashura',
    descriptionId: 'Puasa sunnah 10 Muharram yang penuh keutamaan.',
    descriptionEn: 'Virtuous recommended fast observed on 10 Muharram.',
    category: 'fasting',
  },
  {
    id: 'mawlid',
    hijriMonth: 3,
    hijriDay: 12,
    durationDays: 1,
    titleId: 'Maulid Nabi Muhammad ﷺ',
    titleEn: "Prophet's Mawlid",
    descriptionId: 'Peringatan kelahiran Nabi Muhammad ﷺ untuk meneladani akhlak beliau.',
    descriptionEn: 'Commemorating the birth and noble example of Prophet Muhammad (peace be upon him).',
    category: 'remembrance',
  },
  {
    id: 'isra-miraj',
    hijriMonth: 7,
    hijriDay: 27,
    durationDays: 1,
    titleId: "Isra' dan Mi'raj",
    titleEn: "Isra' and Mi'raj",
    descriptionId: 'Peristiwa perjalanan malam Rasulullah ﷺ dan disyariatkannya shalat lima waktu.',
    descriptionEn: 'The night journey of the Prophet and the gift of the five daily prayers.',
    category: 'major',
  },
  {
    id: 'nisfu-shaban',
    hijriMonth: 8,
    hijriDay: 15,
    durationDays: 1,
    titleId: "Nisfu Sya'ban",
    titleEn: "Mid-Sha'ban",
    descriptionId: "Pertengahan bulan Sya'ban sebagai persiapan menyambut Ramadhan.",
    descriptionEn: "Midpoint of Sha'ban, a moment to prepare spiritually for Ramadan.",
    category: 'remembrance',
  },
  {
    id: 'ramadan-start',
    hijriMonth: 9,
    hijriDay: 1,
    durationDays: 1,
    titleId: 'Awal Ramadhan',
    titleEn: 'Start of Ramadan',
    descriptionId: 'Hari pertama kewajiban puasa di bulan suci Ramadhan.',
    descriptionEn: 'First day of obligatory fasting in the blessed month of Ramadan.',
    category: 'major',
  },
  {
    id: 'nuzulul-quran',
    hijriMonth: 9,
    hijriDay: 17,
    durationDays: 1,
    titleId: "Nuzulul Qur'an",
    titleEn: "Revelation of the Qur'an",
    descriptionId: "Peringatan turunnya wahyu pertama Al-Qur'an di bulan Ramadhan.",
    descriptionEn: "Commemoration of the initial revelation of the Qur'an during Ramadan.",
    category: 'remembrance',
  },
  {
    id: 'last-ten-ramadan',
    hijriMonth: 9,
    hijriDay: 21,
    durationDays: 10,
    titleId: '10 Malam Terakhir Ramadhan',
    titleEn: 'Last Ten Nights of Ramadan',
    descriptionId: 'Anjuran meningkatkan ibadah dan mencari Lailatul Qadar pada malam-malam ganjil.',
    descriptionEn: 'Increased devotion and seeking Laylatul Qadr on the odd nights.',
    category: 'remembrance',
  },
  {
    id: 'eid-al-fitr',
    hijriMonth: 10,
    hijriDay: 1,
    durationDays: 1,
    titleId: 'Idul Fitri',
    titleEn: 'Eid al-Fitr',
    descriptionId: 'Hari raya kemenangan setelah menyelesaikan puasa Ramadhan.',
    descriptionEn: 'Festival of breaking the fast celebrating the completion of Ramadan.',
    category: 'major',
  },
  {
    id: 'shawwal-fasting',
    hijriMonth: 10,
    hijriDay: 2,
    durationDays: 6,
    titleId: 'Puasa Enam Hari Syawal',
    titleEn: 'Six Days of Shawwal',
    descriptionId: 'Puasa sunnah enam hari di bulan Syawal setelah Idul Fitri.',
    descriptionEn: 'Optional six-day fast during Shawwal after Eid al-Fitr.',
    category: 'fasting',
  },
  {
    id: 'first-ten-dhulhijjah',
    hijriMonth: 12,
    hijriDay: 1,
    durationDays: 9,
    titleId: 'Awal Dzulhijjah',
    titleEn: 'First Ten Days of Dhu al-Hijjah',
    descriptionId: 'Hari-hari terbaik untuk memperbanyak amal shalih, dzikir, dan puasa sunnah.',
    descriptionEn: 'The most blessed days for good deeds, remembrance, and voluntary fasting.',
    category: 'remembrance',
  },
  {
    id: 'tarwiyah',
    hijriMonth: 12,
    hijriDay: 8,
    durationDays: 1,
    titleId: 'Hari Tarwiyah',
    titleEn: 'Day of Tarwiyah',
    descriptionId: 'Permulaan rangkaian manasik haji dan anjuran amal kebaikan.',
    descriptionEn: 'Start of the Hajj rites and a day of increased worship.',
    category: 'remembrance',
  },
  {
    id: 'arafah',
    hijriMonth: 12,
    hijriDay: 9,
    durationDays: 1,
    titleId: 'Hari Arafah',
    titleEn: 'Day of Arafah',
    descriptionId: 'Puasa sunnah bagi yang tidak berhaji dan puncak ibadah wukuf.',
    descriptionEn: 'Standing at Arafah for pilgrims and a highly rewarded fast for others.',
    category: 'fasting',
  },
  {
    id: 'eid-al-adha',
    hijriMonth: 12,
    hijriDay: 10,
    durationDays: 1,
    titleId: 'Idul Adha',
    titleEn: 'Eid al-Adha',
    descriptionId: 'Hari raya kurban yang memperingati keteladanan Nabi Ibrahim dan Ismail.',
    descriptionEn: 'Festival of sacrifice honoring Prophets Ibrahim and Ismail.',
    category: 'major',
  },
  {
    id: 'tasyriq',
    hijriMonth: 12,
    hijriDay: 11,
    durationDays: 3,
    titleId: 'Hari Tasyriq',
    titleEn: 'Days of Tashriq',
    descriptionId: 'Tiga hari setelah Idul Adha yang dilarang berpuasa; waktu makan, minum, dan dzikir.',
    descriptionEn: 'Three days following Eid al-Adha designated for gratitude and remembrance.',
    category: 'remembrance',
  },
] as const;

export const AYYAMUL_BIDH_RULE = {
  days: [13, 14, 15] as const,
  titleId: 'Puasa Ayyamul Bidh',
  titleEn: 'White Days Fasting (Ayyamul Bidh)',
  descriptionId: 'Puasa sunnah tanggal 13, 14, dan 15 setiap bulan Hijriah (kecuali 13 Dzulhijjah).',
  descriptionEn: 'Voluntary fast on the 13th, 14th, and 15th of each Hijri month (except 13 Dhu al-Hijjah).',
} as const;

export function isAyyamulBidhDay(hijriMonth: number, hijriDay: number): boolean {
  if (hijriMonth === 12 && hijriDay === 13) return false;
  return hijriDay === 13 || hijriDay === 14 || hijriDay === 15;
}
