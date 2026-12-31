/* Echtra campaign data mapped to the Sons of Azalin dossier schema. Unprovided game statistics remain unset. */
function deepFreeze(value){if(value&&typeof value==="object"&&!Object.isFrozen(value)){Object.values(value).forEach(deepFreeze);Object.freeze(value)}return value}
const campaignData={characters:[
  {
    "n": "Feichin",
    "k": "Nawracający się Abstynent",
    "img": "/campaign/echtra-midst-the-sidhe/res/portraits/feichin.png",
    "poleg": false,
    "status": "Aktywny",
    "player": "",
    "classes": "Paladyn Sekretów",
    "race": "Bagniak",
    "background": "Pustelnik",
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
    "level": 7,
    "hp": 52,
    "ac": 18,
    "speed": "30 ft.",
    "stats": ["14 (+2)","14 (+2)","13 (+1)","10 (+0)","10 (+0)","15 (+2)"],
    "items": [{"name":"Pin of Cold Wanderer","type":"Trinket","image":"PinOfColdWanderer.png","icon":"amulet","description":"Przedmiot cudowny (drobiazg), wymaga dostrojenia. Istota dostrojona do tej przypinki otrzymuje premię +5 do rzutów obronnych na Kondycję wykonywanych, aby uniknąć skutków zimna.","equipped":"Unequipped; requires attunement"},{"name":"Candle of the Unspoken Oath","type":"Wondrous item","image":"CandleOfUnspokenOath.png","icon":"amulet","description":"Wymaga dostrojenia przez paladyna. Czarna świeca z wosku pszczelego, która nigdy nie topi się całkowicie. Jej płomień nie emituje ciepła.\n\nNiemy świadek: Otrzymujesz ułatwienie w testach Zręczności (Skradanie się) oraz Mądrości (Percepcja) służących do obserwowania istot, przed którymi pozostajesz ukryty.\n\nPrawda, która pozostaje ukryta: Raz dziennie, gdy twoje punkty wytrzymałości miałyby spaść do 0, zamiast tego spadają do 1.","equipped":"Equipped; requires attunement"},{"name":"Longbow +1","type":"Weapon","image":"Longbow+1.png","icon":"weapon","description":"Czy to dzięki demonicznemu błogosławieństwu, darowi istoty niebiańskiej, szalonemu eksperymentowi, czy mistrzowskiemu rzemiosłu, ta broń została ulepszona, by jej dzierżyciel mógł siać większe spustoszenie. Otrzymujesz premię do rzutów na atak i obrażenia wykonywanych tą magiczną bronią.","equipped":"Unequipped"},{"name":"+1 Breastplate","type":"Armor","image":"Breastplate+1.png","icon":"armor","description":"Podczas noszenia tej zbroi otrzymujesz premię +1 do KP. Składa się ona z dopasowanego metalowego napierśnika noszonego na elastycznej skórzanej odzieży. Choć pozostawia ręce i nogi stosunkowo słabo chronione, dobrze osłania najważniejsze organy, nie ograniczając znacząco swobody ruchów.","equipped":"Equipped"},{"name":"The Silver Hand of Nuada","type":"Artifact","image":"SilverHandOfNuada.png","icon":"amulet","description":"Przedmiot cudowny, artefakt (wymaga dostrojenia przez istotę, której brakuje dłoni lub ręki). Wykonana przez boskich kowali Tuatha Dé Danann, ta doskonała srebrna proteza została wykuta, by zastąpić dłoń utraconą przez Nuadę podczas Pierwszej Bitwy pod Magh Tuireadh. Jej powierzchnię zdobi misterny celtycki splot, a pod wypolerowanym metalem migoczą delikatne żyłki księżycowego światła. Choć jest zimna w dotyku, porusza się jak żywe ciało. Po dostrojeniu dłoń doskonale zastępuje brakującą kończynę, zapewniając taki sam zakres ruchu, siłę i czucie jak oryginał. Dopóki jesteś do niej dostrojony, nie można jej zdjąć wbrew twojej woli.\n\nŻywa proteza: Po dostrojeniu do Srebrnej Dłoni brakująca dłoń lub ręka zostaje w pełni zastąpiona przez protezę. Możesz manipulować przedmiotami, władać bronią i tarczami oraz wykonywać gesty wymagane do rzucania zaklęć, jak gdybyś używał naturalnej kończyny.\n\nDłoń Najwyższego Króla: Twoja Siła wynosi 21, chyba że już wcześniej była wyższa.\n\nSrebrzysta potęga: Twoje ataki bez użycia broni są magiczne. Zadają 1k8 obrażeń obuchowych oraz 1k8 obrażeń od mocy promienistej; do rzutów na atak i obrażenia możesz używać modyfikatora Siły lub Zręczności.\n\nKrólewska niezłomność: Otrzymujesz ułatwienie w rzutach obronnych przeciwko zauroczeniu i przerażeniu.\n\nRozkaz Pierwszego Króla: W ramach akcji dodatkowej unosisz Srebrną Dłoń i przywołujesz autorytet Nuady. Każda wybrana przez ciebie istota w promieniu 30 stóp, która cię widzi lub słyszy, musi wykonać rzut obronny na Mądrość o ST 18. W przypadku porażki zostaje przez ciebie zauroczona do końca twojej następnej tury. Zauroczona w ten sposób istota zostaje zmuszona do uklęknięcia (istoty klęczące wskutek tego działania są traktowane jako powalone). Po użyciu tej właściwości nie możesz użyć jej ponownie aż do następnego świtu.\n\nDzierżyciel Skarbu: Gdy jesteś dostrojony zarówno do Srebrnej Dłoni Nuady, jak i do Claíomh Solais, zyskujesz odporność na obrażenia zadawane przez olbrzymy. Ponadto gdy trafisz olbrzyma mieczem Claíomh Solais, cel otrzymuje dodatkowe 2k8 obrażeń od mocy promienistej.","equipped":"Equipped; requires attunement"},{"name":"Auric Edge","type":"Weapon (longsword)","image":"AuricEdge.png","icon":"weapon","description":"Bardzo rzadki (wymaga dostrojenia). Wykuty z nieskazitelnego orichalcum przez kowala, którego imię przeszło do legendy, Auric Edge jest arcydziełem kunsztu przekraczającego ludzkie możliwości. Po ponownym wykuciu ostrze nie nosi śladów zużycia; jego złota powierzchnia odbija światło niczym lustro, a zaklęta krawędź z niezwykłą łatwością przecina zbroje.\n\nMagiczna broń: Otrzymujesz premię +2 do rzutów na atak i obrażenia wykonywanych tą magiczną bronią.\n\nWykonanie z orichalcum: Gdy trafisz tą bronią istotę koncentrującą się na zaklęciu, ma ona utrudnienie w rzucie obronnym pozwalającym utrzymać koncentrację. Ataki tą bronią zadają dodatkowe 1k4 obrażeń od mocy i ignorują odporność czarta na obrażenia zadawane przez tę broń.\n\nZłota fala: Wykonując akcję Atak, możesz zastąpić jeden z ataków szerokim zamachem, który uwalnia półksiężyc złotej energii w linii o długości 30 stóp i szerokości 15 stóp. Każda istota na tej linii musi wykonać rzut obronny na Zręczność (ST = 8 + twoja premia z biegłości + modyfikator Siły). Przy porażce otrzymuje 4k8 obrażeń od mocy, a przy sukcesie połowę tych obrażeń. Po użyciu tej właściwości nie możesz użyć jej ponownie, dopóki nie ukończysz krótkiego lub długiego odpoczynku.","equipped":"Unequipped; requires attunement"},{"name":"Claíomh Solais","type":"Artifact weapon","image":"ClaíomhSolai.png","icon":"weapon","description":"Wymaga dostrojenia przez istotę o dobrym charakterze. Jeden z Czterech Skarbów Tuatha Dé Danann. Claíomh Solais dzierżył Nuada o Srebrnej Dłoni podczas pradawnych wojen z Fomorianami. Ostrze lśni blaskiem, którego nie zdołają splamić brud ani krew, a po wyjęciu z pochwy jaśnieje niczym wschodzące słońce.\n\nMagiczna broń: Otrzymujesz premię +2 do rzutów na atak i obrażenia wykonywanych tą magiczną bronią. Broń zadaje obrażenia od mocy promienistej zamiast ciętych.\n\nMiecz światła: Wyciągnięta broń emituje jasne światło w promieniu 30 stóp i słabe światło na kolejne 30 stóp.\n\nNiepowstrzymane ostrze: Ataki tą bronią ignorują odporność na obrażenia od mocy promienistej. Jeśli istota jest niewrażliwa na te obrażenia, traktuje się ją jako odporną na nie w przypadku ataków tą bronią.\n\nZguba Fomorian: Gdy trafisz olbrzyma tą bronią, otrzymuje on dodatkowe 3k8 obrażeń od mocy promienistej. Cel musi zdać rzut obronny na Mądrość o ST 18 albo zostaje przerażony tobą do końca twojej następnej tury.\n\nŚwiatło Pierwszego Króla: Gdy wyciągasz broń z pochwy, możesz przywołać jej pradawną moc. Przez 1 minutę masz ułatwienie w rzutach na atak tą bronią, twoje ataki nią trafiają krytycznie przy wyniku 19 lub 20, a każde trafienie zadaje dodatkowe 2k8 obrażeń od mocy promienistej. Po użyciu tej właściwości nie możesz użyć jej ponownie aż do następnego świtu.","equipped":"Equipped"}]
  },
  {
    "n": "Maeve",
    "k": "Córka Wiedźm",
    "img": "/campaign/echtra-midst-the-sidhe/res/portraits/maeve.png",
    "poleg": false,
    "status": "Aktywna",
    "player": "",
    "classes": "Czarodziejka Kotła",
    "race": "Wiedźma",
    "background": "Córka Wiedźm",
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
    "level": 7,
    "hp": 35,
    "ac": 12,
    "speed": "30 ft.",
    "stats": ["8 (-1)","14 (+2)","12 (+1)","17 (+3)","16 (+3)","8 (-1)"],
    "items": [{"name":"Dagda’s Lesser Cauldron","type":"Wondrous item","image":"Dagda’sLesserCauldron.png","icon":"pack","description":"Wymaga dostrojenia przez czarodzieja. Mały żelazny kociołek pokryty inskrypcjami ogham. Pachnie delikatnie ziołami i atramentem.\n\nKociołek obfitości: Po zakończeniu długiego odpoczynku możesz przygotować o jedno dodatkowe zaklęcie na każdym poziomie zaklęć, które jesteś w stanie rzucać.\n\nWydrapane z dna: Możesz rzucić dowolne zaklęcie ze swojej księgi zaklęć (nawet jeśli nie jest przygotowane) jako rytuał, nawet jeśli normalnie nie można go rzucać w ten sposób.","equipped":"Equipped; requires attunement"},{"name":"Frost Reaper","type":"Artifact weapon (scythe)","image":"FrostReaper.png","icon":"weapon","description":"Otrzymujesz premię +1 do rzutów na atak i obrażenia wykonywanych tą magiczną bronią. Przy trafieniu broń zadaje dodatkowe 1k6 obrażeń od zimna.\n\nZimowy fokus: Trzymając Frost Reaper, masz odporność na obrażenia od zimna.\n\nŻniwa mrozu: Raz na turę, gdy zadajesz obrażenia od zimna zaklęciem, możesz sprawić, że mroźna energia uderzy w inną widoczną dla ciebie istotę w odległości do 10 stóp od pierwotnego celu. Druga istota otrzymuje 1k6 obrażeń od zimna.\n\nZaklęcia Zimowego Dworu: Frost Reaper ma 3 ładunki i odzyskuje codziennie o świcie 1k3 zużyte ładunki. Możesz wydawać ładunki, aby rzucać z broni następujące zaklęcia (ST rzutu obronnego przeciw zaklęciom jest równe twojemu ST): 1 ładunek: Armor of Agathys; 2 ładunki: Heat Metal, zadające obrażenia od zimna zamiast od ognia; 3 ładunki: Fireball, zadające obrażenia od zimna zamiast od ognia.","equipped":"Equipped; requires attunement"},{"name":"Ogham's Staff of the Old Court","type":"Staff","image":"Ogham'sStaffOfTheOldCourt.png","icon":"weapon","description":"Rzadki. Wymaga dostrojenia przez czarownika, czarnoksiężnika lub czarodzieja. Kostur wykonano z jednego kawałka ciemnego, wypolerowanego cisu. Jego powierzchnię pokrywają niezwykle drobne inskrypcje ogham, które zdają się przesuwać, gdy patrzy się na nie kątem oka. Na szczycie kostura siedzi mały srebrny kruk o oczach z bursztynu.\n\nFokus magiczny: Trzymając kostur, możesz używać go jako fokusu do rzucania zaklęć.\n\nKostur Dworu: Trzymając kostur, otrzymujesz premię +1 do testów ataku zaklęciami oraz do ST rzutów obronnych przeciwko twoim zaklęciom.\n\nRezerwa ogham: Kostur ma 4 ładunki i odzyskuje o świcie 1k4 zużytych ładunków. Gdy rzucasz zaklęcie, zużywając miejsce na zaklęcie, możesz wydać ładunki, aby rzucić je tak, jakby użyto miejsca o jeden poziom wyższego, bez zużywania miejsca wyższego poziomu. W ten sposób możesz wydać maksymalnie 2 ładunki.","equipped":"Equipped; requires attunement"},{"name":"Maiden's Tear","type":"Wondrous item","image":"Maiden'sTear.png","icon":"amulet","description":"Ta połowa wisiorka jest delikatnie ciepła w dotyku. W jej obecności szron powoli topnieje, choć nigdy nie znika całkowicie. Gdy Maiden's Tear swobodnie unosi się w powietrzu, zawsze wskazuje drugą połowę — Winter's Cruelty.\n\nPo dostrojeniu do Maiden’s Tear zyskujesz odporność na obrażenia od zimna oraz niewrażliwość na skutki ekstremalnego zimna opisane w rozdziale 5 Podręcznika Mistrza Podziemi. Możesz rzucić lesser restoration bez zużywania miejsca na zaklęcie. Rzucone w ten sposób zaklęcie może również usunąć jeden poziom wyczerpania spowodowanego zimnem lub magiczną zimą. Po użyciu tej właściwości nie możesz skorzystać z niej ponownie, dopóki nie ukończysz długiego odpoczynku.\n\nŁaska zimy: W ramach reakcji, gdy ty lub widoczna dla ciebie istota w promieniu 30 stóp otrzymuje obrażenia od zimna, możesz zmniejszyć te obrażenia do 0. Po użyciu reakcja odnawia się po krótkim lub długim odpoczynku.","equipped":"Unequipped; requires attunement"},{"name":"Fomorian Bone Charm","type":"Wondrous item","image":"FomorianBoneCharm.png","icon":"amulet","description":"Kawałek kości olbrzyma wielkości kciuka, niezdarnie wyrzeźbiony w kształt krzywego oka i zawieszony na skórzanym rzemyku. Kość jest nienaturalnie ciężka i lekko ciepła. Fomorianie często wykonują takie amulety z kości swoich wrogów i wymieniają je jako drobne oznaki przychylności.\n\nNosząc amulet, możesz zdecydować się uzyskać ułatwienie w jednym rzucie obronnym na Siłę, Kondycję lub Mądrość. Musisz podjąć tę decyzję przed wykonaniem rzutu. Po użyciu amuletu nie można skorzystać z niego ponownie aż do następnego świtu.","equipped":"Unequipped; requires attunement"},{"name":"Arcane Ink Set","type":"Wondrous item","image":"ArcaneInkSet.png","icon":"pack","description":"Zestaw atramentów ma 3 ładunki i odzyskuje codziennie o świcie 1k3 zużyte ładunki. Gdy używasz go do przepisania zaklęcia do księgi zaklęć lub stworzenia zwoju zaklęcia, możesz wydać 1 ładunek, aby skrócić o połowę wymagany czas kopiowania zaklęcia lub koszt w sztukach złota. Podczas tworzenia zwoju zaklęcia możesz wydać 2 ładunki, aby zwiększyć ST rzutu obronnego przeciwko zaklęciu ze zwoju lub premię do ataku zaklęciem o 1.","equipped":"Unequipped"}]
  },
  {
    "n": "Drogon",
    "k": "Ambitny Czarownik",
    "img": "/campaign/echtra-midst-the-sidhe/res/portraits/drogon.png",
    "poleg": false,
    "status": "Aktywny",
    "player": "",
    "classes": "Czarownik Pór Roku",
    "race": "Drakon",
    "background": "Wybraniec Plemienia",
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
    "level": 5,
    "hp": 44,
    "ac": 13,
    "speed": "30 ft.",
    "stats": ["8 (-1)","14 (+2)","16 (+3)","10 (+0)","10 (+0)","18 (+4)"],
    "items": [{"name":"Pin of Cold Wanderer","type":"Trinket","image":"PinOfColdWanderer.png","icon":"amulet","description":"Przedmiot cudowny (drobiazg), wymaga dostrojenia. Istota dostrojona do tej przypinki otrzymuje premię +5 do rzutów obronnych na Kondycję wykonywanych, aby uniknąć skutków zimna.","equipped":"Unequipped; requires attunement"},{"name":"Seasonbound Focus","type":"Wondrous item","image":"SeasonboundFocus.png","icon":"amulet","description":"Wymaga dostrojenia przez czarownika. Kryształowy pryzmat zmieniający barwę między wiosenną zielenią, letnim złotem, jesiennym bursztynem i zimowym fioletem.\n\nEcho tego, co minęło: Przedmiot może służyć jako fokus magiczny. Gdy go używasz w ten sposób, możesz raz dziennie ignorować składniki materialne o łącznej wartości nieprzekraczającej poziomu czarownika pomnożonego przez 30 sztuk złota.\n\nPęknięte wspomnienie: Raz na długi odpoczynek, gdy wykonujesz rzut na inicjatywę, możesz wybrać jedną możliwość: uzyskać ułatwienie w pierwszym teście ataku zaklęciem albo narzucić utrudnienie w jednym rzucie obronnym przeciwko twojemu pierwszemu zaklęciu.","equipped":"Equipped; requires attunement"},{"name":"Stone of Second Life","type":"Wondrous item","image":"StoneOfSecondLife.png","icon":"amulet","description":"Gdy dostrojona do tego kamienia istota umiera i nie zostanie wskrzeszona w ciągu 1 godziny, zostaje objęta działaniem zaklęcia Reincarnate, a kamień pęka i traci swoją magię.","equipped":"Equipped; requires attunement"},{"name":"Winter’s Cruelty","type":"Wondrous item","image":"Winter'sCruelty.png","icon":"amulet","description":"Ta połowa wisiorka jest lodowato zimna w dotyku. Szron rozchodzi się od niej ostrymi, złowrogimi wzorami, a skóra zbyt długo do niej przyciśnięta drętwieje i blednie.\n\nPo dostrojeniu zyskujesz odporność na obrażenia od zimna oraz niewrażliwość na skutki ekstremalnego zimna opisane w rozdziale 5 Podręcznika Mistrza Podziemi. Możesz rzucić cold metal bez zużywania miejsca na zaklęcie. Rzucając je w ten sposób, możesz dodatkowo nałożyć na istotę stan przerażenia lub wyczerpania, jeśli nie zda ona pierwszego rzutu obronnego. Stan trwa, dopóki istota nie zda rzutu obronnego albo zaklęcie się nie skończy. Po użyciu to rzucenie odnawia się po długim odpoczynku.\n\nKara zimy: W ramach reakcji, gdy widoczna dla ciebie istota w promieniu 30 stóp otrzymuje obrażenia od zimna, możesz podwoić te obrażenia. Po użyciu reakcja odnawia się po krótkim lub długim odpoczynku.","equipped":"Unequipped; requires attunement"},{"name":"Cloak of Protection","type":"Wondrous item","image":"CloakOfProtection.png","icon":"armor","description":"Podczas noszenia tego płaszcza otrzymujesz premię +1 do KP i rzutów obronnych.","equipped":"Equipped; requires attunement"},{"name":"Spear of Ichorsteel","type":"Weapon (spear)","image":"SpearOfIchorsteel.png","icon":"weapon","description":"Rzadki (wymaga dostrojenia). Włócznia została wykuta z jednego kawałka lśniącej, czarnej stali jadowej, przeciętej delikatnymi szkarłatnymi szczelinami. Metal jest nienaturalnie gorący w dotyku, a z ostrza sączą się drobne krople czarnej posoki, które parują, zmieniając się w smugi ciemnej mgły. Wydaje się cięższa, niż powinna, lecz pozostaje idealnie wyważona.\n\nOtrzymujesz premię +1 do rzutów na atak i obrażenia wykonywanych tą magiczną bronią.\n\nŻywy metal: Gdy trafisz istotę tą włócznią, zadajesz dodatkowe 1k4 obrażeń nekrotycznych.\n\nWybuch stali jadowej (1/długi odpoczynek): Gdy trafisz istotę włócznią, możesz sprawić, że z rany wystrzelą poszarpane odłamki stali jadowej. Cel oraz każda wybrana przez ciebie istota w promieniu 5 stóp od niego muszą wykonać rzut obronny na Zręczność o ST 14 albo otrzymają 2k6 obrażeń kłutych.","equipped":"Unequipped"},{"name":"Pearl of Power","type":"Wondrous item","image":"PearlOfPower.png","icon":"amulet","description":"Wymaga dostrojenia przez osobę rzucającą zaklęcia. Gdy masz tę perłę przy sobie, możesz użyć akcji, by wypowiedzieć słowo rozkazu i odzyskać jedno zużyte miejsce na zaklęcie. Jeśli zużyte miejsce było 4. poziomu lub wyższego, odzyskujesz miejsce 3. poziomu. Po użyciu perły nie można skorzystać z niej ponownie aż do następnego świtu.","equipped":"Equipped; requires attunement"}]
  },
  {
    "n": "Grunmor",
    "k": "Zmęczony Ojciec",
    "img": "/campaign/echtra-midst-the-sidhe/res/portraits/grunmor.png",
    "poleg": false,
    "status": "Aktywny",
    "player": "",
    "classes": "Kapłan Dagdy",
    "race": "Krasnolud",
    "background": "Akolita-weteran",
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
    "level": 7,
    "hp": 62,
    "ac": 20,
    "speed": "30 ft.",
    "stats": ["15 (+2)","8 (-1)","16 (+3)","10 (+0)","16 (+3)","10 (+0)"],
    "items": [{"name":"Pin of Cold Wanderer","type":"Trinket","image":"PinOfColdWanderer.png","icon":"amulet","description":"Przedmiot cudowny (drobiazg), wymaga dostrojenia. Istota dostrojona do tej przypinki otrzymuje premię +5 do rzutów obronnych na Kondycję wykonywanych, aby uniknąć skutków zimna.","equipped":"Equipped; requires attunement"},{"name":"Blessing of the Open Hand","type":"Wondrous item","image":"BlessingOfTheOpenHand.png","icon":"amulet","description":"Wymaga dostrojenia przez kleryka. Gładki kamienny amulet z wyrytym symbolem dłoni, ciepły w dotyku.\n\nŁagodna obfitość: Gdy przywracasz innej istocie punkty wytrzymałości, możesz przerzucić każdą wyrzuconą 1 lub 2 na kości. Musisz zachować nowy wynik.\n\nZdejmij brzemię: Raz na długi odpoczynek, gdy rzucasz na inną istotę zaklęcie leczące, możesz usunąć z niej jeden ze stanów: zatruty, przerażony lub oślepiony.","equipped":"Equipped; requires attunement"},{"name":"Stone of Good Luck","type":"Wondrous item","image":"StoneOfGoodLuck.png","icon":"amulet","description":"Gdy masz przy sobie ten wypolerowany agat, otrzymujesz premię +1 do testów cech i rzutów obronnych.","equipped":"Equipped"},{"name":"Bag of Holding","type":"Wondrous item","image":"BagOfHolding.png","icon":"pack","description":"Wnętrze tej torby jest znacznie większe, niż wskazywałyby jej zewnętrzne wymiary: otwór ma około 2 stóp średnicy, a torba jest głęboka na 4 stopy. Może pomieścić do 500 funtów przedmiotów, o łącznej objętości nieprzekraczającej 64 stóp sześciennych. Niezależnie od zawartości waży 15 funtów. Wyjęcie przedmiotu z torby wymaga użycia akcji.\n\nJeśli torba zostanie przeciążona, przebita lub rozerwana, pęka i ulega zniszczeniu, a jej zawartość rozprasza się na Planie Astralnym. Jeśli wywrócisz torbę na lewą stronę, jej zawartość wysypie się bez uszkodzeń, ale przed ponownym użyciem trzeba ją odwrócić na właściwą stronę. Oddychające istoty znajdujące się wewnątrz mogą przeżyć liczbę minut równą 10 podzielonym przez liczbę istot (minimum 1 minutę), po czym zaczynają się dusić.\n\nUmieszczenie torby przechowywania wewnątrz przestrzeni pozawymiarowej stworzonej przez podręczny plecak Hewarda, przenośną dziurę lub podobny przedmiot natychmiast niszczy oba przedmioty i otwiera bramę na Plan Astralny. Brama powstaje w miejscu, w którym jeden przedmiot umieszczono wewnątrz drugiego. Każda istota znajdująca się w promieniu 10 stóp od bramy zostaje przez nią wciągnięta w losowe miejsce na Planie Astralnym. Brama działa tylko w jedną stronę i nie można jej ponownie otworzyć.","equipped":"Unequipped"},{"name":"Staff of Healing","type":"Staff","image":"StaffOfHealing.png","icon":"weapon","description":"Wymaga dostrojenia przez barda, kleryka lub druida. Kostur ma 10 ładunków. Trzymając go, możesz użyć akcji i wydać co najmniej 1 ładunek, aby rzucić z niego jedno z następujących zaklęć, używając własnego ST zaklęć i modyfikatora cechy bazowej: cure wounds (1 ładunek za poziom zaklęcia, maksymalnie do 4. poziomu), lesser restoration (2 ładunki) lub mass cure wounds (5 ładunków). Kostur odzyskuje codziennie o świcie 1k6 + 4 zużyte ładunki. Jeśli wydasz ostatni ładunek, rzuć k20. Przy wyniku 1 kostur znika w błysku światła na zawsze.","equipped":"Unequipped; requires attunement"},{"name":"Llong mewn potel","type":"Wondrous item (Legendary)","image":"LlongMewnPotel.png","icon":"pack","description":"Pięknie wykonana szklana butelka zawiera miniaturowy żaglowiec z masztami, żaglami, olinowaniem, wiosłami i rzeźbionymi postaciami na pokładzie. Statek jest wierną miniaturą łodzi pogrzebowej McLeoda, Trzeciego Króla.\n\nStatek Króla: Gdy butelka znajduje się na dużej, wolnej powierzchni rzeki, morza lub oceanu, możesz wypowiedzieć słowo rozkazu, aby uwolnić statek. Miniaturowa jednostka wypływa z butelki strumieniem zaklętej wody i szybko rośnie, aż osiągnie pełne rozmiary żaglowca. Statek ma 100 stóp długości, 25 stóp szerokości i 45 stóp wysokości od stępki do szczytu najwyższego masztu. Może pomieścić do 20 istot załogi, a jego ładowność wynosi 50 ton. Prędkość żeglugi to 4 mile na godzinę (96 mil dziennie).\n\nPowrót do butelki: Gdy pełnowymiarowy statek unosi się na dużej, wolnej powierzchni rzeki, morza lub oceanu, możesz ponownie wypowiedzieć słowo rozkazu. Cała jednostka natychmiast zaczyna się kurczyć i wpływa z powrotem do butelki. Istoty na pokładzie pozostają na zewnątrz, gdy statek się zmniejsza; niemagiczne przedmioty na pokładzie również zmniejszają swoje rozmiary. Przedmioty magiczne nie ulegają zmianie.\n\nPrzemiana związana z wodą: Statek można uwolnić z butelki lub ponownie w niej zamknąć wyłącznie wtedy, gdy butelka lub statek znajduje się na dużej, wolnej powierzchni wody. Przemiana nie może nastąpić w kałuży, fontannie, wannie, małym stawie, wąskim kanale ani innym podobnie ograniczonym zbiorniku.","equipped":"Unequipped"},{"name":"Trident of Manannán","type":"Artifact weapon (trident)","image":"TridentOfMananann.png","icon":"weapon","description":"Mówi się, że ten pradawny trójząb został stworzony dla Manannána mac Lira, władcy mórz i strażnika dróg między światem śmiertelników a Zaświatami. Jego trzy ostrza są z ciemnego srebra i zawsze pokrywa je cienka warstwa morskiej wody, a drzewiec zdobią pradawne spirale i ryte fale.\n\nOtrzymujesz premię +1 do rzutów na atak i obrażenia wykonywanych tą magiczną bronią. Po wykonaniu nią ataku dystansowego trójząb natychmiast wraca do twojej dłoni, niezależnie od tego, czy atak trafił. Przy trafieniu zadaje dodatkowe 1k6 obrażeń od zimna.\n\nBłogosławieństwo Króla Morza: Trzymając trójząb, zyskujesz szybkość pływania równą szybkości chodzenia i możesz oddychać pod wodą. Teren trudny spowodowany wodą, błotem lub sypkim piaskiem nie spowalnia cię.\n\nPrzejście Manannána: Możesz zastąpić jeden atak rzutem trójzębem w wolne miejsce, które widzisz w odległości do 60 stóp, a następnie natychmiast teleportować się w miejsce, w którym wylądował. Trójząb wraca potem do twojej dłoni.\n\nPrzywołanie przypływów: Możesz rzucić tidal wave 3 razy dziennie bez zużywania miejsca na zaklęcie.","equipped":"Unequipped; requires attunement"},{"name":"+1 Splint Armor","type":"Armor","image":"Splint+1.png","icon":"armor","description":"Podczas noszenia tej zbroi otrzymujesz premię +1 do KP. Zbroja składa się z wąskich, pionowych metalowych listew przynitowanych do skórzanego podkładu, noszonego na pikowanej odzieży. Elastyczna kolczuga chroni stawy.","equipped":"Equipped"}]
  },
  {
    "n": "Caden Argall",
    "k": "Naiwny Syn",
    "img": "/campaign/echtra-midst-the-sidhe/res/portraits/caden.png",
    "poleg": false,
    "status": "Wycofany",
    "player": "",
    "classes": "Łowca Straży Przedniej",
    "race": "Człowiek",
    "background": "Strażnik Wiejski",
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
    "level": 4,
    "hp": 37,
    "ac": 17,
    "speed": "35 ft.",
    "stats": ["12 (+1)","16 (+3)","14 (+2)","8 (-1)","14 (+2)","10 (+0)"],
    "items": [{"name":"Pin of Cold Wanderer","type":"Trinket","image":"PinOfColdWanderer.png","icon":"amulet","description":"Przedmiot cudowny (drobiazg), wymaga dostrojenia. Istota dostrojona do tej przypinki otrzymuje premię +5 do rzutów obronnych na Kondycję wykonywanych, aby uniknąć skutków zimna.","equipped":"Equipped; requires attunement"},{"name":"Longbow +1","type":"Weapon","image":"Longbow+1.png","icon":"weapon","description":"Czy to dzięki demonicznemu błogosławieństwu, darowi istoty niebiańskiej, szalonemu eksperymentowi, czy mistrzowskiemu rzemiosłu, ta broń została ulepszona, by jej dzierżyciel mógł siać większe spustoszenie. Otrzymujesz premię do rzutów na atak i obrażenia wykonywanych tą magiczną bronią.","equipped":"Unequipped"},{"name":"Stone of Good Luck","type":"Wondrous item","image":"StoneOfGoodLuck.png","icon":"amulet","description":"Gdy masz przy sobie ten wypolerowany agat, otrzymujesz premię +1 do testów cech i rzutów obronnych.","equipped":"Equipped"},{"name":"Belt of the Running Stag","type":"Wondrous item","image":"BeltOfTheRunningStag.png","icon":"armor","description":"Wymaga dostrojenia przez łowcę. Skórzany pas ozdobiony rzeźbionymi motywami poroża. Delikatnie pachnie sosną i mroźnym powietrzem.\n\nPęd łowów: Raz na długi odpoczynek, gdy wykonujesz akcję Atak, dzierżąc dwie bronie do walki wręcz, możesz w ramach tej samej akcji wykonać jeden dodatkowy atak drugą ręką.\n\nNieustanny ruch: Twoja szybkość poruszania się zwiększa się o 5 stóp.","equipped":"Equipped; requires attunement"},{"name":"+1 Breastplate","type":"Armor","image":"Breastplate+1.png","icon":"armor","description":"Podczas noszenia tej zbroi otrzymujesz premię +1 do KP. Składa się ona z dopasowanego metalowego napierśnika noszonego na elastycznej skórzanej odzieży. Choć pozostawia ręce i nogi stosunkowo słabo chronione, dobrze osłania najważniejsze organy, nie ograniczając znacząco swobody ruchów.","equipped":"Equipped"}]
  },
  {
    "n": "Sigrun",
    "k": "Doświadczona Druidka",
    "img": "/campaign/echtra-midst-the-sidhe/res/portraits/sigrun.png",
    "poleg": false,
    "status": "Aktywna",
    "player": "",
    "classes": "Druidka Księżyca",
    "race": "Elfka",
    "background": "Pustelniczka",
    "bio": [
      "Elfka i druidka.",
      "Elfka, druidka."
    ],
    "description": "Elfka i druidka.",
    "impression": "Elfka, druidka.",
    "ties": [],
    "level": 7,
    "hp": 59,
    "ac": 18,
    "speed": "30 ft.",
    "stats": ["8 (-1)","16 (+3)","16 (+3)","10 (+0)","16 (+3)","8 (-1)"],
    "items": [{"name":"Robe of the Hag","type":"Wondrous item","image":"RobeOfTheHag.png","icon":"armor","description":"Podczas noszenia szaty, jeśli nie masz na sobie zbroi, twoja KP wynosi 13 + modyfikator Zręczności. Nadal możesz korzystać z tarczy.\n\nMagia skażona snem: Szata ma 5 ładunków i odzyskuje codziennie o zmierzchu 1k4 + 1 zużytych ładunków. Nosząc ją, możesz wydawać ładunki, aby rzucać następujące zaklęcia (ST rzutu obronnego przeciw zaklęciom jest równe twojemu ST): Disguise Self (1 ładunek), Cause Fear (1 ładunek), Sleep (1 ładunek), Misty Step (2 ładunki), Bestow Curse (3 ładunki).","equipped":"Equipped; requires attunement"},{"name":"Pearl of Power","type":"Wondrous item","image":"PearlOfPower.png","icon":"amulet","description":"Wymaga dostrojenia przez osobę rzucającą zaklęcia. Gdy masz tę perłę przy sobie, możesz użyć akcji, by wypowiedzieć słowo rozkazu i odzyskać jedno zużyte miejsce na zaklęcie. Jeśli zużyte miejsce było 4. poziomu lub wyższego, odzyskujesz miejsce 3. poziomu. Po użyciu perły nie można skorzystać z niej ponownie aż do następnego świtu.","equipped":"Equipped; requires attunement"},{"name":"Gauntlets of Drake Power","type":"Wondrous item","image":"GauntletsOfDrakePower.png","icon":"armor","description":"Podczas noszenia tych rękawic twoja Siła wynosi 19. Nie wywierają one na ciebie żadnego wpływu, jeśli bez nich twoja Siła wynosi już 19 lub więcej.","equipped":"Equipped"},{"name":"Boots of Elvenkind","type":"Wondrous item","image":"BootsOfElvenkind.png","icon":"armor","description":"Podczas noszenia tych butów twoje kroki nie wydają żadnego dźwięku, niezależnie od powierzchni, po której się poruszasz. Otrzymujesz również ułatwienie w testach Zręczności (Skradanie się), które polegają na cichym poruszaniu się.","equipped":"Equipped"}]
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
      },
      {
        "t": "Teoretyczna hydra",
        "num": "S029",
        "d": "",
        "yt": [],
        "txt": "Dopłynęliśmy wreszcie w pobliże wybrzeża Fomorian, a po drodze jeszcze raz zastanawialiśmy się, czy pomysł zabicia Balora ma jakikolwiek sens. Na statku spotkaliśmy Karonach — potężną smoczycę, która zgodziła się nam pomóc w zamieszaniu w mieście Fomorian, jeśli w zamian uwolnimy jej siostrę z kuźni Balora. Opowiedziała też o swoim bracie, Feile Kanakim: został roztrzaskany przez bogów, ale według niej pewnego dnia powróci. Wspomniała również o tajemniczej istocie zwanej KT na Krzywych Zębach, przed którą niegdyś uciekali nawet bogowie. Karonach wskazała nam ukrytą jaskinię, używaną przez Fomorian do niepostrzeżonego przemieszczania się.\n\nWyruszyliśmy w stronę wejścia, a następnie ruszyliśmy ciemnym tunelem w głąb skały. Po drodze zdecydowaliśmy się na długi odpoczynek, żeby odzyskać siły i przygotować zaklęcia. Następnego dnia dotarliśmy do wielkich drzwi z czarnego kamienia. Fakin poradził sobie z fomoriańskim zamkiem, a za drzwiami znaleźliśmy salę z posadzką pokrytą symbolami węża, hydry, skorpiona i pająka. Próbowaliśmy rozgryźć zasadę zagadki, ale gdy na kaflu z symbolem hydry pojawił się chowaniec, sufit pękł i na salę spadła prawdziwa hydra.\n\nWalka okazała się wyjątkowo ciężka. Hydra odrastała jej kolejne głowy, a drużyna musiała walczyć nie tylko z nią, lecz także z fomoriańskim magiem i iluzjami ogromnych węży, które potrafiły zadawać prawdziwy ból. Fakin ledwo trzymał się na nogach, Sigrun przyjmowała na siebie kolejne ataki, a reszta próbowała leczyć rannych i przełamać obronę przeciwników. Ostatecznie udało się pokonać hydrę i rozprawić z iluzorycznymi wężami, a Fakin zadał magowi potężny cios, roztrzaskując jego tarczę i rozcinając mu gardło.\n\nPo walce dotarliśmy do kolejnej sali, będącej czymś w rodzaju balkonu nad niewielkim dziedzińcem. Znajdował się tam kamienny ołtarz z wężem i szafirowymi oczami, magiczny krąg z kotłem nad zielonym ogniem, dziwne pnącza oraz tajemniczy obiekt przypominający trójkąt. Na tym zakończyliśmy eksplorację — wygląda na to, że prawdziwe sekrety tego miejsca dopiero przed nami."
      }
    ]
  }
]};
if(!Array.isArray(campaignData.characters)||!campaignData.characters.length)throw new Error("Campaign data must include at least one character.");
if(!Array.isArray(campaignData.chronicle))throw new Error("Campaign chronicle data must be an array.");
campaignData.characters.forEach(c=>{if(!c.n||!Array.isArray(c.stats)||!Array.isArray(c.items))throw new Error("Invalid character data: "+(c.n||"unnamed"))});
window.SOA_CAMPAIGN_DATA=deepFreeze(campaignData);
