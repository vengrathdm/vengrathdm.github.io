/* Canonical campaign data for the Sons of Azalin site. */
function deepFreeze(value) {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

const campaignData = {
  characters: Object.freeze([
  {
    "n": "Emrys Kled",
    "k": "Viking · Druid · Human",
    "img": "/campaign/sons-of-azalin/res/portraits_wide/Emrys.png",
    "poleg": false,
    "status": "Wycofana",
    "player": "Viking",
    "classes": "Druid — Circle of the Shepherd",
    "race": "Human",
    "bio": [
      "Brak zapisków."
    ],
    "level": 10,
    "hp": 91,
    "ac": 13,
    "speed": "30 ft",
    "stats": [
      10,
      14,
      15,
      8,
      18,
      8
    ],
    "items": []
  },
  {
    "n": "Fauve Uoswiir",
    "k": "wpoluwiatr · Paladin · Drow",
    "img": "/campaign/sons-of-azalin/res/portraits_wide/Fauve.png",
    "poleg": false,
    "status": "Porzucona",
    "player": "wpoluwiatr",
    "classes": "Paladin — Oath of Vengeance",
    "race": "Drow",
    "bio": [
      "Brak zapisków."
    ],
    "level": 11,
    "hp": 88,
    "ac": 17,
    "speed": "30 ft",
    "stats": [
      16,
      14,
      13,
      8,
      10,
      16
    ],
    "items": []
  },
  {
    "n": "Vivienne Lupus",
    "k": "Persephone · Barbarian · Human",
    "img": "/campaign/sons-of-azalin/res/portraits_wide/Vivienne.png",
    "poleg": false,
    "status": "Wycofana",
    "player": "Persephone",
    "classes": "Barbarian — Path of the Totem Warrior",
    "race": "Human",
    "bio": [
      "Brak zapisków."
    ],
    "level": 11,
    "hp": 126,
    "ac": 14,
    "speed": "40 ft",
    "stats": [
      16,
      10,
      18,
      10,
      11,
      14
    ],
    "items": [
      {
        "type": "Weapon",
        "name": "Ruinrose",
        "image": "Ruinrose.png",
        "description": "Dwuręczny miecz finezyjny z premią +2. Trafienie krytyczne zadaje obrażenia przy wyrzuceniu 19–20. Przy trafieniu broń zadaje dodatkowo 1k6 obrażeń nekrotycznych. Cecha Cierniste Żniwa dodaje 4k6 obrażeń nekrotycznych przy trafieniu krytycznym i zapewnia tymczasowe punkty wytrzymałości zależne od zadanych obrażeń. Róża Śmierci to atak obszarowy, którego można użyć raz dziennie.",
        "icon": "weapon"
      },
      {
        "type": "Weapon",
        "name": "Varscona",
        "image": "Varscona.png",
        "description": "Rzadki miecz długi z premią +2, wymagający dostrojenia. Przy trafieniu zadaje dodatkowo 1k6 obrażeń od zimna, a podczas dzierżenia zapewnia odporność na zimno. Zimna Aura może ograniczyć szybkość poruszania się pobliskich istot, które nie zdadzą rzutu obronnego na Kondycję. Można jej użyć trzy razy na długi odpoczynek.",
        "icon": "weapon"
      }
    ]
  },
  {
    "n": "Kiara de la Rose",
    "k": "Maria · Cleric · Human",
    "img": "/campaign/sons-of-azalin/res/portraits_wide/Kiara.png",
    "poleg": false,
    "status": "Porzucona",
    "player": "Maria",
    "classes": "Cleric — Light Domain",
    "race": "Human",
    "bio": [
      "Brak zapisków."
    ],
    "level": 11,
    "hp": 86,
    "ac": 15,
    "speed": "30 ft",
    "stats": [
      10,
      14,
      16,
      10,
      18,
      8
    ],
    "items": []
  },
  {
    "n": "Zenthyra Nyxis",
    "k": "Diana · Wizard · Dragonborn",
    "img": "/campaign/sons-of-azalin/res/portraits_wide/Zenthyra.png",
    "poleg": false,
    "status": "Porzucona",
    "player": "Diana",
    "classes": "Wizard — Bladesinging",
    "race": "Dragonborn",
    "bio": [
      "Brak zapisków."
    ],
    "level": 11,
    "hp": 68,
    "ac": 16,
    "speed": "30 ft",
    "stats": [
      8,
      16,
      14,
      20,
      10,
      10
    ],
    "items": [
      {
        "type": "Wondrous item",
        "name": "Libellus Maledictionum",
        "image": "LibellusMaledictionum.png",
        "description": "Magiczna księga wymagająca dostrojenia. Podczas dostrojenia dodaje do listy zaklęć czarującego następujące czary: Bestow Curse, Contagion, Hex, Planar Binding, Blight, Geas i Symbol. Pozwala również raz dziennie rzucić Bestow Curse jako czar 3. poziomu bez zużywania komórki zaklęcia. Nałożenie w ten sposób utrudnienia w rzucie obronnym wiąże się z dodatkowym ryzykiem.",
        "icon": "pack"
      }
    ]
  },
  {
    "n": "Sappho Vita",
    "k": "Monika · Bard · Half-Elf",
    "img": "/campaign/sons-of-azalin/res/portraits_wide/Sappho.png",
    "poleg": false,
    "status": "Wycofana",
    "player": "Monika",
    "classes": "Bard — College of Swords",
    "race": "Half-Elf",
    "bio": [
      "Brak zapisków."
    ],
    "level": 11,
    "hp": 82,
    "ac": 14,
    "speed": "30 ft",
    "stats": [
      8,
      16,
      14,
      12,
      10,
      18
    ],
    "items": []
  }
]),
  chronicle: Object.freeze([
  {
    "akt": "ARCHIWUM",
    "tyt": "Nagrania zachowane",
    "s": [
      {
        "t": "Droga do Sławy (prolog)",
        "num": "S001",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=EAdXA0oh2lo"
        ],
        "txt": ""
      },
      {
        "t": "Nieznajomy, Dwa Wampiry i Kurhan",
        "num": "S002",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=iHaFMZGi2pM"
        ],
        "txt": ""
      },
      {
        "t": "Dzwoniący o Północy",
        "num": "S003",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=8StWVaiEFns"
        ],
        "txt": ""
      },
      {
        "t": "Sala Patentowa",
        "num": "S004",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=yt3NGqtcf5o"
        ],
        "txt": ""
      },
      {
        "t": "Komu Bije Dzwon...?",
        "num": "S005",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=aH4xziAGAqs"
        ],
        "txt": ""
      },
      {
        "t": "Kargat w Mayvin!",
        "num": "S006",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=W0zEkWstmN0"
        ],
        "txt": ""
      },
      {
        "t": "Czerwony Las",
        "num": "S007",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=qLA6lFSeBuU"
        ],
        "txt": ""
      },
      {
        "t": "Posiadłość Hollowmere",
        "num": "S008",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=Py9LXwI5Ojg"
        ],
        "txt": ""
      },
      {
        "t": "Lord Hollowmere",
        "num": "S009",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=NmgX_dtYP5g"
        ],
        "txt": ""
      },
      {
        "t": "Corvia",
        "num": "S010",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=EU6M_0OHHmg"
        ],
        "txt": ""
      },
      {
        "t": "Bugbear i Hobgoblin",
        "num": "S011",
        "d": "",
        "yt": [
          "https://www.youtube.com/watch?v=zXmIJC5uMz8"
        ],
        "txt": ""
      }
    ]
  }
])
};

if (!Array.isArray(campaignData.characters) || !campaignData.characters.length) {
  throw new Error("Campaign data must include at least one character.");
}
if (!Array.isArray(campaignData.chronicle)) {
  throw new Error("Campaign chronicle data must be an array.");
}
campaignData.characters.forEach((character) => {
  if (!character.n || !Array.isArray(character.stats) || character.stats.length !== 6) {
    throw new Error("Invalid character data: " + (character.n || "unnamed"));
  }
  if (!Array.isArray(character.items)) {
    throw new Error("Character equipment must be an array: " + character.n);
  }
});

window.SOA_CAMPAIGN_DATA = deepFreeze(campaignData);
