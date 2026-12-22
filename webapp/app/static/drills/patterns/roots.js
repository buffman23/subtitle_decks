// Root families for the matching drill: a root, and Egyptian words built on it, each fully vowelled with its English
// meaning and the فعل pattern it follows (written as in patterns.js, so the two drills point at the same patterns).
// English meanings within one root must be unambiguous: verbs start with "to".
window.ROOTS = [
 { id: "ktb", root: "ك ت ب", words: [
  { ar: "كَتَب", en: "to write", pattern: "فَعَل" },
  { ar: "كِتاب", en: "book", pattern: "فِعال" },
  { ar: "كاتِب", en: "writer", pattern: "فاعِل" },
  { ar: "مَكْتَب", en: "office / desk", pattern: "مَفْعَل" },
  { ar: "مَكْتَبَة", en: "library / bookshop", pattern: "مَفْعَلة" },
  { ar: "مَكْتوب", en: "written; a letter", pattern: "مَفْعُول" } ] },
 { id: "drs", root: "د ر س", words: [
  { ar: "دَرَس", en: "to study", pattern: "فَعَل" },
  { ar: "دَرَّس", en: "to teach (a subject)", pattern: "فَعَّل" },
  { ar: "دَرْس", en: "lesson", pattern: "فَعْل" },
  { ar: "مَدْرَسَة", en: "school", pattern: "مَفْعَلة" },
  { ar: "مُدَرِّس", en: "teacher", pattern: "مُفَعِّل" } ] },
 { id: "3lm", root: "ع ل م", words: [
  { ar: "عِلْم", en: "science / knowledge", pattern: "فِعْل" },
  { ar: "عَلِّم", en: "to teach (someone)", pattern: "فَعَّل" },
  { ar: "اِتْعَلِّم", en: "to learn", pattern: "اِتْفَعَّل" },
  { ar: "مُعَلِّم", en: "teacher; master (of a craft)", pattern: "مُفَعِّل" },
  { ar: "مَعْلومَة", en: "a piece of information", pattern: "مَفْعُولة" } ] },
 { id: "tbkh", root: "ط ب خ", words: [
  { ar: "طَبَخ", en: "to cook", pattern: "فَعَل" },
  { ar: "طَبّاخ", en: "a cook / chef", pattern: "فَعّال" },
  { ar: "مَطْبَخ", en: "kitchen", pattern: "مَفْعَل" },
  { ar: "طَبْخَة", en: "a cooked meal", pattern: "فَعْلة" } ] },
 { id: "fth", root: "ف ت ح", words: [
  { ar: "فَتَح", en: "to open", pattern: "فَعَل" },
  { ar: "مُفْتاح", en: "key; switch", pattern: "مِفْعال" },
  { ar: "مَفْتوح", en: "open (adjective)", pattern: "مَفْعُول" },
  { ar: "اِتْفَتَح", en: "to be opened", pattern: "اِتْفَعَل" },
  { ar: "فاتِح", en: "light (of a colour)", pattern: "فاعِل" } ] },
 { id: "ghsl", root: "غ س ل", words: [
  { ar: "غَسَل", en: "to wash", pattern: "فَعَل" },
  { ar: "غَسّالَة", en: "washing machine", pattern: "فَعّالة" },
  { ar: "غَسيل", en: "laundry / washing", pattern: "فَعِيل" },
  { ar: "مَغْسول", en: "washed", pattern: "مَفْعُول" } ] },
 { id: "l3b", root: "ل ع ب", words: [
  { ar: "لِعِب", en: "to play", pattern: "فِعِل" },
  { ar: "لِعْبَة", en: "toy / game", pattern: "فِعْلة" },
  { ar: "لاعِب", en: "player", pattern: "فاعِل" },
  { ar: "مَلْعَب", en: "stadium / pitch", pattern: "مَفْعَل" } ] },
 { id: "shghl", root: "ش غ ل", words: [
  { ar: "اِشْتَغَل", en: "to work", pattern: "اِفْتَعَل" },
  { ar: "شُغْل", en: "work / job", pattern: "فُعْل" },
  { ar: "شَغَّل", en: "to turn on; to employ", pattern: "فَعَّل" },
  { ar: "شَغّال", en: "working / switched on", pattern: "فَعّال" },
  { ar: "مَشْغول", en: "busy", pattern: "مَفْعُول" } ] },
 { id: "3rf", root: "ع ر ف", words: [
  { ar: "عِرِف", en: "to know", pattern: "فِعِل" },
  { ar: "عارِف", en: "knowing (I know)", pattern: "فاعِل" },
  { ar: "اِتْعَرَّف", en: "to get to know (someone)", pattern: "اِتْفَعَّل" },
  { ar: "مَعْروف", en: "well-known; a favour", pattern: "مَفْعُول" },
  { ar: "مَعْرِفَة", en: "acquaintance / knowledge", pattern: "مَفْعِلة" } ] },
 { id: "fhm", root: "ف ه م", words: [
  { ar: "فِهِم", en: "to understand", pattern: "فِعِل" },
  { ar: "فَهِّم", en: "to explain to / make understand", pattern: "فَعَّل" },
  { ar: "اِتْفاهِم", en: "to reach an understanding", pattern: "اِتْفاعِل" },
  { ar: "مَفْهوم", en: "understood; a concept", pattern: "مَفْعُول" },
  { ar: "فَهْم", en: "understanding (noun)", pattern: "فَعْل" } ] },
 { id: "qbl", root: "ق ب ل", words: [
  { ar: "قابِل", en: "to meet", pattern: "فاعِل" },
  { ar: "اِتْقابِل", en: "to meet each other", pattern: "اِتْفاعِل" },
  { ar: "مُقابْلَة", en: "meeting / interview", pattern: "مُفاعَلة" },
  { ar: "قَبْل", en: "before", pattern: "فَعْل" },
  { ar: "مُسْتَقْبَل", en: "future", pattern: "مُسْتَفْعَل" } ] },
 { id: "gml", root: "ج م ل", words: [
  { ar: "جَميل", en: "beautiful", pattern: "فَعِيل" },
  { ar: "جَمال", en: "beauty", pattern: "فَعال" },
  { ar: "أَجْمَل", en: "more beautiful", pattern: "أَفْعَل" },
  { ar: "جُمْلَة", en: "sentence", pattern: "فُعْلة" } ] },
 { id: "kbr", root: "ك ب ر", words: [
  { ar: "كِبير", en: "big; old", pattern: "فِعِيل" },
  { ar: "كِبِر", en: "to grow up / get older", pattern: "فِعِل" },
  { ar: "كَبَّر", en: "to enlarge / turn up", pattern: "فَعَّل" },
  { ar: "أَكْبَر", en: "bigger; older", pattern: "أَفْعَل" } ] },
 { id: "khrg", root: "خ ر ج", words: [
  { ar: "خَرَج", en: "to go out", pattern: "فَعَل" },
  { ar: "خُروج", en: "going out", pattern: "فُعُول" },
  { ar: "اِتْخَرَّج", en: "to graduate", pattern: "اِتْفَعَّل" },
  { ar: "تَخَرُّج", en: "graduation", pattern: "تَفَعُّل" },
  { ar: "مَخْرَج", en: "exit", pattern: "مَفْعَل" } ] },
 { id: "ndf", root: "ن ظ ف", note: "Egyptian says ض for this root's ظ.", words: [
  { ar: "نِضيف", en: "clean", pattern: "فِعِيل" },
  { ar: "نَضَّف", en: "to clean", pattern: "فَعَّل" },
  { ar: "نَضافَة", en: "cleanliness", pattern: "فَعالة" },
  { ar: "تَنْضيف", en: "cleaning", pattern: "تَفْعِيل" } ] },
 { id: "hdr", root: "ح ض ر", words: [
  { ar: "حَضَر", en: "to attend", pattern: "فَعَل" },
  { ar: "حَضَّر", en: "to prepare", pattern: "فَعَّل" },
  { ar: "حاضِر", en: "present; \"sure, right away\"", pattern: "فاعِل" },
  { ar: "مُحاضْرَة", en: "lecture", pattern: "مُفاعَلة" } ] },
 { id: "s3d", root: "س ع د", words: [
  { ar: "سَعيد", en: "happy", pattern: "فَعِيل" },
  { ar: "سَعادَة", en: "happiness", pattern: "فَعالة" },
  { ar: "ساعِد", en: "to help", pattern: "فاعِل" },
  { ar: "مُساعِد", en: "assistant", pattern: "مُفاعِل" },
  { ar: "مُساعْدَة", en: "help (noun)", pattern: "مُفاعَلة" } ] },
 { id: "sn3", root: "ص ن ع", words: [
  { ar: "صَنَع", en: "to make / manufacture", pattern: "فَعَل" },
  { ar: "صِناعَة", en: "industry", pattern: "فِعالة" },
  { ar: "مَصْنَع", en: "factory", pattern: "مَفْعَل" },
  { ar: "مَصْنوع", en: "made (of)", pattern: "مَفْعُول" } ] },
 { id: "zr3", root: "ز ر ع", words: [
  { ar: "زَرَع", en: "to plant", pattern: "فَعَل" },
  { ar: "زِراعَة", en: "farming / agriculture", pattern: "فِعالة" },
  { ar: "مَزْرَعَة", en: "farm", pattern: "مَفْعَلة" },
  { ar: "مَزْروع", en: "planted", pattern: "مَفْعُول" } ] },
 { id: "khdm", root: "خ د م", words: [
  { ar: "خَدَم", en: "to serve", pattern: "فَعَل" },
  { ar: "خِدْمَة", en: "service; a favour", pattern: "فِعْلة" },
  { ar: "اِسْتَخْدِم", en: "to use", pattern: "اِسْتَفْعِل" },
  { ar: "اِسْتِخْدام", en: "use (noun)", pattern: "اِسْتِفْعال" },
  { ar: "خَدّام", en: "servant", pattern: "فَعّال" } ] },
 { id: "3ml", root: "ع م ل", words: [
  { ar: "عِمِل", en: "to do / make", pattern: "فِعِل" },
  { ar: "عَمَل", en: "work; a deed", pattern: "فَعَل" },
  { ar: "اِسْتَعْمِل", en: "to use (a tool)", pattern: "اِسْتَفْعِل" },
  { ar: "عامِل", en: "worker", pattern: "فاعِل" },
  { ar: "مَعْمَل", en: "laboratory", pattern: "مَفْعَل" } ] },
 { id: "rwh", root: "ر و ح", note: "A hollow root: its و disappears or turns into ا in many words.", words: [
  { ar: "رَاح", en: "to go", pattern: "فَعَل" },
  { ar: "رَوَّح", en: "to go home", pattern: "فَعَّل" },
  { ar: "اِرْتاح", en: "to rest / relax", pattern: "اِفْتَعَل" },
  { ar: "مِرْتاح", en: "comfortable / rested", pattern: "مُفْتَعِل" } ] },
];
