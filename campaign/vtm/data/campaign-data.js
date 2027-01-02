// Mock data — Vampire: The Masquerade 5e · Chicago by Night (XXI Century)
export const CAMPAIGN_DATA = Object.freeze({
  characters: [
    {
      id: "nadia",
      name: "Nadia Vance",
      shortTitle: "Toreador · Kuratorka",
      clan: "Toreador",
      predator: "Syrena",
      generation: "11. Pokolenie",
      player: "Kasia",
      status: "Strażniczka Elizjum",
      tint: "#2b0d17",
      img: "./res/portraits/nadia.jpg",
      health: 6,
      willpower: 7,
      bloodPotency: 2,
      humanity: 7,
      stats: [2, 3, 2, 4, 4, 3],
      items: [
        {
          name: "Szyfrowany Telefon — Linia Elizjum",
          type: "Sprzęt / Kontakty",
          icon: "device",
          description: "Dedykowany smartfon bez karty SIM z bezpośrednim łączem do Harpii w River North i zarządcy Art Institute."
        },
        {
          name: "Karta VIP — Succubus Club",
          type: "Dostęp / Status",
          icon: "keycard",
          description: "Czarna metalowa karta otwierająca prywatne piętro klubu i niejawne spotkania koterii."
        },
        {
          name: "Srebrny Sztylet Galeryjny",
          type: "Broń biała (ukryta)",
          icon: "weapon",
          description: "Minimalistyczne ostrze ukryte w etui — ostateczność na wypadek złamania rozejmu."
        },
        {
          name: "Amulet Róży z 1929",
          type: "Relikt klanu",
          icon: "amulet",
          description: "Pamiątka po Sire z epoki prohibicji w Chicago. Ułatwia opanowanie szału podczas polowania."
        },
        {
          name: "Teczka Proweniencji",
          type: "Zasoby / Wpływy",
          icon: "file",
          description: "Kompromitujące dokumenty dotyczące trzech śmiertelnych mecenasów powiązanych z inwestycjami w The Loop."
        }
      ]
    },
    {
      id: "marcus",
      name: "Marcus Sterling",
      shortTitle: "Ventrue · Finansista",
      clan: "Ventrue",
      predator: "Osierocony / Konsensualista",
      generation: "10. Pokolenie",
      player: "Marek",
      status: "Egzekutor Koterii",
      tint: "#131926",
      img: "./res/portraits/marcus.jpg",
      health: 7,
      willpower: 8,
      bloodPotency: 2,
      humanity: 6,
      stats: [3, 2, 3, 4, 4, 4],
      items: [
        {
          name: "Glock 19 Gen 5 (Tłumik)",
          type: "Broń palna",
          icon: "weapon",
          description: "Rejestrowany na spółkę ochroniarską z The Loop. Załadowany standardową amunicją i magazynkiem zapasowym."
        },
        {
          name: "Kevlarowa Marynarka Bespoke",
          type: "Ochrona",
          icon: "armor",
          description: "Szyty na miarę garnitur z warstwą aramidową — niezauważalny na posiedzeniu Rady Primogenów."
        },
        {
          name: "Klucz do Penthouse'u na Wacker Dr.",
          type: "Schronienie (•••)",
          icon: "keycard",
          description: "Zabezpieczone schronienie z roletami antywłamaniowymi i prywatną windą z garażu podziemnego."
        },
        {
          name: "Sygnet Dworu Jacksona",
          type: "Status Camarilli",
          icon: "ring",
          description: "Znak pełnomocnictwa do prowadzenia rozmów w imieniu Księcia w dzielnicy finansowej."
        },
        {
          name: "Konto Offshore & Fundusz Czyszczący",
          type: "Zasoby (••••)",
          icon: "file",
          description: "Szybkie środki na zacieranie śladów Maskarady, łapówki dla policji i wykup nagrań z monitoringu."
        }
      ]
    },
    {
      id: "dante",
      name: "Dante Reyes",
      shortTitle: "Brujah · Buntownik",
      clan: "Brujah",
      predator: "Drapieżnik Uliczny",
      generation: "11. Pokolenie",
      player: "Ola",
      status: "Łącznik z Pilsen",
      tint: "#2b1212",
      img: "./res/portraits/dante.svg",
      health: 8,
      willpower: 6,
      bloodPotency: 2,
      humanity: 7,
      stats: [4, 4, 4, 3, 2, 2],
      items: [
        {
          name: "Nóż Taktyczny Karambit",
          type: "Broń biała",
          icon: "weapon",
          description: "Zawsze pod ręką w bocznej kieszeni kurtki motocyklowej."
        },
        {
          name: "Wzmocniona Kurtka Motocyklowa",
          type: "Ochrona",
          icon: "armor",
          description: "Gruba skóra z wkładkami balistycznymi na barkach i plecach."
        },
        {
          name: "Kluczyki do Ducati Nightshift",
          type: "Transport",
          icon: "keycard",
          description: "Matowo-czarny motocykl z wyłączonym modułem GPS i wymiennymi tablicami."
        },
        {
          name: "Krótkofalówka Szyfrowana (Pilsen)",
          type: "Komunikacja",
          icon: "device",
          description: "Kanał alarmowy lokalnych Anarchów i sieci kurierów z South Side."
        },
        {
          name: "Zapalniczka z Grawerem Koterii",
          type: "Pamiątka / Kontakt",
          icon: "amulet",
          description: "Znak rozpoznawczy w nielegalnych klubach walk pod wiaduktami kolejki L."
        }
      ]
    },
    {
      id: "elena",
      name: "Dr Elena Kovács",
      shortTitle: "Tremere · Okultystka",
      clan: "Tremere",
      predator: "Krwiopijca z Zapasów",
      generation: "11. Pokolenie",
      player: "Tomek",
      status: "Badaczka Fundacji",
      tint: "#1b1024",
      img: "./res/portraits/elena.svg",
      health: 6,
      willpower: 8,
      bloodPotency: 2,
      humanity: 6,
      stats: [2, 2, 3, 2, 3, 4],
      items: [
        {
          name: "Zestaw Rytualny (Fiolki & Kreda)",
          type: "Magia Krwi",
          icon: "amulet",
          description: "Kompaktowa walizka laboratoryjna z konserwowaną vitae i odczynnikami do rytuałów Straży."
        },
        {
          name: "Skaner Widma i Mikro-Spektrometr",
          type: "Sprzęt badawczy",
          icon: "device",
          description: "Wykrywa pozostałości alchemiczne Thin-Bloodów i ślady aktywności Pierwszej Inkwizycji."
        },
        {
          name: "Karta Biblioteki Uniwersytetu Chicago",
          type: "Dostęp (Hyde Park)",
          icon: "keycard",
          description: "Otwiera zamknięte magazyny starodruków w podziemiach kampusu."
        },
        {
          name: "Zaszyfrowany Tablet — Indeks Rytuałów",
          type: "Grimoire XXI w.",
          icon: "file",
          description: "Prywatna baza notatek bez dostępu do sieci, chroniona kluczem biometrycznym i pieczęcią krwi."
        },
        {
          name: "Srebrny Pierścień Uszczelnienia",
          type: "Talizman",
          icon: "ring",
          description: "Pomaga w koncentracji podczas rzucania rytuałów Magii Krwi w terenie."
        }
      ]
    },
    {
      id: "cipher",
      name: "Cipher („Szary”)",
      shortTitle: "Nosferatu · Broker Danych",
      clan: "Nosferatu",
      predator: "Krwiożerczy Cieć / Zaułki",
      generation: "11. Pokolenie",
      player: "Zuzia",
      status: "Oczy w Metrze",
      tint: "#0f1c24",
      img: "./res/portraits/cipher.svg",
      health: 7,
      willpower: 7,
      bloodPotency: 2,
      humanity: 6,
      stats: [2, 4, 3, 1, 3, 4],
      items: [
        {
          name: "Terminal Polowy + Antena SDR",
          type: "Hacking / Zwiad",
          icon: "device",
          description: "Przechwytuje pasma policyjne CPD, sygnały dronów i kamery miejskie w promieniu 400 metrów."
        },
        {
          name: "Pęk Kluczy Technicznych CTA",
          type: "Dostęp do tuneli",
          icon: "keycard",
          description: "Otwiera przejścia serwisowe pod linią czerwoną i niebieską chicagowskiego metra."
        },
        {
          name: "Dysk NVMe — Archiwum SchreckNET",
          type: "Dane / Haki",
          icon: "file",
          description: "Offline'owy zrzut powiązań firm-słupów, podejrzanych nalotów SWAT i ruchu łowców."
        },
        {
          name: "Paralizator Taktyczny",
          type: "Broń nieśmiercionośna",
          icon: "weapon",
          description: "Pozwala cicho obezwładnić śmiertelnego strażnika bez wywoływania śledztwa."
        },
        {
          name: "Kaptur Anty-Termowizyjny",
          type: "Maskowanie",
          icon: "armor",
          description: "Tkanina tłumiąca sygnaturę przed kamerami IR używanymi przez grupy uderzeniowe SI."
        }
      ]
    },
    {
      id: "chloe",
      name: "Chloe Mercer",
      shortTitle: "Malkavian · Fotoreporterka",
      clan: "Malkavian",
      predator: "Scena Nocna",
      generation: "11. Pokolenie",
      player: "Piotr",
      status: "Świadek Przeczuć",
      tint: "#1f1229",
      img: "./res/portraits/chloe.svg",
      health: 6,
      willpower: 8,
      bloodPotency: 1,
      humanity: 8,
      stats: [2, 3, 2, 3, 4, 3],
      items: [
        {
          name: "Bezlusterkowiec Full-Spectrum",
          type: "Sprzęt śledczy",
          icon: "device",
          description: "Zmodyfikowana matryca potrafi uchwycić zakłócenia Niewidoczności i ślady aury na długim czasie naświetlania."
        },
        {
          name: "Legitymacja Prasowa — Chicago Nightly",
          type: "Przykrywka",
          icon: "keycard",
          description: "Otwiera wejścia za taśmy policyjne i na zamknięte konferencje w centrum."
        },
        {
          name: "Notatnik z Wycinankami i Mapami",
          type: "Trop / Intuicja",
          icon: "file",
          description: "Chaotyczny dla innych, ale dla Chloe układa się w dokładny harmonogram zniknięć w Lincoln Park."
        },
        {
          name: "Dyktafon Kasetowy",
          type: "Nagrania analogowe",
          icon: "amulet",
          description: "Niezawodny wobec zakłóceń cyfrowych — czasem rejestruje szepty, których nikt w pokoju nie wypowiedział."
        },
        {
          name: "Gaz Pieprzowy i Latarka UV",
          type: "Samoobrona / Śledztwo",
          icon: "weapon",
          description: "Podstawowy zestaw na samotne spacery po opuszczonych magazynach nad rzeką."
        }
      ]
    }
  ],
  chronicle: [
    {
      act: "Akt I",
      title: "Czerwone Światła nad The Loop",
      sessions: [
        {
          num: "I",
          title: "Awaria Monitoringu w River North",
          text: "Podczas wernisażu w prywatnej galerii Nadii trzy kamery miejskie w promieniu przecznicy tracą obraz dokładnie o 02:14. Przed wejściem ktoś zostawia kopertę z odbitką zdjęcia przedstawiającego ||Spokrewnionego z klanu Ventrue łamiącego Maskaradę pod wiaduktem kolejki L||.\n\nKoteria zostaje wezwana przed Szeryfa i otrzymuje czterdzieści osiem godzin na wyciszenie sprawy, zanim nagranie trafi do służb federalnych."
        },
        {
          num: "II",
          title: "Cichy Przelew na Wacker Drive",
          text: "Marcus śledzi ślad finansowy firmy-słupa wynajmującej czarnego SUV-a widzianego pod galerią, podczas gdy Cipher włamuje się do logów bramek wjazdowych w The Loop.\n\nTrop prowadzi do nocnego biura windykacyjnego, w którym ||śmiertelny analityk przekazuje pakiety danych nieznanej komórce Drugiej Inkwizycji działającej pod przykrywką audytu miejskiego||."
        },
        {
          num: "III",
          title: "Pościg w Tunelach Czerwonej Linii",
          text: "Dante i Chloe odcinają drogę kurierowi w nieczynnej stacji serwisowej pod State Street. W ciemności dochodzi do starcia z parą najemników uzbrojonych w pociski zapalające.\n\nKoteria przejmuje zaszyfrowany dysk, ale ||na nagraniu z kamery nasobnej jednego z napastników widać twarz kogoś z Rady Primogenów||."
        }
      ]
    },
    {
      act: "Akt II",
      title: "Cień nad Succubus Club",
      sessions: [
        {
          num: "IV",
          title: "Protokół Maskarady — Spotkanie w Elizjum",
          text: "W Art Institute dochodzi do napiętej wymiany zdań między przedstawicielami Camarilli a delegacją Anarchów z Pilsen. Elena wykrywa w kieliszkach ślad syntetycznej alchemii Thin-Bloodów.\n\nKsiążę Jackson udziela koterii warunkowego mandatu na zbadanie laboratoriów w południowych dokach."
        },
        {
          num: "V",
          title: "Czarna Fala w Dzielnicy Magazynów",
          text: "W opuszczonym browarze nad południowym ramieniem rzeki koteria odkrywa podziemną rozlewnię zmodyfikowanej krwi sprzedawanej w klubach nocnych jako ekskluzywny narkotyk.\n\nPodczas ewakuacji przed nalotem SWAT ||Cipher przechwytuje rozkaz z zewnątrz, który ewidentnie miał wciągnąć koterię w pułapkę||."
        },
        {
          num: "VI",
          title: "Cisza na Częstotliwości 144.8",
          text: "Chloe odnajduje w swoim aparacie serię klatek z Lincoln Park, których nie pamięta, by robiła — na każdej widać tę samą czarną furgonetkę z anteną kierunkową.\n\nKoteria szykuje kontroperację przed kolejnym posiedzeniem Dworu, mając po swojej stronie tylko niepełne dowody i zegar tykający do świtu."
        }
      ]
    }
  ]
});
