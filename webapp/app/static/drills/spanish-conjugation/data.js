// The Spanish conjugation drill's built-in verbs and sentences, for a beginner: the most used verbs of spoken
// Spanish, present tense first, then the preterite of the commonest ones. Verbs are listed in teaching order: the
// drill brings in new forms in this order.
//
// Each verb: lemma, gloss, notes (shown after answering), tables (persons in the order yo, tú, él/ella/usted,
// nosotros, vosotros, ellos/ellas/ustedes) and one sentence per person and tense, written [sentence, English].
// The blank (___) is the whole verb form; for a reflexive verb that includes its pronoun (me llamo).
(function (root) {
  "use strict";

  var PERSONS = ["yo", "tu", "el", "nosotros", "vosotros", "ellos"];
  var ENDINGS = {
    present: { ar: ["o", "as", "a", "amos", "áis", "an"], er: ["o", "es", "e", "emos", "éis", "en"], ir: ["o", "es", "e", "imos", "ís", "en"] },
    preterite: { ar: ["é", "aste", "ó", "amos", "asteis", "aron"], er: ["í", "iste", "ió", "imos", "isteis", "ieron"], ir: ["í", "iste", "ió", "imos", "isteis", "ieron"] },
  };
  /** A regular verb's six forms in a tense: regular("hablar", "present") → hablo, hablas, … */
  function regular(lemma, tense) {
    var stem = lemma.slice(0, -2);
    return ENDINGS[tense][lemma.slice(-2)].map(function (e) { return stem + e; });
  }
  function split(forms) { return forms.split(/,\s*/); }

  var VERBS = [
    {
      id: "ser", lemma: "ser", gloss: "to be (who/what something is)",
      notes: "ser is for identity, origin, profession and lasting traits (soy de Texas, es profesora). In the preterite it shares its forms with ir: fui = I was / I went.",
      present: "soy, eres, es, somos, sois, son",
      preterite: "fui, fuiste, fue, fuimos, fuisteis, fueron",
      sentences: {
        present: [
          ["Yo ___ de Texas.", "I'm from Texas."],
          ["¿___ de aquí?", "Are you from here?"],
          ["Mi madre ___ profesora.", "My mother is a teacher."],
          ["Ana y yo ___ amigos desde niños.", "Ana and I have been friends since we were kids."],
          ["¿Vosotros ___ hermanos?", "Are you (all) brothers?"],
          ["Estos libros ___ muy interesantes.", "These books are very interesting."],
        ],
        preterite: [
          ["Ayer ___ el primero en llegar.", "Yesterday I was the first to arrive."],
          ["¿___ tú quien llamó?", "Was it you who called?"],
          ["La fiesta ___ increíble.", "The party was incredible."],
          ["Mi hermano y yo ___ los últimos en salir.", "My brother and I were the last ones to leave."],
          ["Vosotros ___ muy amables con nosotros.", "You (all) were very kind to us."],
          ["Las vacaciones ___ demasiado cortas.", "The vacation was too short."],
        ],
      },
    },
    {
      id: "estar", lemma: "estar", gloss: "to be (where / how something is)",
      notes: "estar is for location and states that can change (estoy cansado, está en casa). Accent on every form but yo and nosotros in the present.",
      present: "estoy, estás, está, estamos, estáis, están",
      preterite: "estuve, estuviste, estuvo, estuvimos, estuvisteis, estuvieron",
      sentences: {
        present: [
          ["Hoy ___ muy cansado.", "Today I'm very tired."],
          ["¿Dónde ___? Te estoy buscando.", "Where are you? I'm looking for you."],
          ["El café ___ frío.", "The coffee is cold."],
          ["Mi novia y yo ___ en casa.", "My girlfriend and I are at home."],
          ["¿___ listos para salir?", "Are you (all) ready to go out?"],
          ["Mis padres ___ de vacaciones.", "My parents are on vacation."],
        ],
        preterite: [
          ["El año pasado ___ en Japón.", "Last year I was in Japan."],
          ["¿Dónde ___ toda la tarde?", "Where were you all afternoon?"],
          ["El museo ___ cerrado el lunes.", "The museum was closed on Monday."],
          ["Mi novia y yo ___ dos semanas en Italia.", "My girlfriend and I were in Italy for two weeks."],
          ["¿___ en la reunión de ayer?", "Were you (all) at yesterday's meeting?"],
          ["Mis padres ___ casados treinta años.", "My parents were married for thirty years."],
        ],
      },
    },
    {
      id: "tener", lemma: "tener", gloss: "to have",
      notes: "yo tengo is irregular, and e → ie when stressed (tienes, tiene, tienen). Also: tener … años (to be … years old), tener hambre / sueño (to be hungry / sleepy), tener que (to have to).",
      present: "tengo, tienes, tiene, tenemos, tenéis, tienen",
      preterite: "tuve, tuviste, tuvo, tuvimos, tuvisteis, tuvieron",
      sentences: {
        present: [
          ["___ dos hermanas.", "I have two sisters."],
          ["¿Cuántos años ___?", "How old are you?"],
          ["Mi abuelo ___ ochenta años.", "My grandfather is eighty."],
          ["Mi familia y yo ___ un perro.", "My family and I have a dog."],
          ["¿___ hambre, chicos?", "Are you hungry, guys?"],
          ["Los niños ___ sueño.", "The kids are sleepy."],
        ],
        preterite: [
          ["Ayer ___ un examen difícil.", "Yesterday I had a hard exam."],
          ["¿___ problemas para encontrar la casa?", "Did you have trouble finding the house?"],
          ["Mi hermana ___ un bebé en marzo.", "My sister had a baby in March."],
          ["Anoche mis amigos y yo ___ que esperar una hora.", "Last night my friends and I had to wait an hour."],
          ["¿___ suerte con el tiempo?", "Did you (all) have luck with the weather?"],
          ["Los jugadores ___ mucha suerte.", "The players were very lucky."],
        ],
      },
    },
    {
      id: "ir", lemma: "ir", gloss: "to go",
      notes: "Completely irregular. ir a + infinitive is the everyday future: voy a comer (I'm going to eat). The preterite is the same as ser's: fui = I went / I was.",
      present: "voy, vas, va, vamos, vais, van",
      preterite: "fui, fuiste, fue, fuimos, fuisteis, fueron",
      sentences: {
        present: [
          ["Mañana ___ al médico.", "Tomorrow I'm going to the doctor."],
          ["¿Adónde ___ tan temprano?", "Where are you going so early?"],
          ["Carlos ___ al gimnasio todos los días.", "Carlos goes to the gym every day."],
          ["Los sábados mis amigos y yo ___ al cine.", "On Saturdays my friends and I go to the movies."],
          ["¿___ a la fiesta esta noche?", "Are you (all) going to the party tonight?"],
          ["Mis hijos ___ a la escuela en autobús.", "My kids go to school by bus."],
        ],
        preterite: [
          ["El sábado ___ a la playa.", "On Saturday I went to the beach."],
          ["¿Adónde ___ anoche?", "Where did you go last night?"],
          ["Mi padre ___ al banco esta mañana.", "My father went to the bank this morning."],
          ["El verano pasado mi familia y yo ___ a Perú.", "Last summer my family and I went to Peru."],
          ["¿___ al concierto el viernes?", "Did you (all) go to the concert on Friday?"],
          ["Mis amigos ___ al partido sin mí.", "My friends went to the game without me."],
        ],
      },
    },
    {
      id: "hacer", lemma: "hacer", gloss: "to do, to make",
      notes: "yo hago; the rest is regular in the present. Weather: hace calor / frío (it's hot / cold). Preterite stem hic-, with hizo (z, not c) for él.",
      present: "hago, haces, hace, hacemos, hacéis, hacen",
      preterite: "hice, hiciste, hizo, hicimos, hicisteis, hicieron",
      sentences: {
        present: [
          ["Por la mañana ___ ejercicio.", "In the morning I exercise."],
          ["¿Qué ___ este fin de semana?", "What are you doing this weekend?"],
          ["Hoy ___ mucho calor.", "It's very hot today."],
          ["Mi hermano y yo ___ la cena juntos.", "My brother and I make dinner together."],
          ["¿Qué ___ aquí, chicos?", "What are you guys doing here?"],
          ["Los estudiantes ___ la tarea en la biblioteca.", "The students do their homework in the library."],
        ],
        preterite: [
          ["Anoche ___ una tarta de chocolate.", "Last night I made a chocolate cake."],
          ["¿Qué ___ el fin de semana?", "What did you do on the weekend?"],
          ["Ayer ___ mucho frío.", "Yesterday it was very cold."],
          ["Mi hermana y yo ___ un viaje en tren.", "My sister and I took a train trip."],
          ["¿___ los deberes?", "Did you (all) do the homework?"],
          ["Los niños ___ mucho ruido anoche.", "The kids made a lot of noise last night."],
        ],
      },
    },
    {
      id: "poder", lemma: "poder", gloss: "can, to be able to",
      notes: "o → ue when stressed (puedo, puedes, puede, pueden), but not in nosotros / vosotros. Followed by an infinitive: puedo ir. Preterite: pude… (no accents); in the preterite it often means managed to.",
      present: "puedo, puedes, puede, podemos, podéis, pueden",
      preterite: "pude, pudiste, pudo, pudimos, pudisteis, pudieron",
      sentences: {
        present: [
          ["No ___ salir hoy; tengo que trabajar.", "I can't go out today; I have to work."],
          ["¿Me ___ ayudar, por favor?", "Can you help me, please?"],
          ["¿Usted ___ repetir, por favor?", "Could you (formal) repeat that, please?"],
          ["Si quieres, ___ ir juntos.", "If you want, we can go together."],
          ["Vosotros ___ quedaros aquí esta noche.", "You (all) can stay here tonight."],
          ["Los niños no ___ entrar sin sus padres.", "Children can't come in without their parents."],
        ],
        preterite: [
          ["No ___ dormir anoche.", "I couldn't sleep last night."],
          ["¿___ hablar con el jefe?", "Were you able to talk to the boss?"],
          ["Por fin mi abuela ___ ver el mar.", "Finally my grandmother got to see the sea."],
          ["Al final mis amigos y yo no ___ entrar.", "In the end my friends and I couldn't get in."],
          ["¿___ encontrar el hotel?", "Did you (all) manage to find the hotel?"],
          ["Los bomberos ___ salvar al perro.", "The firefighters managed to save the dog."],
        ],
      },
    },
    {
      id: "querer", lemma: "querer", gloss: "to want; to love",
      notes: "e → ie when stressed (quiero, quieres, quiere, quieren). Te quiero = I love you. In the preterite, quise = I tried to; no quise = I refused.",
      present: "quiero, quieres, quiere, queremos, queréis, quieren",
      preterite: "quise, quisiste, quiso, quisimos, quisisteis, quisieron",
      sentences: {
        present: [
          ["___ un café con leche, por favor.", "I'd like a coffee with milk, please."],
          ["¿___ venir conmigo?", "Do you want to come with me?"],
          ["Mi hermana ___ aprender a nadar.", "My sister wants to learn to swim."],
          ["Nosotros ___ visitar México el año que viene.", "We want to visit Mexico next year."],
          ["¿Qué ___ comer, chicos?", "What do you guys want to eat?"],
          ["Mis padres ___ comprar una casa nueva.", "My parents want to buy a new house."],
        ],
        preterite: [
          ["___ llamarte, pero no tenía batería.", "I tried to call you, but my battery was dead."],
          ["¿Por qué no ___ venir?", "Why didn't you want to come?"],
          ["Mi hija no ___ comer las verduras.", "My daughter refused to eat the vegetables."],
          ["Mi novio y yo ___ ayudar, pero era tarde.", "My boyfriend and I tried to help, but it was too late."],
          ["¿No ___ probar la paella?", "You (all) didn't want to try the paella?"],
          ["Los niños no ___ irse a la cama.", "The kids refused to go to bed."],
        ],
      },
    },
    {
      id: "decir", lemma: "decir", gloss: "to say, to tell",
      notes: "yo digo, and e → i when stressed (dices, dice, dicen). Preterite stem dij-, with -eron (not -ieron) for ellos: dijeron.",
      present: "digo, dices, dice, decimos, decís, dicen",
      preterite: "dije, dijiste, dijo, dijimos, dijisteis, dijeron",
      sentences: {
        present: [
          ["Siempre te ___ la verdad.", "I always tell you the truth."],
          ["¿Qué ___? No te oigo.", "What are you saying? I can't hear you."],
          ["El médico ___ que necesito descansar.", "The doctor says I need to rest."],
          ["En España nosotros ___ «vale» para decir «okay».", "In Spain we say \"vale\" to mean \"okay\"."],
          ["¿Por qué ___ eso? No es verdad.", "Why do you (all) say that? It's not true."],
          ["Todos ___ que la película es buena.", "Everyone says the movie is good."],
        ],
        preterite: [
          ["Ya te lo ___ ayer.", "I already told you yesterday."],
          ["¿Qué ___? No te escuché.", "What did you say? I didn't hear you."],
          ["El camarero nos ___ que la cocina estaba cerrada.", "The waiter told us the kitchen was closed."],
          ["Mi marido y yo le ___ la verdad.", "My husband and I told him the truth."],
          ["¿Por qué no me ___ nada?", "Why didn't you (all) tell me anything?"],
          ["Mis padres me ___ que no.", "My parents told me no."],
        ],
      },
    },
    {
      id: "saber", lemma: "saber", gloss: "to know (facts, how to)",
      notes: "yo sé (with an accent, to tell it from se). saber + infinitive = to know how to: sé nadar. For knowing people and places, use conocer.",
      present: "sé, sabes, sabe, sabemos, sabéis, saben",
      sentences: {
        present: [
          ["No ___ dónde está mi teléfono.", "I don't know where my phone is."],
          ["¿___ nadar?", "Do you know how to swim?"],
          ["Mi madre ___ hablar tres idiomas.", "My mother can speak three languages."],
          ["Mis compañeros y yo todavía no ___ la respuesta.", "My classmates and I don't know the answer yet."],
          ["¿___ a qué hora empieza el concierto?", "Do you (all) know what time the concert starts?"],
          ["Los turistas no ___ dónde está el hotel.", "The tourists don't know where the hotel is."],
        ],
      },
    },
    {
      id: "venir", lemma: "venir", gloss: "to come",
      notes: "yo vengo, and e → ie when stressed (vienes, viene, vienen). Like tener.",
      present: "vengo, vienes, viene, venimos, venís, vienen",
      sentences: {
        present: [
          ["Ahora ___ de la oficina.", "I'm just coming from the office."],
          ["¿___ a cenar esta noche?", "Are you coming to dinner tonight?"],
          ["El autobús ___ cada diez minutos.", "The bus comes every ten minutes."],
          ["Mi esposa y yo ___ de Colombia.", "My wife and I come from Colombia."],
          ["¿A qué hora ___ mañana?", "What time are you (all) coming tomorrow?"],
          ["Mis primos ___ a visitarnos en verano.", "My cousins come to visit us in summer."],
        ],
      },
    },
    {
      id: "ver", lemma: "ver", gloss: "to see, to watch",
      notes: "yo veo; the rest is short and regular (ves, ve, vemos, veis, ven). Preterite with no accents: vi, vio.",
      present: "veo, ves, ve, vemos, veis, ven",
      preterite: "vi, viste, vio, vimos, visteis, vieron",
      sentences: {
        present: [
          ["No ___ nada sin mis gafas.", "I can't see anything without my glasses."],
          ["¿___ esa casa azul? Ahí vivo yo.", "Do you see that blue house? That's where I live."],
          ["Mi padre ___ las noticias cada noche.", "My father watches the news every night."],
          ["Esta noche mi novio y yo ___ una película en casa.", "Tonight my boyfriend and I are watching a movie at home."],
          ["¿___ mucha televisión?", "Do you (all) watch a lot of TV?"],
          ["Los niños ___ dibujos animados los domingos.", "The kids watch cartoons on Sundays."],
        ],
        preterite: [
          ["Anoche ___ una película muy buena.", "Last night I saw a very good movie."],
          ["¿___ el partido ayer?", "Did you watch the game yesterday?"],
          ["Mi madre ___ un accidente en la calle.", "My mother saw an accident in the street."],
          ["En el zoo mis hijos y yo ___ un oso panda.", "At the zoo my kids and I saw a panda."],
          ["¿___ mis llaves?", "Did you (all) see my keys?"],
          ["Los vecinos ___ todo desde la ventana.", "The neighbors saw everything from the window."],
        ],
      },
    },
    {
      id: "dar", lemma: "dar", gloss: "to give",
      notes: "yo doy. Preterite uses -er/-ir endings with no accents: di, diste, dio. Also: dar un paseo (take a walk), dar las gracias (thank), dar miedo (scare).",
      present: "doy, das, da, damos, dais, dan",
      preterite: "di, diste, dio, dimos, disteis, dieron",
      sentences: {
        present: [
          ["Ahora te ___ mi número de teléfono.", "I'll give you my phone number now."],
          ["¿Me ___ un vaso de agua?", "Will you give me a glass of water?"],
          ["La profesora nos ___ mucha tarea.", "The teacher gives us a lot of homework."],
          ["Cada año mi familia y yo ___ dinero a una organización benéfica.", "Every year my family and I give money to a charity."],
          ["¿Le ___ un regalo a la abuela?", "Are you (all) giving grandma a present?"],
          ["Las películas de terror me ___ miedo.", "Horror movies scare me."],
        ],
        preterite: [
          ["Le ___ un regalo a mi madre.", "I gave my mother a gift."],
          ["¿Le ___ las gracias?", "Did you thank him?"],
          ["El profesor nos ___ un examen sorpresa.", "The teacher gave us a pop quiz."],
          ["Ayer mi perro y yo ___ un paseo por el parque.", "Yesterday my dog and I took a walk in the park."],
          ["¿Le ___ mi mensaje?", "Did you (all) give him my message?"],
          ["Mis abuelos me ___ dinero por mi cumpleaños.", "My grandparents gave me money for my birthday."],
        ],
      },
    },
    {
      id: "salir", lemma: "salir", gloss: "to leave, to go out",
      notes: "yo salgo; the rest is a regular -ir verb. salir de = to leave (a place); salir = to go out.",
      present: "salgo, sales, sale, salimos, salís, salen",
      sentences: {
        present: [
          ["___ de casa a las ocho.", "I leave home at eight."],
          ["¿___ esta noche?", "Are you going out tonight?"],
          ["El tren ___ a las cinco y media.", "The train leaves at five thirty."],
          ["Los viernes mis amigos y yo ___ a bailar.", "On Fridays my friends and I go out dancing."],
          ["¿Cuándo ___ de viaje?", "When are you (all) leaving on your trip?"],
          ["Mis vecinos ___ a correr todas las mañanas.", "My neighbors go running every morning."],
        ],
      },
    },
    {
      id: "poner", lemma: "poner", gloss: "to put",
      notes: "yo pongo; the rest is regular. poner la mesa = to set the table; poner música = to put on music.",
      present: "pongo, pones, pone, ponemos, ponéis, ponen",
      sentences: {
        present: [
          ["Siempre ___ las llaves en la mesa.", "I always put the keys on the table."],
          ["¿Dónde ___ los platos?", "Where do you put the plates?"],
          ["Mi madre ___ música cuando cocina.", "My mother puts on music when she cooks."],
          ["En Navidad mi familia y yo ___ un árbol en el salón.", "At Christmas my family and I put a tree in the living room."],
          ["¿Por qué no ___ la mesa, chicos?", "Why don't you guys set the table?"],
          ["Los camareros ___ las sillas en la terraza.", "The waiters put the chairs on the terrace."],
        ],
      },
    },
    {
      id: "conocer", lemma: "conocer", gloss: "to know (people, places)",
      notes: "yo conozco; the rest is regular. For a person, add a: conozco a tu hermano. For facts and skills, use saber.",
      present: "conozco, conoces, conoce, conocemos, conocéis, conocen",
      sentences: {
        present: [
          ["No ___ a nadie en esta ciudad.", "I don't know anyone in this city."],
          ["¿___ a mi hermano?", "Do you know my brother?"],
          ["Mi jefe ___ bien Madrid.", "My boss knows Madrid well."],
          ["Mi mujer y yo ___ un restaurante muy bueno.", "My wife and I know a very good restaurant."],
          ["¿___ este barrio?", "Do you (all) know this neighborhood?"],
          ["Mis abuelos ___ a todos en el pueblo.", "My grandparents know everyone in the village."],
        ],
      },
    },
    {
      id: "pensar", lemma: "pensar", gloss: "to think",
      notes: "e → ie when stressed (pienso, piensas, piensa, piensan). pensar + infinitive = to plan to; pensar en = to think about.",
      present: "pienso, piensas, piensa, pensamos, pensáis, piensan",
      sentences: {
        present: [
          ["___ que tienes razón.", "I think you're right."],
          ["¿Qué ___ de mi idea?", "What do you think of my idea?"],
          ["Mi hermana ___ mucho en su futuro.", "My sister thinks a lot about her future."],
          ["Mi novio y yo ___ viajar en agosto.", "My boyfriend and I are planning to travel in August."],
          ["¿Qué ___ hacer mañana?", "What are you (all) planning to do tomorrow?"],
          ["Mis padres ___ que trabajo demasiado.", "My parents think I work too much."],
        ],
      },
    },
    {
      id: "dormir", lemma: "dormir", gloss: "to sleep",
      notes: "o → ue when stressed (duermo, duermes, duerme, duermen). dormir la siesta = to take a nap.",
      present: "duermo, duermes, duerme, dormimos, dormís, duermen",
      sentences: {
        present: [
          ["Normalmente ___ ocho horas.", "I normally sleep eight hours."],
          ["¿___ bien en este hotel?", "Do you sleep well in this hotel?"],
          ["El bebé ___ toda la noche.", "The baby sleeps through the night."],
          ["En verano mi marido y yo ___ con la ventana abierta.", "In summer my husband and I sleep with the window open."],
          ["¿___ la siesta todos los días?", "Do you (all) take a nap every day?"],
          ["Los gatos ___ casi todo el día.", "Cats sleep almost all day."],
        ],
      },
    },
    {
      id: "pedir", lemma: "pedir", gloss: "to ask for, to order",
      notes: "e → i when stressed (pido, pides, pide, piden). pedir = ask for something; preguntar = ask a question.",
      present: "pido, pides, pide, pedimos, pedís, piden",
      sentences: {
        present: [
          ["Siempre ___ pizza los viernes.", "I always order pizza on Fridays."],
          ["¿Qué ___ de postre?", "What are you ordering for dessert?"],
          ["Mi hijo me ___ dinero cada semana.", "My son asks me for money every week."],
          ["¿___ la cuenta?", "Shall we ask for the check?"],
          ["¿Qué ___ para beber?", "What are you (all) ordering to drink?"],
          ["Los clientes ___ más pan.", "The customers are asking for more bread."],
        ],
      },
    },
    {
      id: "jugar", lemma: "jugar", gloss: "to play (games, sports)",
      notes: "The only u → ue verb (juego, juegas, juega, juegan). jugar al fútbol / a las cartas. For music, use tocar: tocar la guitarra.",
      present: "juego, juegas, juega, jugamos, jugáis, juegan",
      sentences: {
        present: [
          ["___ al fútbol los domingos.", "I play soccer on Sundays."],
          ["¿___ al tenis?", "Do you play tennis?"],
          ["Mi hija ___ con sus amigas en el parque.", "My daughter plays with her friends in the park."],
          ["Mi abuelo y yo ___ a las cartas.", "My grandpa and I play cards."],
          ["¿___ a los videojuegos, chicos?", "Do you guys play video games?"],
          ["Los niños ___ en la calle.", "The children play in the street."],
        ],
      },
    },
    {
      id: "llamarse", lemma: "llamarse", gloss: "to be called (name)", reflexive: true,
      notes: "Reflexive: the pronoun (me, te, se, nos, os, se) goes before the verb, and the blank includes it. ¿Cómo te llamas? = What's your name? (literally, how do you call yourself?)",
      present: "me llamo, te llamas, se llama, nos llamamos, os llamáis, se llaman",
      sentences: {
        present: [
          ["Hola, ___ Ana.", "Hi, my name is Ana."],
          ["¿Cómo ___?", "What's your name?"],
          ["Mi perro ___ Toby.", "My dog's name is Toby."],
          ["Mi hermana y yo ___ como nuestras abuelas.", "My sister and I are named after our grandmothers."],
          ["¿Cómo ___ vosotros?", "What are your names (all of you)?"],
          ["Mis hijos ___ Pablo y Lucía.", "My children are called Pablo and Lucía."],
        ],
      },
    },
    {
      id: "hablar", lemma: "hablar", gloss: "to speak, to talk", regular: true,
      notes: "Regular -ar verb: the model for most verbs. In the preterite, watch the accents: hablo (I speak) vs habló (he spoke); hablamos is both present and past.",
      sentences: {
        present: [
          ["___ un poco de español.", "I speak a little Spanish."],
          ["¿___ inglés?", "Do you speak English?"],
          ["¿Usted ___ francés?", "Do you (formal) speak French?"],
          ["En casa ___ español e inglés.", "At home we speak Spanish and English."],
          ["¿De qué ___?", "What are you (all) talking about?"],
          ["Mis abuelos ___ muy despacio.", "My grandparents speak very slowly."],
        ],
        preterite: [
          ["Ayer ___ con tu hermano.", "Yesterday I talked with your brother."],
          ["¿___ con el médico?", "Did you talk with the doctor?"],
          ["Mi jefa ___ durante una hora.", "My boss spoke for an hour."],
          ["Anoche mi madre y yo ___ por teléfono.", "Last night my mother and I talked on the phone."],
          ["¿___ con el profesor?", "Did you (all) talk with the teacher?"],
          ["Mis primos ___ toda la noche.", "My cousins talked all night."],
        ],
      },
    },
    {
      id: "trabajar", lemma: "trabajar", gloss: "to work", regular: true,
      notes: "Regular -ar verb, like hablar.",
      sentences: {
        present: [
          ["___ en un hospital.", "I work in a hospital."],
          ["¿Dónde ___?", "Where do you work?"],
          ["Mi madre ___ desde casa.", "My mother works from home."],
          ["Mi compañero y yo ___ en la misma oficina.", "My coworker and I work in the same office."],
          ["¿___ los sábados?", "Do you (all) work on Saturdays?"],
          ["Mis hermanos ___ en un restaurante.", "My brothers work in a restaurant."],
        ],
      },
    },
    {
      id: "comer", lemma: "comer", gloss: "to eat", regular: true,
      notes: "Regular -er verb: the model for -er verbs. Preterite: comí, comió (accents on the last syllable).",
      sentences: {
        present: [
          ["No ___ carne.", "I don't eat meat."],
          ["¿Qué ___ normalmente en el desayuno?", "What do you usually eat for breakfast?"],
          ["Mi gato ___ demasiado.", "My cat eats too much."],
          ["Los domingos mi familia y yo ___ juntos.", "On Sundays my family and I eat together."],
          ["¿A qué hora ___ en vuestra casa?", "What time do you (all) eat at your place?"],
          ["En España muchas personas ___ a las tres.", "In Spain many people eat lunch at three."],
        ],
        preterite: [
          ["Hoy ___ en un restaurante mexicano.", "Today I ate at a Mexican restaurant."],
          ["¿Ya ___?", "Have you eaten yet?"],
          ["Mi perro se ___ mi sándwich.", "My dog ate my sandwich."],
          ["El domingo mis amigos y yo ___ paella.", "On Sunday my friends and I ate paella."],
          ["¿Qué ___ en la boda?", "What did you (all) eat at the wedding?"],
          ["Los invitados ___ todo el pastel.", "The guests ate the whole cake."],
        ],
      },
    },
    {
      id: "vivir", lemma: "vivir", gloss: "to live", regular: true,
      notes: "Regular -ir verb: like comer except nosotros (vivimos) and vosotros (vivís).",
      sentences: {
        present: [
          ["___ en un apartamento pequeño.", "I live in a small apartment."],
          ["¿Dónde ___?", "Where do you live?"],
          ["Mi tía ___ en Buenos Aires.", "My aunt lives in Buenos Aires."],
          ["Mi pareja y yo ___ cerca del mar.", "My partner and I live near the sea."],
          ["¿___ juntos?", "Do you (all) live together?"],
          ["Mis abuelos ___ en el campo.", "My grandparents live in the countryside."],
        ],
        preterite: [
          ["___ dos años en Chile.", "I lived in Chile for two years."],
          ["¿Cuánto tiempo ___ en Londres?", "How long did you live in London?"],
          ["Mi bisabuela ___ cien años.", "My great-grandmother lived to a hundred."],
          ["Mi familia y yo ___ en Miami hasta 2015.", "My family and I lived in Miami until 2015."],
          ["¿___ juntos en la universidad?", "Did you (all) live together in college?"],
          ["Mis abuelos ___ toda su vida en el mismo pueblo.", "My grandparents lived their whole lives in the same village."],
        ],
      },
    },
  ];

  var verbs = [], sentences = [];
  VERBS.forEach(function (v) {
    var conj = {};
    ["present", "preterite"].forEach(function (tense) {
      // A table only for the tenses drilled: a regular verb's could be generated for both.
      var list = !v.sentences[tense] ? null : v[tense] ? split(v[tense]) : v.regular ? regular(v.lemma, tense) : null;
      if (!list) return;
      conj[tense] = {};
      PERSONS.forEach(function (p, i) { conj[tense][p] = [list[i]]; });
    });
    var verb = { id: v.id, lemma: v.lemma, gloss: v.gloss, notes: v.notes, conj: conj };
    if (v.reflexive) verb.reflexive = true;
    verbs.push(verb);
    Object.keys(v.sentences).forEach(function (tense) {
      v.sentences[tense].forEach(function (s, i) {
        sentences.push({ id: v.id + "-" + tense + "-" + PERSONS[i], verbId: v.id, tense: tense, person: PERSONS[i], text: s[0], english: s[1] });
      });
    });
  });

  root.SPANISH_CONJUGATION = { verbs: verbs, sentences: sentences };
})(typeof window !== "undefined" ? window : globalThis);
