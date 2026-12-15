/* Echtra campaign data mapped to the Sons of Azalin dossier schema. Unprovided game statistics remain unset. */
function deepFreeze(value){if(value&&typeof value==="object"&&!Object.isFrozen(value)){Object.values(value).forEach(deepFreeze);Object.freeze(value)}return value}
const campaignData={characters:[
  {
    "n": "Feichin",
    "k": "Jeleń o żółtych oczach · Żółte oczy · Blizna na ustach · Nie pije",
    "img": "/echtra-midst-the-sidhe/res/portraits/feichin.png",
    "poleg": false,
    "status": "Aktywna",
    "player": "",
    "classes": "Klasa nieustalona",
    "race": "Pochodzenie nieustalone",
    "bio": [
      "Wysoki, uśmiechnięty, z blizną na ustach i kręconymi włosami w czerni i bieli. Wygląda na trzydzieści kilka lat, ale oczy świecą mu żółcią tam, gdzie nie sięga światło ogniska. W noc Samhain przyszedł w masce z jelenich czaszki, przebrany za Cernunnosa. Je za dziesięciu, ale nie tknie ani kropli miodu.",
      "Wchodzi w tłum z rozpędem: pcha sanie dzieciom, zamiast przejść obok, i z miejsca wybiera, co zje.",
      "Towarzyszy mu Maeve, od zawsze o krok za nim.",
      "Ma siostrę z długimi czarnymi warkoczami, którą spotkali przy statku w Cuilfeorna.",
      "Pomocną dłoń podał Drogonowi, choć nie zawsze udaje się ją utrzymać."
    ],
    "description": "Wysoki, uśmiechnięty, z blizną na ustach i kręconymi włosami w czerni i bieli. Wygląda na trzydzieści kilka lat, ale oczy świecą mu żółcią tam, gdzie nie sięga światło ogniska. W noc Samhain przyszedł w masce z jelenich czaszki, przebrany za Cernunnosa. Je za dziesięciu, ale nie tknie ani kropli miodu.",
    "impression": "Wchodzi w tłum z rozpędem: pcha sanie dzieciom, zamiast przejść obok, i z miejsca wybiera, co zje.",
    "ties": [
      "Towarzyszy mu Maeve, od zawsze o krok za nim.",
      "Ma siostrę z długimi czarnymi warkoczami, którą spotkali przy statku w Cuilfeorna.",
      "Pomocną dłoń podał Drogonowi, choć nie zawsze udaje się ją utrzymać."
    ],
    "level": null,
    "hp": null,
    "ac": null,
    "speed": null,
    "stats": [],
    "items": []
  },
  {
    "n": "Maeve",
    "k": "Córka wiedźm · Kruki · Dziwne oczy · Nerwowa",
    "img": "/echtra-midst-the-sidhe/res/portraits/maeve.png",
    "poleg": false,
    "status": "Aktywna",
    "player": "",
    "classes": "Klasa nieustalona",
    "race": "Pochodzenie nieustalone",
    "bio": [
      "Pozornie humanoidalna, ale im dłużej się jej przyglądać, tym wyraźniej widać, że niekoniecznie. Wysoka, przygarbiona, ze szponami zamiast paznokci i oczami, które mienią się barwami niewystępującymi u ludzi. Na Samhain: płaszcz z krucich piór i drewniana maska z dziobem. Zawsze patrzy trochę za ciebie.",
      "Odskakuje przed dzieckiem w dyni szczerze, nie na żarty, a potem wręcza mu słodycze.",
      "Jej matkami są stare wiedźmy. Jej siostry są nieśmiertelne, dopóki żyje jedna z nich.",
      "Odebrała przekaz w świątyni Cailleach.",
      "Nie rusza się daleko od Feichina."
    ],
    "description": "Pozornie humanoidalna, ale im dłużej się jej przyglądać, tym wyraźniej widać, że niekoniecznie. Wysoka, przygarbiona, ze szponami zamiast paznokci i oczami, które mienią się barwami niewystępującymi u ludzi. Na Samhain: płaszcz z krucich piór i drewniana maska z dziobem. Zawsze patrzy trochę za ciebie.",
    "impression": "Odskakuje przed dzieckiem w dyni szczerze, nie na żarty, a potem wręcza mu słodycze.",
    "ties": [
      "Jej matkami są stare wiedźmy. Jej siostry są nieśmiertelne, dopóki żyje jedna z nich.",
      "Odebrała przekaz w świątyni Cailleach.",
      "Nie rusza się daleko od Feichina."
    ],
    "level": null,
    "hp": null,
    "ac": null,
    "speed": null,
    "stats": [],
    "items": []
  },
  {
    "n": "Drogon",
    "k": "Czarny smok w jelenich rogach · Dragonborn · Łuski w fiolet · Czujny",
    "img": "/echtra-midst-the-sidhe/res/portraits/drogon.png",
    "poleg": false,
    "status": "Aktywna",
    "player": "",
    "classes": "Klasa nieustalona",
    "race": "Pochodzenie nieustalone",
    "bio": [
      "Młody dragonborn, jak na smocze lata prawie dorosły. Smukły i wysoki, ma czarne łuski w fioletowe plamy. Na festyn przypiął do rogów gałęzie i przebrał się za zwykłego jelenia. Trzyma się na uboczu, obserwuje, kto przybywa, i zauważa to, czego inni nie dostrzegają.",
      "Odwraca talerz z pieczonym prosiakiem, żeby nie patrzył na dziewczyny, gdy je jedzą.",
      "Zdjęto z niego klątwę (nie obyło się bez bólu).",
      "Czuje związek z ziemią silniejszy niż większość śmiertelników.",
      "Wraca do domu, który od dwóch lat wygląda inaczej, niż go zostawił."
    ],
    "description": "Młody dragonborn, jak na smocze lata prawie dorosły. Smukły i wysoki, ma czarne łuski w fioletowe plamy. Na festyn przypiął do rogów gałęzie i przebrał się za zwykłego jelenia. Trzyma się na uboczu, obserwuje, kto przybywa, i zauważa to, czego inni nie dostrzegają.",
    "impression": "Odwraca talerz z pieczonym prosiakiem, żeby nie patrzył na dziewczyny, gdy je jedzą.",
    "ties": [
      "Zdjęto z niego klątwę (nie obyło się bez bólu).",
      "Czuje związek z ziemią silniejszy niż większość śmiertelników.",
      "Wraca do domu, który od dwóch lat wygląda inaczej, niż go zostawił."
    ],
    "level": null,
    "hp": null,
    "ac": null,
    "speed": null,
    "stats": [],
    "items": []
  },
  {
    "n": "Grunmor",
    "k": "Starszy krasnolud o długiej brodzie · Krasnolud · Zielarz · Znawca kamienia",
    "img": "/echtra-midst-the-sidhe/res/portraits/grunmor.png",
    "poleg": false,
    "status": "Aktywna",
    "player": "",
    "classes": "Klasa nieustalona",
    "race": "Pochodzenie nieustalone",
    "bio": [
      "Niewysoki, spracowane dłonie, krzaczaste brwi i rudawe włosy zaczesane w warkocz. Nosi brodę splecioną w długą plecionkę i mnóstwo flakonów z drobnymi remedium. Wygląda groźnie do chwili, aż się odezwie. Wtedy okazuje się wyjątkowo sympatyczny.",
      "Odmawia przebrania, bo jest „za stary”. Straszy samym wyglądem, a dzieciom rozdaje owoce z torby i opowiada, jak to bywało.",
      "Gdy patrzy na zrujnowaną twierdzę, liczy, ile pracy i kamienia trzeba, by ją odbudować.",
      "Jego opowieści zaczynają się po pierwszym lokalnym piwie."
    ],
    "description": "Niewysoki, spracowane dłonie, krzaczaste brwi i rudawe włosy zaczesane w warkocz. Nosi brodę splecioną w długą plecionkę i mnóstwo flakonów z drobnymi remedium. Wygląda groźnie do chwili, aż się odezwie. Wtedy okazuje się wyjątkowo sympatyczny.",
    "impression": "Odmawia przebrania, bo jest „za stary”. Straszy samym wyglądem, a dzieciom rozdaje owoce z torby i opowiada, jak to bywało.",
    "ties": [
      "Gdy patrzy na zrujnowaną twierdzę, liczy, ile pracy i kamienia trzeba, by ją odbudować.",
      "Jego opowieści zaczynają się po pierwszym lokalnym piwie."
    ],
    "level": null,
    "hp": null,
    "ac": null,
    "speed": null,
    "stats": [],
    "items": []
  },
  {
    "n": "Caiden",
    "k": "Strażnik z Airthin · Airthin · Czarny Kruk · Miecze",
    "img": "/echtra-midst-the-sidhe/res/portraits/caden.png",
    "poleg": false,
    "status": "Aktywna",
    "player": "",
    "classes": "Klasa nieustalona",
    "race": "Pochodzenie nieustalone",
    "bio": [
      "Młody, jasnowłosy, o błękitnych oczach, w kolczudze i z dwoma krótkimi mieczami przy pasie. Na plecach peleryna z herbem plemienia Czarnego Kruka. Strażnik z Airthin, który nie rozstaje się z beczułką airthińskiego miodu pitnego i lubi być tam, gdzie się coś dzieje.",
      "Na Samhain jako wielki plaster miodu, później zdejmuje kostium, bo nie dało się w nim jeść. Częstuje miodem każdego.",
      "Przegrał pojedynek z mistrzem areny, a potem go przepił.",
      "Sam zdobył jelenie poroże, nikogo przy tym nie zabijając.",
      "Zna zaskakująco wiele języków jak na wiejskiego strażnika."
    ],
    "description": "Młody, jasnowłosy, o błękitnych oczach, w kolczudze i z dwoma krótkimi mieczami przy pasie. Na plecach peleryna z herbem plemienia Czarnego Kruka. Strażnik z Airthin, który nie rozstaje się z beczułką airthińskiego miodu pitnego i lubi być tam, gdzie się coś dzieje.",
    "impression": "Na Samhain jako wielki plaster miodu, później zdejmuje kostium, bo nie dało się w nim jeść. Częstuje miodem każdego.",
    "ties": [
      "Przegrał pojedynek z mistrzem areny, a potem go przepił.",
      "Sam zdobył jelenie poroże, nikogo przy tym nie zabijając.",
      "Zna zaskakująco wiele języków jak na wiejskiego strażnika."
    ],
    "level": null,
    "hp": null,
    "ac": null,
    "speed": null,
    "stats": [],
    "items": []
  },
  {
    "n": "Sigrun",
    "k": "Elfka, druidka · Elfka · Druidka",
    "img": "/echtra-midst-the-sidhe/res/portraits/sigrun.png",
    "poleg": false,
    "status": "Aktywna",
    "player": "",
    "classes": "Klasa nieustalona",
    "race": "Pochodzenie nieustalone",
    "bio": [
      "Elfka i druidka.",
      "Elfka, druidka."
    ],
    "description": "Elfka i druidka.",
    "impression": "Elfka, druidka.",
    "ties": [],
    "level": null,
    "hp": null,
    "ac": null,
    "speed": null,
    "stats": [],
    "items": []
  }
],chronicle:[
  {
    "akt": "ROZDZIAŁ I",
    "tyt": "Noc Samhain",
    "s": [
      {
        "t": "Samhain w Cuilfeorna",
        "num": "S001",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=okmE5gE2KnA"
        ],
        "txt": "Samhain! Ognie, muzyka, jedzenie, przebrania i mnóstwo ludzi, którzy najwyraźniej uznali, że najlepszym sposobem na uczczenie końca roku jest hałasowanie do późna. Poznałam kilka interesujących dwunogów. Jeden przebrał się za plaster miodu, inny wolał nie przebierać się wcale, a jeszcze inny wyglądał jak jeleń. Bardzo rozsądnie. Rogi są przydatne. Ja miałam nadzieję na spokojny wieczór, ale coś mi mówi, że ta drużyna nie będzie spokojna. Co za szczęście, że jestem taka senna.\n\n• Pierwsze spotkanie bohaterów\n\n• Caiden częstuje wszystkich miodem z Airthin\n\n• Opowieści przy uczcie"
      }
    ]
  },
  {
    "akt": "ROZDZIAŁ II",
    "tyt": "Comairle",
    "s": [
      {
        "t": "Rozkazy arcydruida",
        "num": "S002",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=rZcPbs-0tGg"
        ],
        "txt": "Zaczęliśmy naszą wyprawę przez zimowe pustkowia. Śnieg, mróz, wilki i inne stworzenia, które najwyraźniej nie wiedzą, że można po prostu położyć się i odpocząć. Dwunogi miały do wykonania ważne zadanie i bardzo dużo rzeczy do spakowania. Spotkaliśmy też gospodarzy, którzy zapewnili nam dach nad głową. Miło z ich strony. Zdecydowanie powinniśmy częściej odwiedzać ludzi, którzy mają wolne łóżka i ciepłe jedzenie.\n\n• Zadanie: dotrzeć do Comairle\n\n• Ciepłe ubrania na drogę"
      },
      {
        "t": "Duch w drzewie",
        "num": "S003",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=2jeYEBFzJEE"
        ],
        "txt": "W starym lesie spotkaliśmy druidów i ich wielkie wiewiórki. Wiewiórki były urocze. Druidzi również, choć trochę mniej puszyści. Poprosili nas o pomoc w sprawie ducha, który zamieszkał w drzewie i zaczął psuć równowagę lasu. Dwunogi poszły, pokonały ducha i wróciły z magicznym łukiem oraz przypinkami chroniącymi przed zimnem. Druidzi obiecali odprowadzić nas bliżej celu. Lubię, kiedy ktoś zna drogę i nie oczekuje, że będę ją wyznaczać."
      },
      {
        "t": "Karczma i miasto",
        "num": "S004",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=HH_NOEVhntA"
        ],
        "txt": "Dotarliśmy do Comairle. Miasto! Tyle zapachów, tyle uliczek, tyle miejsc, w których można się zgubić i znaleźć coś do jedzenia. Część drużyny poszła do wieży magów szukać wiedzy o fejach i innych osobliwościach, a Grunmore zajął się swoimi sprawami. Była też próba sprzedania głowy potwora. Nie wiem, dlaczego ktoś chciałby mieć głowę potwora, ale najwyraźniej istnieją kolekcjonerzy o bardzo szczególnych gustach."
      },
      {
        "t": "Księga i wieża",
        "num": "S005",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=KnvcbjMQmRA"
        ],
        "txt": "Próbowaliśmy zdjąć z Drogona klątwę, która więziła jego wspomnienia. Wróciło ich jednak tak dużo i tak gwałtownie, że biedny chłopak niemal się rozsypał. Fakin przejął część tego ciężaru, ratując mu życie, choć Drogon nie był zachwycony. Dwunogi potrafią być naprawdę dziwne: ktoś wyciąga cię znad przepaści, a ty masz do niego pretensje, że cię dotknął. Później pojawił się Dziad Mróz i poprosił nas o pomoc w rozdaniu słodyczy dzieciom. Były też cienie, które wyglądały jak dzieci. Dostały słodycze i żarty. Nie jestem pewna, co było dla nich gorsze."
      },
      {
        "t": "Zdjęcie klątwy",
        "num": "S006",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=GOEm5CHliJg"
        ],
        "txt": "Wyruszyliśmy do Ertin, żeby spotkać się z Deirdre, arcydruidką, która zapadła w dziwny, głęboki sen. Jej kruk zachowywał się jeszcze dziwniej niż zwykle i powtarzał coś o wodzie księżycowej. Mieliśmy zdobyć ją z rzeki w odpowiednim czasie, żeby spróbować pomóc druidce. Po drodze dowiedzieliśmy się, że jej stan trwa już od jakiegoś czasu, a mieszkańcy nie potrafią jej obudzić. Nie rozumiem, dlaczego wszyscy tak bardzo martwią się o sen. Ja śpię regularnie i nikt nie urządza z tego narady."
      }
    ]
  },
  {
    "akt": "ROZDZIAŁ III",
    "tyt": "Najdłuższa Noc",
    "s": [
      {
        "t": "Krąg proroków",
        "num": "S007",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=nZVu21dWy0c"
        ],
        "txt": "Wróciliśmy do sprawy zaginionej uczennicy Aodhana. Żeby ją odnaleźć, musieliśmy wejść do lasu i dogadać się z feją, która postanowiła zatrzymać ją dla siebie. Feja zażądała fioletowej trawy, która zmieniała kolor i najwyraźniej nie chciała współpracować. Na szczęście Maeve znalazła sposób, żeby ją uśpić i zerwać bez psucia jej barwy. Uczennica wróciła do domu, a druid zgodził się ruszyć z nami. Było też trochę napięcia między Fakinem a Drogonem. Zaczynam podejrzewać, że ich przyjaźń wymaga więcej drzemek i mniej rozmów."
      },
      {
        "t": "Arena i Rada",
        "num": "S008",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=ui7Jgjbqncw"
        ],
        "txt": "Druidzi w końcu mogli ruszyć na Radę, bo odnaleźliśmy uczennicę. Po drodze i przy spotkaniu z nimi było dużo rozmów o zimie, Starusze i tym, co może się wydarzyć, jeśli niczego nie zrobimy. Fakin i Drogon znów znaleźli powód, żeby się na siebie obrazić. Jeden z nich dostał nawet magicznym pociskiem w twarz. Nie wiem, czy to część ich zwyczajów, ale wygląda na to, że tak. Za wykonane zadanie dostaliśmy magiczny sztylet. Ładny. Ostry. Nie nadaje się do przytulania.\n\n• Przewodnik Aodan\n\n• Zadanie: powstrzymać wieczną zimę\n\n• 400 złota dla każdego"
      },
      {
        "t": "Droga na północ",
        "num": "S009",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=ybfBmvMh-3k"
        ],
        "txt": "Drużyna dostała od króla zadanie związane z wieczną zimą i wyruszyła na północ. Zanim jednak ruszyliśmy, były zakupy, rozmowy i przygotowania. Kaden miał też walkę na arenie, którą przegrał, ale najwyraźniej uznał, że można to nadrobić piciem. W krypcie Staruchy znaleźliśmy umarłych, pułapki, posążek i całkiem sporo skarbów. Kaden uruchomił coś, czego nie powinien, i wrócił z nieco bardziej przypalonymi włosami. Wszyscy przeżyli. To chyba najważniejsza rzecz, choć niektórzy wyglądali, jakby woleli zostać w krypcie."
      },
      {
        "t": "Klejnot w tunelu",
        "num": "S010",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=IO0-yKX3gr8",
          "https://www.youtube.com/watch?v=aiUUrzUBEDo"
        ],
        "txt": "Wydostaliśmy się z krypty, wypowiadając odpowiednie słowa i wspinając się na powierzchnię. Było świeże powietrze, trochę narzekania i rozmowy o tym, kto ile razy machnął bronią. Potem wróciliśmy do Comairle, gdzie drużyna mogła wreszcie zająć się swoimi sprawami. W końcu dotarliśmy do młyna i spotkaliśmy Thornlinga. Nie był szczególnie gościnny. Walka była nieprzyjemna, ale udało się go pokonać. Zaczynam rozumieć, że w tej krainie młyny nie służą wyłącznie do mielenia zboża."
      },
      {
        "t": "Wyjście z podziemi",
        "num": "S011",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=SbLCUKJfMm0",
          "https://www.youtube.com/watch?v=Tuctb90gGi4"
        ],
        "txt": "Po wszystkim w Comairle były jeszcze zakupy, świątynie i rozmowy z bogami. Maeve zostawiła ofiary przy ołtarzu Staruchy i pomodliła się o zrozumienie tej dziwnej zimy. Potem wreszcie zaczęliśmy przygotowywać się do wyprawy statkiem. Fakin spotkał się z siostrą, a pożegnanie było długie i trudne. Nie przerywałam. Czasem nawet ja rozumiem, kiedy lepiej nie wtrącać się w cudze uczucia. W końcu wsiedliśmy na pokład kapitana z hakiem i drewnianą nogą. Zasada numer jeden: śpiewać szanty. Zasada numer dwa: słuchać kapitana. Zasada numer trzy: znaleźć miejsce do spania."
      },
      {
        "t": "Poranek w bagiennej chacie",
        "num": "S012",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=KcF5NnA_9Gg"
        ],
        "txt": "Wypłynęliśmy na północ. Kapitan opowiadał o wielkim morskim koniu, a potem zaatakowały nas rekiny. Statek ucierpiał bardziej niż my, co uważam za rozsądny wynik. Podczas rejsu było trochę rozmów, wymiany wiedzy i przygotowywania mikstur. Po dotarciu do skutej lodem krainy ruszyliśmy dalej, kierując się magicznymi wskazówkami. Znaleźliśmy ślady czegoś wielkiego, a także mniejsze ślady, które mogły należeć do kogoś, kto przetrwał w tym zimnie. Dwunogi oczywiście postanowiły sprawdzić, co się stało. Ja sprawdziłabym najpierw, czy w pobliżu jest jaskinia."
      },
      {
        "t": "Świątynia Cailleach",
        "num": "S013",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=6ueHHqDyfuw"
        ],
        "txt": "Na lodowej ziemi znaleźliśmy ślady i coś, co wyglądało na pozostałości po mroźnym stworzeniu. Fakin uznał, że warto to powąchać. Potem nawet spróbował. Nie wiem, czy to odwaga, czy brak rozsądku, ale nie zamierzam go oceniać. Wyruszyliśmy tropem małych śladów, bo mogły prowadzić do kogoś, kto znał te okolice albo miał związek z rodziną Maeve. W międzyczasie pojawiły się kolejne niebezpieczeństwa i walka. Wszyscy mówią o siostrach Maeve, jakby to była sprawa bardzo pilna. Z pewnością jest. Ale czy ktoś pomyślał o tym, że można rozwiązywać problemy po krótkiej drzemce?\n\n• Przekaz dla Maeve\n\n• Poroże zdobyte bez zabijania"
      },
      {
        "t": "Statek w Cuilfeorna",
        "num": "S014",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=HxZ0hiGUAog"
        ],
        "txt": "Wiedźmy, siostry, plany i szepty. Dwunogi długo zastanawiały się, jak wywabić jedną z sióstr i nie wpaść prosto w pułapkę całego sabatu. Nie wolno było wypowiadać pewnych imion, co jest dość kłopotliwe, bo przecież imiona są po to, żeby ich używać. Planów było mnóstwo. Ja w tym czasie pilnowałam, żeby nikt nie zajął mi wygodnego miejsca."
      }
    ]
  },
  {
    "akt": "ROZDZIAŁ IV",
    "tyt": "Serce Zimy",
    "s": [
      {
        "t": "Rejs",
        "num": "S015",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=8t-9Ttb4rq4"
        ],
        "txt": "W końcu doszło do spotkania z Matkami. Nie były szczególnie miłe, a ich gościnność pozostawiała wiele do życzenia. Walka była długa i nieprzyjemna, ale Matki przestały być problemem. Siostry Maeve również nie wyszły z tego bez szwanku. Potem dwunogi zajęły się ciałami i szukaniem informacji. Nie rozumiem, dlaczego po walce zawsze trzeba jeszcze tyle sprzątać."
      },
      {
        "t": "Sabat starych wiedźm",
        "num": "S016",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=oEBaiQZXAyQ"
        ],
        "txt": "Okazało się, że siostry Maeve są powiązane w sposób, który sprawia, że trudno je po prostu pokonać. Dopóki jedna z nich żyje, pozostałe nie chcą odejść. Wyruszyliśmy do lodowej iglicy, gdzie znajdowało się Serce Zimy. Spotkaliśmy pradawnego smoka, zniszczyliśmy kryształ i zakończyliśmy tę nienaturalną zimę. To powinno być bardzo dobre zakończenie. Niestety, przy okazji uwolniliśmy smoczycę. Dwunogi znów zrobiły coś wielkiego, a potem odkryły, że wielkie rzeczy mają konsekwencje. Ja bym po prostu nie dotykała kryształów."
      },
      {
        "t": "Lodowa iglica",
        "num": "S017",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=AWs6Jpzfbfo"
        ],
        "txt": "Siostry Maeve ruszyły z nami, a my zaczęliśmy podróż powrotną statkiem. Po drodze docierały do nas wieści o pękających lodowcach i Oku Balora. Dwunogi rozmawiały o tym, co dalej, jakby nie miały już wystarczająco dużo spraw na głowie. Ja znalazłam sobie miejsce, z którego można było oglądać gwiazdy. Morze jest całkiem przyjemne, kiedy nikt nie próbuje nas zjeść."
      },
      {
        "t": "Legowisko",
        "num": "S018",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=1zfOxERZunE"
        ],
        "txt": "Rejs był spokojny. Były rozmowy, odpoczynek i zwykłe pokładowe życie. Zaczęłam nawet podejrzewać, że tym razem uda nam się odbyć podróż bez walki. Oczywiście wtedy zabrzmiał potężny róg i okazało się, że Fomorianie mają inne plany. Dwunogi natychmiast przestały odpoczywać. Szkoda. Zaczynałam już naprawdę dobrze spać."
      },
      {
        "t": "Siostry na pokładzie",
        "num": "S019",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=yO3ngxTvs6E"
        ],
        "txt": "Fomorianie zaatakowali, a my musieliśmy bronić okolicy i jej mieszkańców. Było dużo zamieszania, walki i rozmów o przepowiedniach, Balorze oraz Dula Khanie. Drużyna próbowała zrozumieć, skąd nadciąga zagrożenie i gdzie znajduje się twierdza, której szukamy. Nie wszystko było jasne. Właściwie większość rzeczy nie była jasna. Ale dwunogi wyglądały na przekonane, że jeśli będą wystarczająco długo rozmawiać, świat w końcu sam wyjaśni im swoje plany."
      }
    ]
  },
  {
    "akt": "ROZDZIAŁ V",
    "tyt": "Przełamanie Lodu",
    "s": [
      {
        "t": "Znów w Irgaelii",
        "num": "S020",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=u71sG67Z9CU"
        ],
        "txt": "Były rozmowy o bogactwach, magicznych przedmiotach i tym, co można zrobić z rzeczami, które udało nam się zdobyć. Potem Fakin stracił rękę. To był zdecydowanie mniej przyjemny rodzaj zdobyczy. Ból, leczenie i próby ustalenia, co można z tym zrobić, zajęły sporo czasu. Bardzo współczuję Fakinowi. Mam nadzieję, że ktoś znajdzie sposób, żeby mu pomóc. Trzymanie smakołyków jedną ręką jest przecież wyjątkowo niewygodne."
      },
      {
        "t": "Pomocna dłoń",
        "num": "S021",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=OCRzM-E_mks"
        ],
        "txt": "Fakin wciąż dochodził do siebie po utracie ręki, a my poznaliśmy Lorobellę, leśną druidkę. Okazało się, że córka Grunmora potrzebuje pomocy — ciążyło na niej coś bardzo nieprzyjemnego, związanego z demonem lub klątwą. Grunmore był wyraźnie przejęty sprawą. Nie dziwię mu się. Rodzina jest ważna. Nawet jeśli czasami członkowie rodziny zachowują się jak wyjątkowo głośne, niesforne szczenięta."
      },
      {
        "t": "Demon i ruina",
        "num": "S022",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=YcPF2z_P6M8"
        ],
        "txt": "Pomogliśmy córce Grunmora i udało się uwolnić ją od tego, co ją dręczyło. Lorobella dołączyła do naszej wyprawy. Potem ruszyliśmy dalej, do Kruczej Twierdzy. Były kruki, strażnik i kolejne przeszkody. Na końcu znaleźliśmy broń, której szukaliśmy. Nie będę zgadywać, czym dokładnie była — dwunogi i tak mają wystarczająco dużo przedmiotów, których nazw nie pamiętam. Ważne, że ją znaleźliśmy."
      },
      {
        "t": "Twierdza",
        "num": "S023",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=r0v8ivOPYtg"
        ],
        "txt": "Krucza Twierdza okazała się ruiną, a jej odbudowa kosztowałaby około piętnastu tysięcy sztuk złota. Dwunogi przez chwilę rozważały, czy przypadkiem nie zostać właścicielami bardzo drogiego stosu kamieni. Potem wróciliśmy do Komell i dowiedzieliśmy się więcej o inwazji. Czarna arka Fomorian pojawia się w wielu miejscach i sieje spustoszenie, flota Irgelii jest w rozsypce, a na lądzie wciąż trwa obrona. Wygląda na to, że świat ma kolejny problem. Czy ktoś mógłby go rozwiązać ciszej?"
      }
    ]
  },
  {
    "akt": "ROZDZIAŁ VI",
    "tyt": "Nadchodząca Burza",
    "s": [
      {
        "t": "Raport u króla",
        "num": "S024",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=yUiCJbTuLFQ"
        ],
        "txt": "Zaczęliśmy szukać informacji o Ewanie McLeodzie, dawnym królu i wybrańcu Mananana. Podobno jego grób znajduje się w morskiej jaskini, a dostać się tam można dzięki legendarnemu statkowi. Statek nazywa się Longme Portal. To bardzo ładna nazwa. Biblioteki są całkiem przyjemne, bo można w nich siedzieć w cieple, a książki nie próbują cię zjeść. Zwykle."
      },
      {
        "t": "Statek i ślady oka",
        "num": "S025",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=nqK3XcMh_Os"
        ],
        "txt": "Odwiedziliśmy chatkę Fakina, potem rybaka i wyruszyliśmy do morskiej jaskini. Był tam ogromny konstrukt, którego lepiej było nie budzić, oraz mag związany z Ewanem. Dwunogi poradziły sobie z przeszkodami i dotarły do poszukiwanego statku. Okazało się, że jest zamknięty w butelce. Nie wiem, jak ktoś zmieścił statek w butelce, ale nie będę się czepiać. Sama czasem próbuję zmieścić się w pudełku, które jest zdecydowanie za małe."
      },
      {
        "t": "Jaskinia McLeoda",
        "num": "S026",
        "d": "",
        "yt": [
          "https://youtu.be/7O7-aYdrafg"
        ],
        "txt": "Po opuszczeniu jaskini znaleźliśmy ślady Fomorian i dotarliśmy do ich obozu. Spotkaliśmy Osmandiasa oraz jego obstawę. Fomorianie szukali wiedźm, co oczywiście zainteresowało Maeve. Zamiast grzecznie porozmawiać, drużyna urządziła zasadzkę na patrol. Potem pojawił się pomysł, żeby zwłoki zostawić w bardzo wymownej i niepokojącej ekspozycji. Dwunogi mają naprawdę osobliwe poczucie dekoracji. Przy okazji dowiedzieliśmy się czegoś o pochodzeniu Maeve i jej związku z Osmandiasem. Rodzinne sprawy bywają skomplikowane. Dobrze, że ja mam tylko futerko i skrzydełka."
      },
      {
        "t": "Syn Balora",
        "num": "S027",
        "d": "",
        "yt": [],
        "txt": "Walka z Osmandiasem była nieunikniona. Książę okazał się trudniejszy do pokonania, niż można by sądzić, a kiedy powstał z kamiennym mieczem, zrobiło się naprawdę nieprzyjemnie. Maeve rzucała zaklęcia, reszta drużyny walczyła, a ja starałam się nie zasnąć w najmniej odpowiednim momencie. Po wszystkim zaczęły się rozmowy o zakupach i przygotowaniu zwoju Rozmowa z Umarłymi. Dwunogi chcą zadawać pytania głowie Osmandiasa. Mam nadzieję, że głowa będzie miała ochotę odpowiadać."
      }
    ]
  },
  {
    "akt": "ROZDZIAŁ VII",
    "tyt": "Złe Oko",
    "s": [
      {
        "t": "Na pełne morze",
        "num": "S028",
        "d": "",
        "yt": [
          "https://youtu.be/WRVF35u6yJY"
        ],
        "txt": "Wróciliśmy do króla, zdaliśmy raport i otrzymaliśmy zapłatę. Potem były zakupy, plany i przygotowania do dalszej podróży. Dwunogi chciały wykorzystać Rozmowę z Umarłymi, więc wygląda na to, że nawet po śmierci nie można liczyć na święty spokój. Wyruszyliśmy statkiem przez morze. Na horyzoncie pojawiły się tajemnicze światła, więc zmieniliśmy kurs, żeby nie podpływać do nich zbyt blisko. W końcu zrobiliśmy długi odpoczynek. Nareszcie. Jeśli świat ma się kończyć, to niech przynajmniej poczeka, aż się wyśpię.\n\n• Cel: ziemia Fomorian\n\n• Lądowanie z dala od świateł\n\n• Kolejna sesja: przeprawa"
      }
    ]
  }
]};
if(!Array.isArray(campaignData.characters)||!campaignData.characters.length)throw new Error("Campaign data must include at least one character.");
if(!Array.isArray(campaignData.chronicle))throw new Error("Campaign chronicle data must be an array.");
campaignData.characters.forEach(c=>{if(!c.n||!Array.isArray(c.stats)||!Array.isArray(c.items))throw new Error("Invalid character data: "+(c.n||"unnamed"))});
window.SOA_CAMPAIGN_DATA=deepFreeze(campaignData);
