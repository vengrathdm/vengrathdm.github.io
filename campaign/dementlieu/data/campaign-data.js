// Dane kampanii "In Lieu of Dementlieu" — Heroiczne Fantasy w Faerûnie (D&D 5e)
export const CAMPAIGN_DATA = Object.freeze({
  characters: [
    {
      id: "aelindra",
      name: "Aelindra Valen",
      shortTitle: "Paladynka Korony",
      classes: "Paladynka (Przysięga Korony)",
      race: "Półelfka",
      level: 9,
      player: "Kasia",
      status: "Czempionka Waterdeep",
      tint: "#1a335c",
      img: "./res/portraits/aelindra.jpg",
      hp: 84,
      ac: 20,
      speed: "9 m",
      stats: [18, 12, 16, 11, 14, 18],
      items: [
        {
          name: "Ostrze Jutrzenki",
          type: "Miecz słoneczny (rzadki)",
          icon: "weapon",
          description: "Klinga wykuta w Srebrnej Lunie na cześć Lathandera. Rozprasza iluzje maskarady w promieniu 6 metrów i zadaje dodatkowe obrażenia od światłości."
        },
        {
          name: "Zbroja Lazurowej Straży",
          type: "Zbroja płytowa +1",
          icon: "armor",
          description: "Srebrzysto-złoty pancerz gwardii Waterdeep. Grawerowane pieczęcie chronią przed urokami dworskiej etykiety."
        },
        {
          name: "Tarcza Herbu Valenów",
          type: "Tarcza +1",
          icon: "shield",
          description: "Pozwala raz na krótki odpoczynek przyjąć na siebie cios wymierzony w sojusznika stojącego obok."
        },
        {
          name: "Amulet Złotego Świtu",
          type: "Święty symbol",
          icon: "amulet",
          description: "Dar Kapituły Wschodzącego Słońca. Rozjaśnia mgły pomiędzy Faerûnem a Enklawą Port-a-Lucine."
        },
        {
          name: "Sygnet Zamaskowanego Lorda",
          type: "Relikt dyplomatyczny",
          icon: "ring",
          description: "Otwiera sekretną lożę w Wielkiej Operze i gwarantuje glejt w portach Wybrzeża Mieczy."
        }
      ]
    },
    {
      id: "torin",
      name: "Torin Młotobrody",
      shortTitle: "Kleryk Kuźni",
      classes: "Kleryk (Domena Kuźni)",
      race: "Krasnolud Złoty",
      level: 9,
      player: "Marek",
      status: "Mistrz Kowalstwa",
      tint: "#4a2c18",
      img: "./res/portraits/torin.jpg",
      hp: 88,
      ac: 21,
      speed: "7,5 m",
      stats: [17, 10, 18, 12, 19, 11],
      items: [
        {
          name: "Żar Moradina",
          type: "Młot bojowy +2",
          icon: "weapon",
          description: "Głowica rozgrzewa się do złotej czerwoności przy każdym uderzeniu w konstrukty i nieumarłych."
        },
        {
          name: "Runiczny Pancerz z Cytadeli Adbar",
          type: "Zbroja płytowa odporności",
          icon: "armor",
          description: "Zapewnia odporność na ogień i pozwala Torinowi przekuć zwykły oręż drużyny podczas jednego odpoczynku."
        },
        {
          name: "Hełm Złotego Kowadła",
          type: "Hełm ochronny",
          icon: "helm",
          description: "Chroni umysł przed szeptami Rady Blasku i wzmacnia widzenie w ciemności o 9 metrów."
        },
        {
          name: "Latarnia Wiecznego Paleniska",
          type: "Cudowny przedmiot",
          icon: "amulet",
          description: "Płomień nigdy nie gaśnie — nawet w najgęstszej mgle nad Zatoką Złudzeń."
        },
        {
          name: "Kowalska Sakwa Run",
          type: "Narzędzia mistrzowskie",
          icon: "pack",
          description: "Zestaw grawerski z mithrilu, którym Torin pieczętuje szczeliny planarne."
        }
      ]
    },
    {
      id: "vesper",
      name: "Vesper z Port-a-Lucine",
      shortTitle: "Zawadiaka i Szermierz",
      classes: "Łotr (Zawadiaka)",
      race: "Człowiek",
      level: 9,
      player: "Ola",
      status: "Wygnany Szlachcic",
      tint: "#19324d",
      img: "./res/portraits/vesper.jpg",
      hp: 69,
      ac: 17,
      speed: "9 m",
      stats: [11, 20, 14, 14, 12, 18],
      items: [
        {
          name: "Srebrny Sztych",
          type: "Rapier +2",
          icon: "weapon",
          description: "Słynne ostrze pojedynkowe rodu d'Aurelion. Umożliwia błyskawiczną ripostę po udanym uniku."
        },
        {
          name: "Złota Półmaska Karnawału",
          type: "Cudowny przedmiot",
          icon: "helm",
          description: "Pozwala wyczuć kłamstwo wypowiedziane w trakcie balu oraz zmieniać rysy twarzy raz na świt."
        },
        {
          name: "Szafirowy Dublet Szermierza",
          type: "Ćwiekowana skóra +1",
          icon: "armor",
          description: "Uszyty z jedwabiu przetykanego pajęczym mithrilem. Nie krępuje ruchów podczas akrobacji po dachach."
        },
        {
          name: "Pierścień Podwójnego Echa",
          type: "Pierścień magiczny",
          icon: "ring",
          description: "Pozwala raz na walkę zamienić się miejscami z własnym iluzorycznym sobowtórem."
        },
        {
          name: "Talia Pozłacanych Wytrychów",
          type: "Narzędzia złodziejskie",
          icon: "pack",
          description: "Otwiera skarbce kupców z Amnu oraz tajne przejścia za kulisami Wielkiej Opery."
        }
      ]
    },
    {
      id: "kaelen",
      name: "Kaelen Srebrnoliść",
      shortTitle: "Arcymag Iluzji",
      classes: "Czarodziej (Szkoła Iluzji)",
      race: "Elf Wysoki",
      level: 9,
      player: "Tomek",
      status: "Badacz Splotu",
      tint: "#132952",
      img: "./res/portraits/kaelen.jpg",
      hp: 58,
      ac: 15,
      speed: "9 m",
      stats: [8, 16, 14, 20, 15, 13],
      items: [
        {
          name: "Kostur Astrolabium",
          type: "Kostur tajemny +2",
          icon: "weapon",
          description: "Obrotowe pierścienie z mosiądzu mierzą napięcie Splotu Mystry i pozwalają rzucić Rozproszenie Magii bez komórki czaru."
        },
        {
          name: "Szata Gwiazdozbiorów",
          type: "Szata magiczna",
          icon: "armor",
          description: "Złote konstelacje na kobaltowym aksamicie dodają premię +1 do rzutów obronnych przeciwko czarom."
        },
        {
          name: "Księga Sześciu Zwierciadeł",
          type: "Księga czarów",
          icon: "pack",
          description: "Zawiera zaklęcia odzyskane z Wieży Srebrnej Luny oraz notatki o fałszywym odbiciu Dementlieu."
        },
        {
          name: "Monokl Prawdziwego Blasku",
          type: "Przedmiot zwiadowczy",
          icon: "amulet",
          description: "Odsłania ukryte runy, niewidzialnych zwiadowców oraz prawdziwe oblicze zamaskowanych arystokratów."
        },
        {
          name: "Sygnet Mystry",
          type: "Pierścień ochrony",
          icon: "ring",
          description: "Przechowuje jeden czar 3. kręgu gotowy do wyzwolenia w ułamku sekundy."
        }
      ]
    },
    {
      id: "mirabel",
      name: "Mirabel Ognistowłosa",
      shortTitle: "Bardka Blasku",
      classes: "Bardka (Kolegium Blasku)",
      race: "Tiefling",
      level: 9,
      player: "Zuzia",
      status: "Primadonna Sceny",
      tint: "#571b2b",
      img: "./res/portraits/mirabel.jpg",
      hp: 66,
      ac: 16,
      speed: "9 m",
      stats: [10, 16, 14, 13, 12, 20],
      items: [
        {
          name: "Złota Lutnia z Mac-Fuirmidh",
          type: "Instrument bardowski",
          icon: "weapon",
          description: "Jej akordy rozpalają odwagę w sercach sojuszników i potrafią uciszyć nawet widmową orkiestrę Wielkiej Opery."
        },
        {
          name: "Karmazynowy Płaszcz Oklasków",
          type: "Płaszcz charyzmy",
          icon: "armor",
          description: "Dodaje premię do testów Występów i Perswazji oraz osłania przed atakami okazyjnymi podczas wycofania."
        },
        {
          name: "Diadem Złotych Iskier",
          type: "Ozdoba rogów",
          icon: "helm",
          description: "Wzmaga zasięg Inspiracji Bardowskiej i rozświetla ciemność ciepłym światłem scenicznych reflektorów."
        },
        {
          name: "Brosza Złamanej Maski",
          type: "Talizman",
          icon: "amulet",
          description: "Dar trupy teatralnej z Wrót Baldura — chroni głos przed magicznym uciszeniem."
        },
        {
          name: "Szkicownik Librett",
          type: "Kronika pieśni",
          icon: "pack",
          description: "Zapisane tu ballady o czynach drużyny otwierają drzwi najlepszych tawern od Neverwinter po Athkatlę."
        }
      ]
    },
    {
      id: "orion",
      name: "Orion z Cormyru",
      shortTitle: "Strażnik Horyzontu",
      classes: "Łowca (Strażnik Horyzontu)",
      race: "Człowiek",
      level: 9,
      player: "Piotr",
      status: "Zwiadowca Szczelin",
      tint: "#173d38",
      img: "./res/portraits/orion.jpg",
      hp: 80,
      ac: 18,
      speed: "9 m",
      stats: [14, 20, 15, 13, 17, 10],
      items: [
        {
          name: "Łuk Astralnego Horyzontu",
          type: "Długi łuk +2",
          icon: "weapon",
          description: "Przekształca każdą strzałę w promień błękitnej energii mocy, ignorujący niemagiczną odporność istot z Mgły."
        },
        {
          name: "Płaszcz Purpurowego Smoka",
          type: "Płaszcz zwiadowcy",
          icon: "armor",
          description: "Pamiątka ze służby na granicach Cormyru. Ułatwia skradanie się o zmierzchu i chroni przed morskim chłodem."
        },
        {
          name: "Kompas Siedmiu Planów",
          type: "Przyrząd planarny",
          icon: "amulet",
          description: "Wskazuje najbliższą szczelinę między Faerûnem a Enklawą Dementlieu z dokładnością do stu kroków."
        },
        {
          name: "Kołczan Nieskończonych Strzał",
          type: "Cudowny przedmiot",
          icon: "pack",
          description: "Mieści srebrne, ogniste i sygnalizacyjne strzały gotowe do błyskawicznego dobycia."
        },
        {
          name: "Sygnet Bractwa Gwiazd",
          type: "Pierścień",
          icon: "ring",
          description: "Pozwala raz dziennie wykonać krótki skok przez Eter, by ominąć zamkniętą bramę lub zasadzkę."
        }
      ]
    }
  ],
  chronicle: [
    {
      act: "Akt I",
      title: "Złota Mgła nad Waterdeep",
      sessions: [
        {
          num: "I",
          title: "Bal pod Złotą Kopułą",
          text: "W trakcie przesilenia letniego w Waterdeep na redzie portu pojawia się nieznana flota o szafirowych żaglach. Jej wysłannicy przedstawiają się jako delegacja Port-a-Lucine — miasta, którego nie ma na żadnej mapie Wybrzeża Mieczy.\n\nDrużyna poznaje się na balu w Pałacu Piergeirona, gdy ||zaczarowana orkiestra próbuje uśpić Zamaskowanych Lordów||. Aelindra i Vesper krzyżują ostrza z porcelanowymi automatami, a Mirabel zagłusza ich pieśń własną balladą."
        },
        {
          num: "II",
          title: "Klucz z Zatoką w Środku",
          text: "Kaelen odkrywa, że złoty medalion zgubiony przez posłańca nie pochodzi z Faerûnu, lecz z odbitej domeny Dementlieu, która ||zamiast pochłonąć bohaterów, została zakotwiczona przy wybrzeżu przez tajemny rytuał Rady Blasku||.\n\nTorin odnajduje w podziemiach portu kuźnię przemytników wytapiających fałszywe pieczęcie szlacheckie, a Orion wyznacza kurs przez pierwszą szczelinę mgły."
        },
        {
          num: "III",
          title: "Przeprawa przez Zatokę Złudzeń",
          text: "Na pokładzie brygu „Złoty Albatros” bohaterowie wpływają w pasmo świetlistej mgły. Wśród burzy iluzorycznych syren drużyna broni steru przed morskim wężem z czystego szkła.\n\nO świcie przed dziobem wyrastają marmurowe wieże i mosty Port-a-Lucine — skąpane w niemożliwym, wiecznym złocistym popołudniu."
        }
      ]
    },
    {
      act: "Akt II",
      title: "Maskarada w Port-a-Lucine",
      sessions: [
        {
          num: "IV",
          title: "Audencja u Księżnej Bez Twarzy",
          text: "W Wielkim Pałacu Chateaufaux drużyna musi utrzymać pozory zamożnych emisariuszy z Cormyru i Amnu. Vesper rozpoznaje dawne herby własnego rodu — choć w kronikach miasta jego nazwisko zostało wymazane.\n\nPodczas toastu ||Księżna Saidra okazuje się mówić głosem trzech różnych osób naraz||, a jej spojrzenie zatrzymuje się na Ostrzu Jutrzenki Aelindry."
        },
        {
          num: "V",
          title: "Cienie za Kulisami Wielkiej Opery",
          text: "Mirabel zdobywa rolę solistki w premierze opery „Upadek Srebrnego Łabędzia”, podczas gdy reszta drużyny zakrada się pod scenę.\n\nW zalanych kryptach pod kanałem bohaterowie uwalniają porwanego kartografa z Candlekeep i odkrywają ||maszynę rezonansową kradnącą prawdziwe wspomnienia widzów, by zasilić złote fasady miasta||."
        },
        {
          num: "VI",
          title: "Pojedynek na Moście Luster",
          text: "Zdemaskowany mistrz szermierki Rady Blasku rzuca wyzwanie Vesperowi o północy na Moście Luster. Każde odbicie w tafli kanału próbuje walczyć jako osobny przeciwnik.\n\nDzięki wsparciu Kaelena, który rozbija zaklęte lustra, Vesper wygrywa pojedynek z honorem i zdobywa pierwszy z trzech Kluczy Horyzontu."
        }
      ]
    },
    {
      act: "Akt III",
      title: "Szmaragdowy Las i Wieża Astrolabium",
      sessions: [
        {
          num: "VII",
          title: "Szept Drzew w Lesie Gwiazd",
          text: "Poza murami Enklawy drużyna wkracza do Szmaragdowego Lasu, gdzie przyroda Faerûnu splata się z baśniowym echem Feywildu. Orion prowadzi towarzyszy przez polany żywego światła.\n\nStarożytny krąg druidów wyjawia, że ||kotwica łącząca Dementlieu z Wybrzeżem Mieczy wysysa magię Splotu z całego Północy||."
        },
        {
          num: "VIII",
          title: "Kuźnia w Górach Mgieł",
          text: "W opuszczonej krasnoludzkiej twierdzy na północnych szczytach Torin rozpala dawno wygasłe palenisko. Drużyna odpiera szturm skrzydlatych gargulców z mosiądzu i kryształu.\n\nW sercu kuźni Torin przekuwa pęknięty astrolabium Kaelena w ||Pieczęć Rozdzielenia, zdolną zamknąć wyłom bez niszczenia niewinnych mieszkańców Enklawy||."
        }
      ]
    },
    {
      act: "Akt IV",
      title: "Wielki Finał Karnawału",
      sessions: [
        {
          num: "IX",
          title: "Bunt Złotych Masek",
          text: "W przeddzień Wielkiego Karnawału bohaterowie jednoczą kupców z Waterdeep, gildię rzemieślników Port-a-Lucine oraz zbuntowanych muzyków z opery.\n\nNa placu katedralnym Aelindra wygłasza przemowę, która zrywa urok posłuszeństwa z tłumu, a Mirabel daje sygnał do powstania."
        },
        {
          num: "X",
          title: "Przed Bramą Zwierciadlanego Tronu",
          text: "Szafirowa cytadela na wyspie unosi się nad zatoką w koronie złotych błyskawic. Rada Blasku szykuje ostateczny rytuał, który ma zamienić całe Waterdeep w kolejne piętro wiecznej maskarady.\n\nDrużyna staje u wrót Zwierciadlanego Tronu z trzema Kluczami Horyzontu — gotowa rozstrzygnąć los obu światów na najbliższej sesji."
        }
      ]
    }
  ]
});
