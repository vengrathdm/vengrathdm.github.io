/* Darkon: Korona Popiołu — teksty i ich miejsca na osi czasu (adaptacja silnika 3D).
   `at(id, sec)` to chwila: `sec` sekund od początku części `id`
   (hero · in · ch1 · ch2 · ch3 · out · finale · return). */
export function buildContent(at, end) {
  /* ---- Rozdziały (karta obrazu, dolna szyna, okno oryginału) ---- */
  const CHAPTERS = [
    {
      start: at('ch1', 0.35), end: at('ch2'),
      cardCaption: 'I/III, Żelazna Korona, 749 BC',
      thumb: 'assets/paintings/consummation-thumb.webp',
      overlay: {
        year: '749 BC',
        title: 'Żelazna Korona Avernusu',
        label: ['Olej na płótnie', '131 × 194 cm', 'Galeria Skarbca, Zamek Avernus'],
        image: 'assets/paintings/consummation.webp',
        alt: 'Żelazna Korona Avernusu: monumentalne Il Aluk i orszak Króla-Lisza Azalina Rexa na kamiennym moście pod czarną granią zamku.',
        text: [
          'Złote przedwieczorne światło nad granitowymi nabrzeżami Il Aluk. Przez wieloprzęsłowy most przejeżdża w szkarłacie Król-Lisz Azalin Rex w otoczeniu czarnych pancernych Kargatu. Tylko poszarpana grań Zamku Avernus na horyzoncie pozostaje dzika i obojętna.',
          'Pierwsze i największe z trzech płócien z prywatnej galerii Avernusu. Namalowane w szczytowym okresie żelaznego pokoju Darkonu, gdy Księga Imion wymazywała przeszłość przybyszów, a całe królestwo pracowało nieświadomie na królewski plan ucieczki z Ravenloftu.',
        ],
      },
    },
    {
      start: at('ch2'), end: at('ch3'),
      cardCaption: 'II/III, Godzina Requiem, 750 BC',
      thumb: 'assets/paintings/destruction-thumb.webp',
      overlay: {
        year: '750 BC',
        title: 'Godzina Requiem',
        label: ['Olej na płótnie', '102 × 162 cm', 'Galeria Skarbca, Zamek Avernus'],
        image: 'assets/paintings/destruction.webp',
        alt: 'Godzina Requiem: to samo Il Aluk rozdarte szmaragdową burzą nekrotyczną, walący się most i bezgłowy kamienny strażnik.',
        text: [
          'Ta sama przystań rzeczna pod nawałnicą Requiem. Z centralnej wieży Il Aluk wybucha szmaragdowo-fioletowy słup Aparatury Zagłady, kamienny most zapada się pod uciekającymi, a nad płonącą kolumnadą kroczy kolosalny posąg wojownika z odciętą głową.',
          'W jednej godzinie roku 750 Kalendarza Barovii eksperyment Firana Zal’honana oddzielił dusze mieszkańców stolicy od ich ciał. Tętniąca życiem metropolia zmieniła się w Nekropolię — martwą strefę spowitą śmiercionośnym Całunem.',
        ],
      },
    },
    {
      start: at('ch3'), end: at('out'),
      cardCaption: 'III/III, Całun i Łza Króla, 751 BC',
      thumb: 'assets/paintings/desolation-thumb.webp',
      overlay: {
        year: '751 BC',
        title: 'Całun i Łza Króla',
        label: ['Olej na płótnie', '102 × 162 cm', 'Galeria Skarbca, Zamek Avernus'],
        image: 'assets/paintings/desolation.webp',
        alt: 'Całun i Łza Króla: wymarłe ruiny Il Aluk we mgle pod księżycem i nieruchomą złotą kometą.',
        text: [
          'Noc nad wymarłą doliną, z księżycem i nieruchomą złotą kometą — Łzą Króla — zatrzymaną w połowie upadku nad granią Avernusu. Żywych już tu nie ma. Na pierwszym planie stoi ostatnia opleciona bluszczem kolumna z kruczym gniazdem na głowicy.',
          'Ostatnie płótno tryptyku, jedyne pozbawione żywej ludzkiej sylwetki. Tron Azalina Rexa stoi opuszczony, rywalizujące dwory szarpią resztki prowincji, a na brzegach domeny gęstnieje Mgła gotowa połknąć całe dziedzictwo Króla-Lisza.',
        ],
      },
    },
  ];

  /* Karta w prawym górnym rogu chowa się, gdy kamera przechodzi między płótnami. */
  const CARD_RANGES = [
    [at('ch1', 1.3), at('ch1', 11.8)],
    [at('ch2', 1.3), at('ch2', 8.9)],
    [at('ch3', 5.6), at('ch3', 9.6)],
  ];

  /* Dolna szyna rozdziałów widoczna od wejścia w pierwsze płótno do wyjścia z trzeciego. */
  const RAIL_RANGE = [at('ch1', 0.35), at('out', 0.4)];

  /* ---- Sceny (napisy nad filmem) ---- */
  const SCENES = [
    {
      id: 'hero', type: 'title', ranges: [[0, at('in', 1.6)], [at('return', 4.84), end + 1]],
      label: 'Zamek Avernus · Kronika Darkonu, 579–751 BC', title: 'Korona<br>Popiołu',
      body: 'Trzy płótna. Jedno królestwo. Cały żywot imperium Króla-Lisza w jednym przewinięciu.', width: 256, phoneWidth: 248,
    },
    {
      id: 'ch1', type: 'title', range: [at('ch1', 1.3), at('ch1', 3.8)],
      label: 'Il Aluk · Rok 749 BC', title: 'Żelazna Korona<br>Avernusu',
      body: 'Granit i marmur aż po horyzont. Księga Imion w każdej kancelarii. Państwo, które kupiło porządek za cudzą pamięć.', width: 256, phoneWidth: 312,
    },
    {
      id: 'conqueror', type: 'title', range: [at('ch1', 4.9), at('ch1', 7.3)],
      label: 'Firan Zal’honan · Rex Darkoni', title: 'Król-Lisz',
      body: 'Przemierza most w szkarłacie i kutym żelazie, pod strażą Kargatu. Nikt w kłaniającym się tłumie nie patrzy w stronę cytadeli.', width: 256, phoneWidth: 312,
    },
    { id: 'sky', type: 'center', range: [at('ch1', 12.5), at('ch2', 0.5)], text: 'Wtem niebo nad Il Aluk pęka.', phoneWidth: 308 },
    {
      id: 'ch2', type: 'title', range: [at('ch2', 1.3), at('ch2', 4.3)],
      label: 'Il Aluk · Rok 750 BC', title: 'Godzina Requiem',
      body: 'Ta sama rzeka. Ten sam most. Aparatura Zagłady Azalina rozrywa duszę od ciała, a przęsła walą się pod uciekającymi.', width: 256, phoneWidth: 332,
    },
    {
      id: 'statue', type: 'title', range: [at('ch2', 5.9), at('ch2', 8.9)],
      label: 'Straż Avernusu · Rok 750 BC', title: 'Bezgłowy<br>strażnik',
      body: 'Kamienny kolos wciąż kroczy naprzód z uniesioną tarczą. Jego głowa już runęła w nurt. Nie ma już kogo bronić.', width: 256, phoneWidth: 312,
    },
    { id: 'water', type: 'center', range: [at('ch2', 9.9), at('ch3', 3.4)], text: 'A potem — przez bardzo długi czas — tylko Całun i Mgła.', phoneWidth: 224 },
    {
      id: 'ch3', type: 'title', range: [at('ch3', 5.6), at('ch3', 7.3)],
      label: 'Nekropolia · Rok 751 BC', title: 'Całun i Łza<br>Króla',
      body: 'Na płótnie nie pozostał żaden żywy człowiek. Nad granią zamarła złota kometa. Szron i bluszcz przejmują marmur.', width: 256, phoneWidth: 320,
    },
    {
      id: 'column', type: 'title', range: [at('ch3', 7.6), at('ch3', 9.6)],
      label: 'Ruiny Il Aluk · Rok 751 BC', title: 'Ostatnia kolumna',
      body: 'Jedna kolumna stoi tam, gdzie biło serce stolicy. Na jej głowicy uwił gniazdo kruk — jedyna rzecz, którą tu jeszcze wznoszono.', width: 256, phoneWidth: 312,
    },
    {
      id: 'finale', type: 'title', range: [at('out', 3.9), at('return', 0.55)],
      label: 'Darkon · Domena Grozy Ravenloft', title: 'Każdy tyran wierzy, <br class="wide">że przechytrzy Mgłę.',
      body: 'Azalin Rex poświęcił całe królestwo, by uciec ze swej klatki. Tron w Avernusie stoi pusty — i czeka na śmiałków.', width: 256, phoneWidth: 320,
      bodyRange: [at('out', 3.9), at('finale', 3.1)],
    },
  ];

  const AGAIN_RANGE = [at('finale', 3.1), at('return', 0.55)];
  const AGAIN_MS = 5200;
  const HINT_AGAIN_RANGE = [at('out', 3.9), at('return', 4.84)];
  const TOUCH_RANGES = [[0, at('in', 1.2)], [at('out', 4.2), at('return', 0.9)], [at('return', 4.84), end + 1]];

  return { CHAPTERS, CARD_RANGES, RAIL_RANGE, SCENES, AGAIN_RANGE, AGAIN_MS, HINT_AGAIN_RANGE, TOUCH_RANGES };
}
