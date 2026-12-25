export type DuaCategorySlug =
  | 'morning'
  | 'evening'
  | 'prayer'
  | 'travel'
  | 'daily'
  | 'sleep_food';

export interface DuaCategorySeed {
  id: number;
  slug: DuaCategorySlug;
  titleAr: string;
  titleId: string;
  titleEn: string;
  iconName: string;
  sortOrder: number;
}

export interface DuaItemSeed {
  id: string;
  categoryId: DuaCategorySlug;
  sortOrder: number;
  titleId: string;
  titleEn: string;
  textArabic: string;
  transliteration: string;
  translationId: string;
  translationEn: string;
  referenceSource: string;
  repeatTarget: number;
}

export const DUA_CATEGORIES_SEED: readonly DuaCategorySeed[] = [
  { id: 1, slug: 'morning', titleAr: 'أَذْكَارُ الصَّبَاحِ', titleId: 'Dzikir Pagi', titleEn: 'Morning Azkar', iconName: 'sunrise', sortOrder: 1 },
  { id: 2, slug: 'evening', titleAr: 'أَذْكَارُ الْمَسَاءِ', titleId: 'Dzikir Petang', titleEn: 'Evening Azkar', iconName: 'sunset', sortOrder: 2 },
  { id: 3, slug: 'prayer', titleAr: 'أَدْعِيَةُ الصَّلَاةِ', titleId: 'Shalat & Masjid', titleEn: 'Prayer & Mosque', iconName: 'compass', sortOrder: 3 },
  { id: 4, slug: 'travel', titleAr: 'أَدْعِيَةُ السَّفَرِ', titleId: 'Perjalanan', titleEn: 'Travel', iconName: 'navigation', sortOrder: 4 },
  { id: 5, slug: 'daily', titleAr: 'أَدْعِيَةٌ يَوْمِيَّةٌ', titleId: 'Doa Harian', titleEn: 'Daily Life', iconName: 'heart', sortOrder: 5 },
  { id: 6, slug: 'sleep_food', titleAr: 'النَّوْمُ وَالطَّعَامُ', titleId: 'Tidur & Makan', titleEn: 'Sleep & Meals', iconName: 'moon', sortOrder: 6 },
] as const;

/**
 * 22 authentic supplications drawn from classical *Hisnul Muslim* (Compiler: Sheikh Sa'eed al-Qahtani).
 */
export const DUAS_SEED: readonly DuaItemSeed[] = [
  // Morning Azkar (4)
  {
    id: 'm-1',
    categoryId: 'morning',
    sortOrder: 1,
    titleId: 'Sayyidul Istighfar',
    titleEn: 'Master Supplication for Forgiveness',
    textArabic: 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    transliteration: "Allahumma anta Rabbi la ilaha illa anta, khalaqtani wa ana 'abduka, wa ana 'ala 'ahdika wa wa'dika ma istata'tu, a'udhu bika min sharri ma sana'tu, abu'u laka bini'matika 'alayya, wa abu'u bidhanbi faghfir li fa innahu la yaghfirudh-dhunuba illa anta.",
    translationId: 'Ya Allah, Engkau adalah Tuhanku, tidak ada ilah yang berhak disembah kecuali Engkau. Engkau menciptakanku dan aku adalah hamba-Mu. Aku berlindung kepada-Mu dari keburukan yang kuperbuat. Aku mengakui nikmat-Mu dan dosaku, maka ampunilah aku, karena tidak ada yang mengampuni dosa selain Engkau.',
    translationEn: 'O Allah, You are my Lord; none has the right to be worshipped except You. You created me and I am Your servant. I seek refuge in You from the evil of what I have done. I acknowledge Your favor and my sin, so forgive me, for none forgives sins except You.',
    referenceSource: 'HR. Al-Bukhari 6306',
    repeatTarget: 1,
  },
  {
    id: 'm-2',
    categoryId: 'morning',
    sortOrder: 2,
    titleId: 'Dzikir Memasuki Pagi',
    titleEn: 'Entering the Morning',
    textArabic: 'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    transliteration: "Asbahna wa asbahal-mulku lillah, walhamdulillahi, la ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa huwa 'ala kulli shay'in qadir.",
    translationId: 'Kami memasuki pagi dan kerajaan milik Allah. Segala puji bagi Allah. Tidak ada sesembahan yang berhak disembah selain Allah semata, tiada sekutu bagi-Nya. Milik-Nya segala kerajaan dan pujian, dan Dia Mahakuasa atas segala sesuatu.',
    translationEn: 'We have reached the morning and all sovereignty belongs to Allah, and all praise is for Allah. None has the right to be worshipped except Allah alone, without partner. To Him belongs all dominion and praise, and He is over all things capable.',
    referenceSource: 'HR. Muslim 2723',
    repeatTarget: 1,
  },
  {
    id: 'm-3',
    categoryId: 'morning',
    sortOrder: 3,
    titleId: 'Memohon Ilmu, Rezeki & Amal',
    titleEn: 'Asking for Beneficial Knowledge',
    textArabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا',
    transliteration: "Allahumma inni as'aluka 'ilman nafi'an, wa rizqan tayyiban, wa 'amalan mutaqabbalan.",
    translationId: 'Ya Allah, sesungguhnya aku memohon kepada-Mu ilmu yang bermanfaat, rezeki yang baik, dan amal yang diterima.',
    translationEn: 'O Allah, I ask You for beneficial knowledge, wholesome provision, and accepted deeds.',
    referenceSource: 'HR. Ibn Majah 925',
    repeatTarget: 1,
  },
  {
    id: 'm-4',
    categoryId: 'morning',
    sortOrder: 4,
    titleId: 'Tasbih & Tahmid Pagi',
    titleEn: 'Glorification and Praise',
    textArabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    transliteration: 'Subhanallahi wa bihamdihi.',
    translationId: 'Mahasuci Allah dan segala puji bagi-Nya.',
    translationEn: 'Glory be to Allah and praise be to Him.',
    referenceSource: 'HR. Muslim 2692',
    repeatTarget: 33,
  },

  // Evening Azkar (4)
  {
    id: 'e-1',
    categoryId: 'evening',
    sortOrder: 1,
    titleId: 'Dzikir Memasuki Petang',
    titleEn: 'Entering the Evening',
    textArabic: 'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    transliteration: "Amsayna wa amsal-mulku lillah, walhamdulillahi, la ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu wa huwa 'ala kulli shay'in qadir.",
    translationId: 'Kami memasuki waktu petang dan kerajaan milik Allah. Segala puji bagi Allah. Tiada ilah yang berhak disembah selain Allah semata, tiada sekutu bagi-Nya.',
    translationEn: 'We have reached the evening and all sovereignty belongs to Allah, and all praise is for Allah. None deserves worship except Allah alone, with no partner.',
    referenceSource: 'HR. Muslim 2723',
    repeatTarget: 1,
  },
  {
    id: 'e-2',
    categoryId: 'evening',
    sortOrder: 2,
    titleId: 'Memohon Kebaikan & Perlindungan',
    titleEn: 'Seeking Protection at Evening',
    textArabic: 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',
    transliteration: "Bismillahilladhi la yadurru ma'asmihi shay'un fil-ardi wa la fis-sama'i wa huwas-sami'ul-'alim.",
    translationId: 'Dengan nama Allah yang bersama nama-Nya tidak ada sesuatu pun yang dapat membahayakan di bumi maupun di langit. Dia Maha Mendengar lagi Maha Mengetahui.',
    translationEn: 'In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, the All-Knowing.',
    referenceSource: 'HR. Abu Dawud 5088',
    repeatTarget: 3,
  },
  {
    id: 'e-3',
    categoryId: 'evening',
    sortOrder: 3,
    titleId: 'Cukup Allah Sebagai Penolong',
    titleEn: 'Allah Is Sufficient for Me',
    textArabic: 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ، عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',
    transliteration: "Hasbiyallahu la ilaha illa huwa, 'alayhi tawakkaltu wa huwa rabbul-'arshil-'azim.",
    translationId: 'Cukuplah Allah bagiku, tidak ada tuhan selain Dia. Hanya kepada-Nya aku bertawakal, dan Dia adalah Tuhan yang memiliki Arsy yang agung.',
    translationEn: 'Sufficient for me is Allah; there is no deity except Him. On Him I have relied, and He is the Lord of the Great Throne.',
    referenceSource: 'QS. At-Taubah: 129',
    repeatTarget: 7,
  },
  {
    id: 'e-4',
    categoryId: 'evening',
    sortOrder: 4,
    titleId: 'Rida Beragama Islam',
    titleEn: 'Contentment with Allah',
    textArabic: 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ نَبِيًّا',
    transliteration: 'Raditu billahi rabban, wa bil-islami dinan, wa bi-Muhammadin sallallahu alayhi wa sallama nabiyyan.',
    translationId: 'Aku rida Allah sebagai Rabb, Islam sebagai agama, dan Muhammad ﷺ sebagai nabi.',
    translationEn: 'I am pleased with Allah as Lord, Islam as religion, and Muhammad (peace be upon him) as Prophet.',
    referenceSource: 'HR. Ahmad 18967',
    repeatTarget: 3,
  },

  // Prayer & Mosque (4)
  {
    id: 'p-1',
    categoryId: 'prayer',
    sortOrder: 1,
    titleId: 'Doa Masuk Masjid',
    titleEn: 'Entering the Mosque',
    textArabic: 'اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ',
    transliteration: 'Allahummaftah li abwaba rahmatik.',
    translationId: 'Ya Allah, bukakanlah bagiku pintu-pintu rahmat-Mu.',
    translationEn: 'O Allah, open for me the gates of Your mercy.',
    referenceSource: 'HR. Muslim 713',
    repeatTarget: 1,
  },
  {
    id: 'p-2',
    categoryId: 'prayer',
    sortOrder: 2,
    titleId: 'Doa Keluar Masjid',
    titleEn: 'Leaving the Mosque',
    textArabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ',
    transliteration: "Allahumma inni as'aluka min fadlik.",
    translationId: 'Ya Allah, sesungguhnya aku memohon karunia-Mu.',
    translationEn: 'O Allah, I ask You from Your bounty.',
    referenceSource: 'HR. Muslim 713',
    repeatTarget: 1,
  },
  {
    id: 'p-3',
    categoryId: 'prayer',
    sortOrder: 3,
    titleId: 'Dzikir Setelah Salam',
    titleEn: 'After Concluding Prayer',
    textArabic: 'أَسْتَغْفِرُ اللَّهَ (ثَلَاثًا) اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
    transliteration: 'Astaghfirullah (3x). Allahumma antas-salamu wa minkas-salam, tabarakta ya dhal-jalali wal-ikram.',
    translationId: 'Aku memohon ampun kepada Allah (3x). Ya Allah, Engkau Maha Sejahtera dan dari-Mu keselamatan; Mahasuci Engkau wahai Pemilik keagungan dan kemuliaan.',
    translationEn: 'I seek forgiveness from Allah (3x). O Allah, You are Peace and from You comes peace; blessed are You, O Possessor of majesty and honor.',
    referenceSource: 'HR. Muslim 591',
    repeatTarget: 1,
  },
  {
    id: 'p-4',
    categoryId: 'prayer',
    sortOrder: 4,
    titleId: 'Doa Setelah Adzan',
    titleEn: 'After the Adhan',
    textArabic: 'اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ، وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ',
    transliteration: "Allahumma rabba hadhihid-da'watit-tammah, was-salatil-qa'imah, ati Muhammadanil-wasilata wal-fadilah, wab'athhu maqaman mahmudanil-ladhi wa'adtah.",
    translationId: 'Ya Allah, Tuhan seruan yang sempurna ini dan shalat yang akan didirikan, berikanlah kepada Nabi Muhammad al-wasilah dan keutamaan, serta bangkitkanlah beliau di tempat terpuji yang telah Engkau janjikan.',
    translationEn: 'O Allah, Lord of this complete call and established prayer, grant Muhammad the station of intercession and virtue, and raise him to the praised position You promised him.',
    referenceSource: 'HR. Al-Bukhari 614',
    repeatTarget: 1,
  },

  // Travel (3)
  {
    id: 't-1',
    categoryId: 'travel',
    sortOrder: 1,
    titleId: 'Doa Bepergian / Naik Kendaraan',
    titleEn: 'Supplication for Traveling',
    textArabic: 'سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنْقَلِبُونَ',
    transliteration: 'Subhanalladhi sakhkhara lana hadha wa ma kunna lahu muqrinin, wa inna ila rabbina lamunqalibun.',
    translationId: 'Mahasuci Tuhan yang telah menundukkan kendaraan ini bagi kami, padahal kami tidak mampu menguasainya. Dan sesungguhnya hanya kepada Tuhan kamilah kami akan kembali.',
    translationEn: 'Glory be to Him who has subjected this to us, and we could never have done it on our own. And indeed, to our Lord we will surely return.',
    referenceSource: 'QS. Az-Zukhruf: 13–14',
    repeatTarget: 1,
  },
  {
    id: 't-2',
    categoryId: 'travel',
    sortOrder: 2,
    titleId: 'Doa Keluar Rumah',
    titleEn: 'Leaving Home',
    textArabic: 'بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    transliteration: 'Bismillahi, tawakkaltu alallah, wa la hawla wa la quwwata illa billah.',
    translationId: 'Dengan nama Allah, aku bertawakal kepada Allah. Tidak ada daya dan upaya kecuali dengan pertolongan Allah.',
    translationEn: 'In the name of Allah, I place my trust in Allah, and there is no power nor strength except through Allah.',
    referenceSource: 'HR. Abu Dawud 5095',
    repeatTarget: 1,
  },
  {
    id: 't-3',
    categoryId: 'travel',
    sortOrder: 3,
    titleId: 'Doa Masuk Kota / Tempat Baru',
    titleEn: 'Entering a New Town',
    textArabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ خَيْرَهَا وَخَيْرَ أَهْلِهَا وَخَيْرَ مَا فِيهَا، وَأَعُوذُ بِكَ مِنْ شَرِّهَا وَشَرِّ أَهْلِهَا وَشَرِّ مَا فِيهَا',
    transliteration: "Allahumma inni as'aluka khayraha wa khayra ahliha wa khayra ma fiha, wa a'udhu bika min sharriha wa sharri ahliha wa sharri ma fiha.",
    translationId: 'Ya Allah, aku memohon kepada-Mu kebaikan tempat ini, kebaikan penduduknya, dan kebaikan yang ada di dalamnya. Aku berlindung kepada-Mu dari keburukannya.',
    translationEn: 'O Allah, I ask You for the good of this place, the good of its people, and the good within it, and I seek refuge in You from its harm.',
    referenceSource: 'HR. An-Nasa\'i (Hisnul Muslim)',
    repeatTarget: 1,
  },

  // Daily Life (4)
  {
    id: 'd-1',
    categoryId: 'daily',
    sortOrder: 1,
    titleId: 'Doa Kebaikan Dunia & Akhirat',
    titleEn: 'Goodness in Both Worlds',
    textArabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    transliteration: "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar.",
    translationId: 'Ya Tuhan kami, berilah kami kebaikan di dunia dan kebaikan di akhirat, serta lindungilah kami dari azab neraka.',
    translationEn: 'Our Lord, grant us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.',
    referenceSource: 'QS. Al-Baqarah: 201',
    repeatTarget: 1,
  },
  {
    id: 'd-2',
    categoryId: 'daily',
    sortOrder: 2,
    titleId: 'Doa Kemudahan Urusan',
    titleEn: 'Asking for Ease',
    textArabic: 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا، وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا',
    transliteration: "Allahumma la sahla illa ma ja'altahu sahlan, wa anta taj'alul-hazna idha shi'ta sahlan.",
    translationId: 'Ya Allah, tidak ada kemudahan kecuali yang Engkau jadikan mudah. Dan Engkau menjadikan kesulitan, bila Engkau kehendaki, menjadi mudah.',
    translationEn: 'O Allah, there is no ease except in what You have made easy, and You make hardship easy whenever You will.',
    referenceSource: 'HR. Ibn Hibban 974',
    repeatTarget: 1,
  },
  {
    id: 'd-3',
    categoryId: 'daily',
    sortOrder: 3,
    titleId: 'Doa untuk Kedua Orang Tua',
    titleEn: 'Supplication for Parents',
    textArabic: 'رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    transliteration: 'Rabbir-hamhuma kama rabbayani saghira.',
    translationId: 'Ya Tuhanku, sayangilah kedua orang tuaku sebagaimana mereka telah mendidikku sewaktu kecil.',
    translationEn: 'My Lord, have mercy upon them as they raised me when I was small.',
    referenceSource: 'QS. Al-Isra: 24',
    repeatTarget: 1,
  },
  {
    id: 'd-4',
    categoryId: 'daily',
    sortOrder: 4,
    titleId: 'Doa Keteguhan Hati',
    titleEn: 'Steadfastness of the Heart',
    textArabic: 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ',
    transliteration: "Ya muqallibal-qulubi thabbit qalbi 'ala dinik.",
    translationId: 'Wahai Zat Yang Membolak-balikkan hati, teguhkanlah hatiku di atas agama-Mu.',
    translationEn: 'O Turner of hearts, keep my heart firm upon Your religion.',
    referenceSource: 'HR. At-Tirmidzi 2140',
    repeatTarget: 3,
  },

  // Sleep & Meals (3)
  {
    id: 'sf-1',
    categoryId: 'sleep_food',
    sortOrder: 1,
    titleId: 'Doa Sebelum Tidur',
    titleEn: 'Before Sleeping',
    textArabic: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    transliteration: 'Bismika Allahumma amutu wa ahya.',
    translationId: 'Dengan nama-Mu ya Allah, aku mati (tidur) dan aku hidup (bangun).',
    translationEn: 'In Your name, O Allah, I die (sleep) and I live (wake).',
    referenceSource: 'HR. Al-Bukhari 6324',
    repeatTarget: 1,
  },
  {
    id: 'sf-2',
    categoryId: 'sleep_food',
    sortOrder: 2,
    titleId: 'Doa Sebelum Makan',
    titleEn: 'Before Eating',
    textArabic: 'بِسْمِ اللَّهِ',
    transliteration: 'Bismillah.',
    translationId: 'Dengan menyebut nama Allah. (Jika lupa di awal: Bismillahi fi awwalihi wa akhirih.)',
    translationEn: 'In the name of Allah. (If forgotten at first: Bismillahi fi awwalihi wa akhirih.)',
    referenceSource: 'HR. Abu Dawud 3767',
    repeatTarget: 1,
  },
  {
    id: 'sf-3',
    categoryId: 'sleep_food',
    sortOrder: 3,
    titleId: 'Doa Sesudah Makan',
    titleEn: 'After Eating',
    textArabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ',
    transliteration: "Alhamdulillahilladhi at'amani hadha wa razaqanihi min ghayri hawlin minni wa la quwwatin.",
    translationId: 'Segala puji bagi Allah yang telah memberiku makanan ini dan merezekikannya kepadaku tanpa daya dan upaya dariku.',
    translationEn: 'All praise is for Allah who fed me this and provided it for me without any might or power on my part.',
    referenceSource: 'HR. At-Tirmidzi 3458',
    repeatTarget: 1,
  },
] as const;
