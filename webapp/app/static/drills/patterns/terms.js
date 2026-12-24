// Arabic grammar terms for the "Grammar terms" drill, in the order they unlock: the ones you meet first come first.
// ar: the term, fully vowelled. name: how English-language textbooks write it. en: a short meaning (unique; it's the
// answer). explain: one or two lines shown in the intro and after answering. group: distractors come from the same
// group first, so the wrong choices are near misses.
window.TERMS = [
 // --- word types and building blocks
 { id: "fi3l", group: "words", ar: "فِعْل", name: "fiʿl", en: "verb", explain: "Also the word used for the three letters ف ع ل that patterns are written with." },
 { id: "ism", group: "words", ar: "اِسْم", name: "ism", en: "noun", explain: "Covers nouns, adjectives, participles and masdars: anything that isn't a verb or a particle." },
 { id: "harf", group: "words", ar: "حَرْف", name: "ḥarf", en: "particle / letter", explain: "A letter of the alphabet, or a small word like فِي, مِن, لِـ (plural حُروف)." },
 { id: "jidr", group: "words", ar: "جِذْر", name: "jidhr / gizr", en: "root", explain: "The (usually three) consonants a family of words is built on: ك ت ب." },
 { id: "wazn", group: "words", ar: "وَزْن", name: "wazn", en: "pattern (wazn)", explain: "The template of vowels and extra letters a root is poured into, written with ف ع ل: مَفْعَل." },
 { id: "masdar", group: "derived", ar: "مَصْدَر", name: "maṣdar", en: "verbal noun", explain: "The noun naming the action of a verb, like English \"-ing\": كِتابة \"writing\", تَدْريس \"teaching\". Literally \"source\"." },
 // --- tense
 { id: "madi", group: "tense", ar: "ماضِي", name: "māḍī", en: "past tense (perfect)", explain: "The past form, also the dictionary form of a verb: كَتَب." },
 { id: "mudari3", group: "tense", ar: "مُضارِع", name: "muḍāriʿ", en: "present tense (imperfect)", explain: "The present form with the person prefixes: يِكْتِب. Egyptian adds بِـ for habits and ongoing actions." },
 { id: "amr", group: "tense", ar: "أَمْر", name: "amr", en: "imperative", explain: "The command form: اِكْتِب \"write!\". Also means \"order, matter\"." },
 // --- gender and number
 { id: "mudakkar", group: "gender", ar: "مُذَكَّر", name: "mudhakkar", en: "masculine", explain: "Most nouns without ة: كِتاب, بيت." },
 { id: "mu2annath", group: "gender", ar: "مُؤَنَّث", name: "muʾannath", en: "feminine", explain: "Most nouns ending in ة, plus some others like شَمْس." },
 { id: "mufrad", group: "number", ar: "مُفْرَد", name: "mufrad", en: "singular", explain: "One: كِتاب." },
 { id: "muthanna", group: "number", ar: "مُثَنّى", name: "muthannā", en: "dual", explain: "Two of something, with the ending ـين in Egyptian: كِتابين \"two books\"." },
 { id: "jam3", group: "number", ar: "جَمْع", name: "jamʿ", en: "plural", explain: "Three or more: كُتُب." },
 { id: "taa-marbuta", group: "letters", ar: "تاء مَرْبوطَة", name: "tāʾ marbūṭa", en: "the letter ة", explain: "The \"tied t\" ending, usually feminine. Said as ـة (a/e) alone, but ـت before a suffix or in an iḍāfa: عَرَبِيِّتي." },
 // --- participles and derived nouns
 { id: "ism-fa3il", group: "derived", ar: "اِسْم فاعِل", name: "ism fāʿil", en: "active participle", explain: "The doer or someone in a state: كاتِب \"writer\", عارِف \"knowing\". Pattern فاعِل for Form I." },
 { id: "ism-maf3ul", group: "derived", ar: "اِسْم مَفْعول", name: "ism mafʿūl", en: "passive participle", explain: "What the action was done to: مَكْتوب \"written\". Pattern مَفْعول for Form I." },
 { id: "sifa", group: "words", ar: "صِفَة", name: "ṣifa", en: "adjective", explain: "A describing word: كِبير, جَميل. It follows its noun and agrees with it." },
 { id: "ism-makan", group: "derived", ar: "اِسْم مَكان", name: "ism makān", en: "noun of place", explain: "Where the action happens: مَكْتَب \"office\", مَطْبَخ \"kitchen\". Patterns مَفْعَل / مَفْعِل / مَفْعَلة." },
 { id: "ism-tafdil", group: "derived", ar: "اِسْم تَفْضيل", name: "ism tafḍīl", en: "comparative / superlative", explain: "\"Bigger, biggest\": أَكْبَر, أَحْسَن. Pattern أَفْعَل." },
 { id: "ism-ala", group: "derived", ar: "اِسْم آلَة", name: "ism āla", en: "noun of instrument", explain: "The tool for the action: مُفْتاح \"key\", مَكَنَة \"machine\". Patterns مِفْعال, مِفْعَل, فَعّالة." },
 // --- plurals
 { id: "jam3-taksir", group: "plural", ar: "جَمْع تَكْسير", name: "jamʿ taksīr", en: "broken plural", explain: "A plural made by changing the vowels inside the word: كِتاب → كُتُب, بيت → بُيوت. Literally \"breaking plural\"." },
 { id: "jam3-mudakkar-salim", group: "plural", ar: "جَمْع مُذَكَّر سالِم", name: "jamʿ mudhakkar sālim", en: "sound masculine plural", explain: "The plural ending ـين: مُدَرِّسين. \"Sound\" because the word itself doesn't change." },
 { id: "jam3-mu2annath-salim", group: "plural", ar: "جَمْع مُؤَنَّث سالِم", name: "jamʿ muʾannath sālim", en: "sound feminine plural", explain: "The plural ending ـات: مُدَرِّسات, عَرَبِيّات." },
 // --- sentence parts
 { id: "damir", group: "sentence", ar: "ضَمير", name: "ḍamīr", en: "pronoun", explain: "أَنا, إِنْتَ, هُوَّ… or an attached ending like ـي, ـك, ـه." },
 { id: "idafa", group: "sentence", ar: "إِضافَة", name: "iḍāfa", en: "possessive construct (X of Y)", explain: "Two nouns side by side meaning \"X of Y\": بيت أَحْمَد \"Ahmad's house\", كوبّايِة شاي \"a cup of tea\". Only the last one can take ال." },
 { id: "ma3rifa", group: "sentence", ar: "مَعْرِفَة", name: "maʿrifa", en: "definite", explain: "A definite noun: with ال, a name, a pronoun, or owned (كِتابي)." },
 { id: "nakira", group: "sentence", ar: "نَكِرَة", name: "nakira", en: "indefinite", explain: "Without ال: كِتاب \"a book\". Egyptian has no word for \"a\"." },
 { id: "fa3il", group: "sentence", ar: "فاعِل", name: "fāʿil", en: "subject (the doer)", explain: "Who does the action in a verbal sentence. Also the active participle's pattern." },
 { id: "maf3ul-bih", group: "sentence", ar: "مَفْعول بِه", name: "mafʿūl bihi", en: "direct object", explain: "What the action is done to: in شِرِبْت الشّاي, الشّاي is the object." },
 { id: "mubtada2", group: "sentence", ar: "مُبْتَدَأ", name: "mubtadaʾ", en: "topic (start of a nominal sentence)", explain: "What a sentence without a verb is about: البيت in البيت كِبير." },
 { id: "khabar", group: "sentence", ar: "خَبَر", name: "khabar", en: "predicate (what is said about the topic)", explain: "كِبير in البيت كِبير. Also means \"news\"." },
 { id: "jumla-ismiyya", group: "sentence", ar: "جُمْلَة اِسْمِيَّة", name: "jumla ismiyya", en: "nominal sentence", explain: "A sentence without a verb, \"to be\" understood: أَنا تَعْبان \"I'm tired\"." },
 { id: "jumla-fi3liyya", group: "sentence", ar: "جُمْلَة فِعْلِيَّة", name: "jumla fiʿliyya", en: "verbal sentence", explain: "A sentence built on a verb: رُحْت الشُّغْل." },
 { id: "mabni-majhul", group: "sentence", ar: "مَبْني لِلْمَجْهول", name: "mabnī lil-majhūl", en: "passive voice", explain: "\"Built for the unknown\": the doer isn't said. Egyptian uses اِتْـ: اِتْكَتَب \"it was written\"." },
 // --- vowel marks
 { id: "haraka", group: "marks", ar: "حَرَكَة", name: "ḥaraka", en: "short vowel mark", explain: "A diacritic for a short vowel: فَتْحة, ضَمّة, كَسْرة (plural حَرَكات)." },
 { id: "fatha", group: "marks", ar: "فَتْحَة", name: "fatḥa", en: "the a-mark ـَ", explain: "A short a (or e), written above: كَ." },
 { id: "damma", group: "marks", ar: "ضَمَّة", name: "ḍamma", en: "the u-mark ـُ", explain: "A short u (or o), written above: كُ." },
 { id: "kasra", group: "marks", ar: "كَسْرَة", name: "kasra", en: "the i-mark ـِ", explain: "A short i (or e), written below: كِ." },
 { id: "sukun", group: "marks", ar: "سُكون", name: "sukūn", en: "no-vowel mark ـْ", explain: "The little circle: the letter has no vowel after it: مَكْتَب." },
 { id: "shadda", group: "marks", ar: "شَدَّة", name: "shadda", en: "doubling mark ـّ", explain: "The letter is said twice as long: دَرَّس. The mark of Form II." },
 { id: "tanwin", group: "marks", ar: "تَنْوين", name: "tanwīn", en: "the -an/-un/-in ending", explain: "Doubled vowel marks for an indefinite ending, ـًا ـٌ ـٍ. In Egyptian mostly in set phrases: شُكْرًا, أَبَدًا." },
 // --- verb root types
 { id: "sahih", group: "verbtype", ar: "صَحيح", name: "ṣaḥīḥ", en: "sound (regular) root", explain: "No و, ي or hamza among the root letters, and no doubled letter: كَتَب." },
 { id: "ajwaf", group: "verbtype", ar: "أَجْوَف", name: "ajwaf", en: "hollow root (و/ي in the middle)", explain: "Literally \"hollow\": the middle و or ي turns into ا: شاف (ش و ف), باع (ب ي ع)." },
 { id: "naqis", group: "verbtype", ar: "ناقِص", name: "nāqiṣ", en: "defective root (و/ي at the end)", explain: "Literally \"lacking\": نِسي (ن س ي), مِشي (م ش ي)." },
 { id: "mithal", group: "verbtype", ar: "مِثال", name: "mithāl", en: "assimilated root (و at the start)", explain: "وِصِل (و ص ل), وِقِف (و ق ف)." },
 { id: "mudaa3af", group: "verbtype", ar: "مُضَعَّف", name: "muḍaʿʿaf", en: "doubled root (same 2nd and 3rd letter)", explain: "حَبّ (ح ب ب), رَدّ (ر د د)." },
];
