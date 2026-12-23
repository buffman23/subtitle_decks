// The فعل patterns this drill asks about: 46 entries (13 verb forms, 33 noun and adjective patterns).
// Each entry: id, kind ("verb" or "noun"), patterns (vowelled), feminine (those patterns that are only the
// feminine of another one, like فاعِلة: optional when typing all forms), egyptian (those that are only the
// Egyptian way of saying another one, like مِفَعِّل beside مُفَعِّل: also optional), label, definition
// (may contain <b>), examples. This file is the app's own copy; nothing else is read.
window.PATTERNS = [
 {
  "id": "verb-form-i",
  "kind": "verb",
  "patterns": [
   "فَعَل",
   "فِعِل",
   "فَعِل"
  ],
  "egyptian": ["فِعِل"],
  "label": "Form I",
  "definition": "The basic verb. It carries the root's core meaning with nothing added. Its vowels aren't predictable (كَتَب, شِرِب, فِهِم), so learn the past and present together. Its verbal noun (masdar) is irregular too.",
  "examples": "كَتَب write · شِرِب drink · فِهِم understand"
 },
 {
  "id": "verb-form-ii",
  "kind": "verb",
  "patterns": [
   "فَعَّل"
  ],
  "label": "Form II",
  "definition": "A doubled middle letter. Usually <b>causative</b> (make someone do / become the Form I meaning), <b>intensive or repeated</b> action, or a verb made from a noun. Masdar: تَفْعِيل.",
  "examples": "فَهِّم make understand (← فِهِم) · كَسَّر smash · صَوَّر photograph (← صورة)"
 },
 {
  "id": "verb-form-iii",
  "kind": "verb",
  "patterns": [
   "فاعِل"
  ],
  "label": "Form III",
  "definition": "A long ا after the first letter. Doing the action <b>with or toward someone</b>, involving another person, or <b>attempting</b> it. Masdar: مُفاعَلة or فِعال.",
  "examples": "ساعِد help · قابِل meet · حاوِل try"
 },
 {
  "id": "verb-form-iv",
  "kind": "verb",
  "patterns": [
   "أَفْعَل"
  ],
  "label": "Form IV",
  "definition": "An أ prefix. <b>Causative</b>, much like Form II. It's mostly formal/MSA. Egyptian usually uses Form II or another verb instead. Masdar: إِفْعال.",
  "examples": "أَرْسَل send · أَعْلَن announce · أَنْجَز achieve"
 },
 {
  "id": "verb-form-v",
  "kind": "verb",
  "patterns": [
   "تَفَعَّل",
   "اِتْفَعَّل"
  ],
  "egyptian": ["اِتْفَعَّل"],
  "label": "Form V",
  "definition": "The <b>reflexive or passive of Form II</b>: the action happens to or within the subject. Egyptian says it with اِتْ‑ (اِتْفَعَّل). Masdar: تَفَعُّل.",
  "examples": "اِتْعَلِّم learn (← عَلِّم teach) · اِتْكَلِّم speak · اِتْغَيَّر change (oneself)"
 },
 {
  "id": "verb-form-vi",
  "kind": "verb",
  "patterns": [
   "تَفاعَل",
   "اِتْفاعِل"
  ],
  "egyptian": ["اِتْفاعِل"],
  "label": "Form VI",
  "definition": "The <b>reciprocal of Form III</b>: doing it to each other or together. It can also mean pretending. Egyptian says it with اِتْ‑ (اِتْفاعِل). Masdar: تَفاعُل.",
  "examples": "اِتْقابِل meet each other · اِتْخانِق quarrel · تَعاوَن cooperate"
 },
 {
  "id": "verb-form-vii",
  "kind": "verb",
  "patterns": [
   "اِنْفَعَل"
  ],
  "label": "Form VII",
  "definition": "An اِنْ‑ prefix. <b>Passive or resultative</b>: something happens to the subject, usually with no one doing it on purpose. In Egyptian it is often replaced by اِتْفَعَل. Masdar: اِنْفِعال.",
  "examples": "اِنْكَسَر get broken · اِنْبَسَط be pleased · اِنْقَطَع be cut off"
 },
 {
  "id": "verb-form-viii",
  "kind": "verb",
  "patterns": [
   "اِفْتَعَل"
  ],
  "label": "Form VIII",
  "definition": "A ت placed after the first root letter. <b>Reflexive / middle voice</b> (doing it for or to oneself), though many of these verbs just have their own meaning. The ت changes after some letters (اِضْطَرّ, اِزْدَحَم). Masdar: اِفْتِعال.",
  "examples": "اِشْتَرَى buy · اِنْتَظَر wait · اِحْتَرَم respect"
 },
 {
  "id": "verb-form-ix",
  "kind": "verb",
  "patterns": [
   "اِفْعَلّ"
  ],
  "label": "Form IX",
  "definition": "A doubled last letter. Almost only used for <b>turning a colour</b> or getting a physical defect. Masdar: اِفْعِلال.",
  "examples": "اِحْمَرّ turn red · اِصْفَرّ turn yellow · اِسْوَدّ turn black"
 },
 {
  "id": "verb-form-x",
  "kind": "verb",
  "patterns": [
   "اِسْتَفْعَل"
  ],
  "label": "Form X",
  "definition": "An اِسْتَ‑ prefix. <b>Seeking or asking for</b> the root idea, <b>considering something to be</b> X, or using it for yourself. Masdar: اِسْتِفْعال.",
  "examples": "اِسْتَأْذِن ask permission · اِسْتَغْرَب find strange · اِسْتَخْدِم use"
 },
 {
  "id": "verb-egyptian-passive-form-i",
  "kind": "verb",
  "patterns": [
   "اِتْفَعَل"
  ],
  "label": "Egyptian passive (اِتْ + Form I)",
  "definition": "The usual Egyptian <b>passive or reflexive of Form I</b>: <i>got X‑ed</i>. It does the job of MSA's internal passive and Form VII.",
  "examples": "اِتْكَسَر got broken · اِتْوَلَد be born · اِتْحَرَق got burnt"
 },
 {
  "id": "verb-quadriliteral",
  "kind": "verb",
  "patterns": [
   "فَعْلَل"
  ],
  "label": "Quadriliteral (فَعْلَل)",
  "definition": "A four-consonant root. These are often sound-based or a repeated pair of letters, and they behave like Form II. Masdar: فَعْلَلة.",
  "examples": "تَرْجِم translate · لَخْبَط mess up · سَيْطَر control"
 },
 {
  "id": "verb-quadriliteral-ii",
  "kind": "verb",
  "patterns": [
   "تَفَعْلَل",
   "اِتْفَعْلِل"
  ],
  "egyptian": ["اِتْفَعْلِل"],
  "label": "Quadriliteral II (اِتْفَعْلِل)",
  "definition": "The <b>reflexive or passive of فَعْلَل</b>, the same relationship as Form V to Form II.",
  "examples": "اِتْلَخْبَط get confused · اِتْرَجِم be translated"
 },
 {
  "id": "noun-active-participle",
  "kind": "noun",
  "patterns": [
   "فاعِل",
   "فاعِلة"
  ],
  "feminine": ["فاعِلة"],
  "label": "active participle",
  "definition": "The <b>doer</b>, or someone/something in a state: the active participle of a Form I verb. It works as an adjective (واضِح clear) or as a noun for whoever or whatever does it (كاتِب writer, شارِع street). Ordinal numbers (تالِت, رابِع) use this shape too.",
  "examples": "كاتِب writer (← كَتَب) · ساكِن resident · شاطِر clever"
 },
 {
  "id": "noun-passive-participle",
  "kind": "noun",
  "patterns": [
   "مَفْعُول",
   "مَفْعُولة"
  ],
  "feminine": ["مَفْعُولة"],
  "label": "passive participle",
  "definition": "Something the action has been <b>done to</b>: the passive participle of a Form I verb. It's usually an adjective for the resulting state, sometimes a noun. Verbs ending in a vowel give مَفْعِي (مَشْوِي grilled).",
  "examples": "مَفْهُوم understood (← فِهِم) · مَشْغُول busy · مَشْرُوع project"
 },
 {
  "id": "noun-form-ii-participle",
  "kind": "noun",
  "patterns": [
   "مُفَعِّل",
   "مُفَعَّل",
   "مُفَعِّلة",
   "مُفَعَّلة",
   "مِفَعِّل",
   "مِفَعَّل"
  ],
  "feminine": ["مُفَعِّلة", "مُفَعَّلة"],
  "egyptian": ["مِفَعِّل", "مِفَعَّل"],
  "label": "Form II participle",
  "definition": "From a Form II verb. With <b>kasra</b> (مُفَعِّل) it's the doer, often a job. With <b>fatha</b> (مُفَعَّل) it's what's been done to. Egyptian often says مِ‑ instead of مُ‑.",
  "examples": "مُمَرِّض nurse · مُوَظَّف employee · مُفَضَّل favourite"
 },
 {
  "id": "noun-form-iii-participle",
  "kind": "noun",
  "patterns": [
   "مُفاعِل",
   "مُفاعَل",
   "مُفاعِلة"
  ],
  "feminine": ["مُفاعِلة"],
  "label": "Form III participle",
  "definition": "From a Form III verb. With kasra it's the one doing it, often with or toward someone. With fatha it's what it's done to.",
  "examples": "مُحاسِب accountant · مُناسِب suitable · مُقابِل in exchange"
 },
 {
  "id": "noun-form-iv-participle",
  "kind": "noun",
  "patterns": [
   "مُفْعِل",
   "مُفْعَل",
   "مُفْعِلة"
  ],
  "feminine": ["مُفْعِلة"],
  "label": "Form IV participle",
  "definition": "From a Form IV verb. With kasra it's the doer, often something that <b>causes</b> a feeling (مُمْتِع fun = gives enjoyment). With fatha it's what it's done to. Hollow roots shorten it (مُرِيح, مُتاح).",
  "examples": "مُمْتِع fun · مُخِيف scary · مُحْبَط frustrated"
 },
 {
  "id": "noun-form-v-participle",
  "kind": "noun",
  "patterns": [
   "مُتَفَعِّل",
   "مِتْفَعِّل"
  ],
  "egyptian": ["مِتْفَعِّل"],
  "label": "Form V participle",
  "definition": "Someone in the state the Form V verb describes, usually an adjective. Egyptian often says مِتْ‑.",
  "examples": "مُتَحَمِّس excited · مُتَوَتِّر stressed · مُتَوَسِّط average"
 },
 {
  "id": "noun-form-vi-participle",
  "kind": "noun",
  "patterns": [
   "مُتَفاعِل",
   "مِتْفاعِل"
  ],
  "egyptian": ["مِتْفاعِل"],
  "label": "Form VI participle",
  "definition": "Someone in the state the Form VI verb describes. Egyptian often says مِتْ‑.",
  "examples": "مُتَفائِل optimistic · مِتْضايِق annoyed · مُتَشائِم pessimistic"
 },
 {
  "id": "noun-form-vii-participle",
  "kind": "noun",
  "patterns": [
   "مُنْفَعِل",
   "مِنْفِعِل"
  ],
  "egyptian": ["مِنْفِعِل"],
  "label": "Form VII participle",
  "definition": "Someone or something the Form VII action has happened to.",
  "examples": "مُنْبَسِط pleased · مُنْكَسِر broken"
 },
 {
  "id": "noun-form-viii-participle",
  "kind": "noun",
  "patterns": [
   "مُفْتَعِل",
   "مُفْتَعَل",
   "مِفْتِعِل"
  ],
  "egyptian": ["مِفْتِعِل"],
  "label": "Form VIII participle",
  "definition": "From a Form VIII verb. With kasra it's the one in the state, with fatha what's been done to. Egyptian often says مِ‑ (مِرْتاح).",
  "examples": "مُخْتَلِف different · مُهْتَمّ interested · مُحْتَرَم respected"
 },
 {
  "id": "noun-form-x-participle",
  "kind": "noun",
  "patterns": [
   "مُسْتَفْعِل",
   "مُسْتَفْعَل",
   "مِسْتَفْعِل"
  ],
  "egyptian": ["مِسْتَفْعِل"],
  "label": "Form X participle",
  "definition": "From a Form X verb. With fatha it can also name a place (مُسْتَشْفَى hospital, 'where healing is sought').",
  "examples": "مُسْتَحِيل impossible · مُسْتَعْجِل in a hurry · مُسْتَوَى level"
 },
 {
  "id": "noun-place-noun",
  "kind": "noun",
  "patterns": [
   "مَفْعَل",
   "مَفْعِل",
   "مَفْعَلة",
   "مَفْعِلة"
  ],
  "label": "place noun",
  "definition": "<b>Where</b> (sometimes when) the action happens. The same shape can also be an abstract noun (مَعْنَى meaning, مَصْدَر source).",
  "examples": "مَكْتَب office (← كَتَب) · مَطْعَم restaurant · مَدْرَسة school (← دَرَس)"
 },
 {
  "id": "noun-instrument-noun",
  "kind": "noun",
  "patterns": [
   "مِفْعَل",
   "مِفْعال",
   "مِفْعَلة"
  ],
  "label": "instrument noun",
  "definition": "The <b>tool</b> used for the action.",
  "examples": "مِفْتاح key (← فَتَح) · مِقَصّ scissors (← قَصّ) · مِكْواة iron (← كَوَى)"
 },
 {
  "id": "noun-profession-intensive",
  "kind": "noun",
  "patterns": [
   "فَعّال"
  ],
  "label": "profession / intensive",
  "definition": "Someone who does it <b>habitually or for a living</b>, or who has a quality <b>intensely</b>.",
  "examples": "طَبّاخ cook (← طَبَخ) · رَسّام painter · حَسّاس sensitive"
 },
 {
  "id": "noun-machine-device",
  "kind": "noun",
  "patterns": [
   "فَعّالة"
  ],
  "label": "machine / device",
  "definition": "Often a <b>machine or device</b> that does the action. It's also the feminine of فَعّال.",
  "examples": "تَلّاجة fridge (← تَلْج ice) · غَسّالة washing machine · نَضّارة glasses"
 },
 {
  "id": "noun-quality-adjective",
  "kind": "noun",
  "patterns": [
   "فَعِيل",
   "فِعِيل",
   "فَعِيلة"
  ],
  "feminine": ["فَعِيلة"],
  "egyptian": ["فِعِيل"],
  "label": "quality adjective",
  "definition": "An inherent, lasting <b>quality</b>. A few are nouns for a person linked to the root (زَمِيل colleague), or have a passive sense (عَصِير juice = 'pressed'). Egyptian often says فِعِيل (كِبِير).",
  "examples": "كَبِير big · طَوِيل tall · جَمِيل beautiful"
 },
 {
  "id": "noun-egyptian-adjective",
  "kind": "noun",
  "patterns": [
   "فُعَيِّل",
   "فُعَيَّل"
  ],
  "label": "Egyptian adjective",
  "definition": "A diminutive-looking shape that Egyptian uses for everyday adjectives of <b>size and amount</b>.",
  "examples": "صُغَيَّر small · قُصَيَّر short · كُوَيِّس good · قُلَيِّل little"
 },
 {
  "id": "noun-temporary-state",
  "kind": "noun",
  "patterns": [
   "فَعْلان",
   "فَعْلانة"
  ],
  "feminine": ["فَعْلانة"],
  "label": "temporary state",
  "definition": "A <b>temporary physical or emotional state</b>: how you are right now. Feminine فَعْلانة, plural فَعْلانِين.",
  "examples": "جَعان hungry · عَطْشان thirsty · زَعْلان upset"
 },
 {
  "id": "noun-colour-trait-comparative",
  "kind": "noun",
  "patterns": [
   "أَفْعَل"
  ],
  "label": "colour / trait, comparative",
  "definition": "Basic <b>colours</b> and physical traits; the feminine is فَعْلا (حَمْرا). The same shape is also the <b>comparative</b> (أَكْبَر bigger).",
  "examples": "أَحْمَر red · أَزْرَق blue · أَهْبَل fool"
 },
 {
  "id": "noun-intensive-adjective",
  "kind": "noun",
  "patterns": [
   "فَعُول"
  ],
  "label": "intensive adjective",
  "definition": "Someone who has a trait <b>a lot</b>, by nature.",
  "examples": "كَسُول lazy · فَخُور proud · شَطُور clever (kid)"
 },
 {
  "id": "noun-craft-activity",
  "kind": "noun",
  "patterns": [
   "فِعالة"
  ],
  "label": "craft / activity",
  "definition": "A <b>trade, craft or ongoing activity</b>, sometimes the office for it (سِفارة embassy). Also some verbal nouns.",
  "examples": "زِراعة farming · صِناعة industry · سِياحة tourism"
 },
 {
  "id": "noun-quality-noun",
  "kind": "noun",
  "patterns": [
   "فَعالة"
  ],
  "label": "quality noun",
  "definition": "An <b>abstract quality</b>: the noun for being X.",
  "examples": "سَعادة happiness (← سَعِيد) · ثَقافة culture · بَساطة simplicity"
 },
 {
  "id": "noun-quality-noun-2",
  "kind": "noun",
  "patterns": [
   "فُعُولة"
  ],
  "label": "quality noun",
  "definition": "An <b>abstract quality</b>, usually made from an adjective.",
  "examples": "سُهُولة ease (← سَهْل) · صُعُوبة difficulty (← صَعْب) · رُطُوبة humidity"
 },
 {
  "id": "noun-verbal-noun-plural",
  "kind": "noun",
  "patterns": [
   "فُعُول"
  ],
  "label": "verbal noun / plural",
  "definition": "Often the <b>verbal noun</b> of a Form I verb that takes no object. It's also a common broken plural (بُيُوت houses).",
  "examples": "شُرُوق sunrise (← شَرَق) · هُدُوء calm · فُضُول curiosity"
 },
 {
  "id": "noun-form-ii-verbal-noun",
  "kind": "noun",
  "patterns": [
   "تَفْعِيل",
   "تَفْعِلة"
  ],
  "label": "Form II verbal noun",
  "definition": "The <b>act of doing</b> a Form II verb (‑ing / ‑tion).",
  "examples": "تَعْبِير expression (← عَبَّر) · تَمْرِين exercise · تَجْرِبة experience (← جَرَّب)"
 },
 {
  "id": "noun-form-iii-verbal-noun",
  "kind": "noun",
  "patterns": [
   "مُفاعَلة",
   "فِعال"
  ],
  "label": "Form III verbal noun",
  "definition": "The act of a Form III verb, usually done <b>with someone</b>.",
  "examples": "مُكالْمة phone call · مُقابْلة interview (← قابِل) · فِصال bargaining (← فاصِل)"
 },
 {
  "id": "noun-form-iv-verbal-noun",
  "kind": "noun",
  "patterns": [
   "إِفْعال",
   "إِفالة"
  ],
  "label": "Form IV verbal noun",
  "definition": "The act of a Form IV verb. Hollow roots shorten it to إِفالة (إِجابة answer ← أَجاب).",
  "examples": "إِعْلان advertisement (← أَعْلَن) · إِحْساس feeling · إِجابة answer"
 },
 {
  "id": "noun-form-v-verbal-noun",
  "kind": "noun",
  "patterns": [
   "تَفَعُّل"
  ],
  "label": "Form V verbal noun",
  "definition": "The act or process of a Form V verb.",
  "examples": "تَخَرُّج graduation (← اِتْخَرَّج) · تَعَلُّم learning · تَطَوُّر development"
 },
 {
  "id": "noun-form-vi-verbal-noun",
  "kind": "noun",
  "patterns": [
   "تَفاعُل"
  ],
  "label": "Form VI verbal noun",
  "definition": "The act of a Form VI verb, usually something done <b>mutually</b>.",
  "examples": "تَفاهُم mutual understanding · تَعاوُن cooperation"
 },
 {
  "id": "noun-form-vii-verbal-noun",
  "kind": "noun",
  "patterns": [
   "اِنْفِعال"
  ],
  "label": "Form VII verbal noun",
  "definition": "The act of a Form VII verb.",
  "examples": "اِنْفِعال emotion · اِنْقِطاع interruption"
 },
 {
  "id": "noun-form-viii-verbal-noun",
  "kind": "noun",
  "patterns": [
   "اِفْتِعال"
  ],
  "label": "Form VIII verbal noun",
  "definition": "The act of a Form VIII verb.",
  "examples": "اِمْتِحان exam · اِهْتِمام attention · اِنْتِظار waiting"
 },
 {
  "id": "noun-form-x-verbal-noun",
  "kind": "noun",
  "patterns": [
   "اِسْتِفْعال",
   "اِسْتِفالة"
  ],
  "label": "Form X verbal noun",
  "definition": "The act of a Form X verb. Hollow roots shorten it to اِسْتِفالة.",
  "examples": "اِسْتِخْدام use · اِسْتِثْناء exception · اِسْتِراحة break"
 },
 {
  "id": "noun-quadriliteral-verbal-noun",
  "kind": "noun",
  "patterns": [
   "فَعْلَلة"
  ],
  "label": "quadriliteral verbal noun",
  "definition": "The act of a four-letter verb.",
  "examples": "تَرْجَمة translation · لَخْبَطة mess"
 },
 {
  "id": "noun-instance-noun",
  "kind": "noun",
  "patterns": [
   "فَعْلة"
  ],
  "label": "instance noun",
  "definition": "<b>One single occurrence</b> of an action: 'a ___'.",
  "examples": "فَرْحة a joy · نَظْرة a glance · خَطْوة a step"
 }
];

// The order patterns are introduced in: the most common and most regular first, rare and formal ones last.
window.PATTERN_ORDER = [
 "noun-active-participle", "verb-form-i", "noun-passive-participle", "verb-form-ii",
 "noun-place-noun", "noun-quality-adjective", "verb-form-v", "noun-profession-intensive",
 "noun-temporary-state", "verb-form-iii", "noun-colour-trait-comparative", "verb-form-viii",
 "noun-instrument-noun", "noun-form-ii-participle", "verb-egyptian-passive-form-i", "verb-form-x",
 "noun-form-ii-verbal-noun", "noun-egyptian-adjective", "noun-instance-noun", "verb-form-vi",
 "noun-form-v-participle", "noun-machine-device", "noun-craft-activity", "noun-quality-noun",
 "noun-quality-noun-2", "verb-form-vii", "noun-form-iii-participle", "noun-form-iii-verbal-noun",
 "noun-form-viii-participle", "noun-form-viii-verbal-noun", "noun-form-x-participle", "noun-form-x-verbal-noun",
 "verb-form-iv", "noun-form-iv-participle", "noun-form-iv-verbal-noun", "noun-form-v-verbal-noun",
 "noun-form-vi-participle", "noun-form-vi-verbal-noun", "noun-form-vii-participle", "noun-form-vii-verbal-noun",
 "noun-verbal-noun-plural", "noun-intensive-adjective", "verb-form-ix", "verb-quadriliteral",
 "verb-quadriliteral-ii", "noun-quadriliteral-verbal-noun",
];
