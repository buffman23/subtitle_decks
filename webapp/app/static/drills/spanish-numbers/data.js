// Numbers in a sentence, where the form depends on the noun: un/una, veintiún, doscientas, tercer…
// Each has ___ once; `n` is the number shown; `answers` are accepted (main first); `note` is shown after answering.
// The reference tables and rules for the Reference tab are here too.

window.NUMBER_CONTEXT = [
  { id: "c1", n: 21, text: "Tengo ___ años.", en: "I'm 21 years old.", answers: ["veintiún"], note: "Uno shortens to un before a masculine noun: veintiún años." },
  { id: "c2", n: 21, text: "En la clase hay ___ chicas.", en: "There are 21 girls in the class.", answers: ["veintiuna", "veintiún"], note: "Before a feminine noun, veintiuna (veintiún is also accepted)." },
  { id: "c3", n: 200, text: "Había ___ personas en el concierto.", en: "There were 200 people at the concert.", answers: ["doscientas"], note: "Hundreds agree with a feminine noun: doscientas personas." },
  { id: "c4", n: 100, text: "Leí ___ páginas en un día.", en: "I read 100 pages in one day.", answers: ["cien"], note: "Exactly 100 is cien, before any noun." },
  { id: "c5", n: 101, text: "El libro tiene ___ páginas.", en: "The book has 101 pages.", answers: ["ciento una"], note: "101 to 199 use ciento; with a feminine noun, ciento una." },
  { id: "c6", n: 1, text: "Solo tengo ___ hermano.", en: "I only have one brother.", answers: ["un"], note: "Uno becomes un before a masculine noun." },
  { id: "c7", n: 1, text: "Quiero ___ cerveza, por favor.", en: "I'd like one beer, please.", answers: ["una"] },
  { id: "c8", n: 500, text: "Este móvil cuesta ___ euros.", en: "This phone costs 500 euros.", answers: ["quinientos"], note: "500 is quinientos (not cincocientos); 700 setecientos and 900 novecientos are irregular too." },
  { id: "c9", n: 300000, text: "Vinieron ___ personas a la manifestación.", en: "300,000 people came to the demonstration.", answers: ["trescientas mil"], note: "Before mil the hundreds still agree with the noun: trescientas mil personas." },
  { id: "c10", n: 1000000, text: "La ciudad tiene ___ de habitantes.", en: "The city has a million inhabitants.", answers: ["un millón"], note: "Millón is a noun: un millón de habitantes, with de." },
  { id: "c11", n: 3000000, text: "Madrid tiene más de ___ de habitantes.", en: "Madrid has more than 3 million inhabitants.", answers: ["tres millones"] },
  { id: "c12", n: 91, text: "Mi abuela tiene ___ años.", en: "My grandmother is 91.", answers: ["noventa y un"], note: "Noventa y uno shortens to noventa y un before a masculine noun." },
  { id: "c13", n: 1, text: "Hoy es ___ de enero.", en: "Today is January 1st.", answers: ["uno", "primero"], note: "Both el uno and el primero de enero are used; primero is common in Latin America. Other dates use plain numbers: el dos de enero." },
  { id: "c14", n: 3, text: "Vivo en el ___ piso.", en: "I live on the third floor.", answers: ["tercer"], note: "Primero and tercero become primer and tercer before a masculine singular noun." },
  { id: "c15", n: 1, text: "Es la ___ vez que vengo.", en: "It's the first time I've come.", answers: ["primera"] },
  { id: "c16", n: 1, text: "Llegó en ___ lugar.", en: "He came in first place.", answers: ["primer"], note: "Primero becomes primer before a masculine singular noun." },
  { id: "c17", n: 2, text: "Mi oficina está en la ___ planta.", en: "My office is on the second floor.", answers: ["segunda"] },
  { id: "c18", n: 15, text: "Faltan ___ minutos para las ocho.", en: "It's fifteen minutes to eight.", answers: ["quince"] },
  { id: "c19", n: 2001, text: "Nací en el año ___.", en: "I was born in 2001.", answers: ["dos mil uno"], note: "Years are read as whole numbers: 2001 = dos mil uno, 1998 = mil novecientos noventa y ocho." },
  { id: "c20", n: 31, text: "Enero tiene ___ días.", en: "January has 31 days.", answers: ["treinta y un"], note: "Treinta y uno shortens to treinta y un before a masculine noun." },
  { id: "c21", n: 41, text: "Compré ___ entradas para el partido.", en: "I bought 41 tickets for the game.", answers: ["cuarenta y una"] },
  { id: "c22", n: 1000, text: "Gané ___ euros en la lotería.", en: "I won 1000 euros in the lottery.", answers: ["mil"], note: "1000 is just mil, never un mil." },
];

window.NUMBER_REFERENCE = [
  {
    title: "0–30",
    text: "16–29 are written as one word: dieciséis, veintidós. Watch the accents on dieciséis, veintidós, veintitrés and veintiséis.",
    rows: [[0, "cero"], [1, "uno"], [2, "dos"], [3, "tres"], [4, "cuatro"], [5, "cinco"], [6, "seis"], [7, "siete"], [8, "ocho"], [9, "nueve"], [10, "diez"], [11, "once"], [12, "doce"], [13, "trece"], [14, "catorce"], [15, "quince"], [16, "dieciséis"], [17, "diecisiete"], [18, "dieciocho"], [19, "diecinueve"], [20, "veinte"], [21, "veintiuno"], [22, "veintidós"], [23, "veintitrés"], [26, "veintiséis"], [30, "treinta"]],
  },
  {
    title: "Tens",
    text: "From 31 on, tens and units are joined with y: treinta y uno, noventa y nueve. Y only ever goes between tens and units (ciento uno, not ciento y uno).",
    rows: [[30, "treinta"], [40, "cuarenta"], [50, "cincuenta"], [60, "sesenta"], [70, "setenta"], [80, "ochenta"], [90, "noventa"], [31, "treinta y uno"], [45, "cuarenta y cinco"]],
  },
  {
    title: "Hundreds",
    text: "Exactly 100 is cien; 101–199 use ciento. 500, 700 and 900 are irregular. Hundreds agree with a feminine noun: doscientas personas.",
    rows: [[100, "cien"], [101, "ciento uno"], [200, "doscientos / doscientas"], [300, "trescientos"], [400, "cuatrocientos"], [500, "quinientos"], [600, "seiscientos"], [700, "setecientos"], [800, "ochocientos"], [900, "novecientos"]],
  },
  {
    title: "Thousands and millions",
    text: "1000 is mil (never un mil), and mil doesn't take a plural: dos mil. Uno before mil or millones becomes un: veintiún mil, treinta y un millones. Millón is a noun: un millón, dos millones, and un millón de personas.",
    rows: [[1000, "mil"], [2000, "dos mil"], [21000, "veintiún mil"], [100000, "cien mil"], [101000, "ciento un mil"], [1000000, "un millón"], [2000000, "dos millones"], [1500000, "un millón quinientos mil"]],
  },
  {
    title: "Years",
    text: "Years are read as whole numbers, not in pairs: 1998 = mil novecientos noventa y ocho, 2025 = dos mil veinticinco.",
    rows: [[1492, "mil cuatrocientos noventa y dos"], [1998, "mil novecientos noventa y ocho"], [2000, "dos mil"], [2025, "dos mil veinticinco"]],
  },
  {
    title: "Ordinals",
    text: "They agree with the noun (la primera vez). Primero and tercero become primer and tercer before a masculine singular noun (el tercer piso). Above 10th, Spanish usually uses plain numbers (el siglo veintiuno).",
    rows: [["1.º", "primero (primer)"], ["2.º", "segundo"], ["3.º", "tercero (tercer)"], ["4.º", "cuarto"], ["5.º", "quinto"], ["6.º", "sexto"], ["7.º", "séptimo"], ["8.º", "octavo"], ["9.º", "noveno"], ["10.º", "décimo"]],
  },
];
