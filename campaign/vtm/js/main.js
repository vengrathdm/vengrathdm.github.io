// Entry point — wires all 6 sections with lazy loading for Tactical Map & 3D Evidence Vault
import { CAMPAIGN_DATA } from "../data/campaign-data.js";
import { createRouter } from "./nav.js";
import { initCharacters } from "./dossier.js";
import { initChronicle } from "./chronicle.js";
import { initMap } from "./map.js";
import { initAmbient } from "./ambient.js";

let arkanaModule = null;
let router = null;

const chronicle = initChronicle(CAMPAIGN_DATA.chronicle);
const characters = initCharacters(CAMPAIGN_DATA.characters, (id) => router?.go(id));

function jumpToChronicleSession(sessionNum) {
  router.go("kronika");
  setTimeout(() => chronicle.openSession(sessionNum), 820);
}

async function setArkanaActive(active) {
  if (active && !arkanaModule) {
    arkanaModule = await import("./arkana.js");
  }
  arkanaModule?.setActive(active);
}

router = createRouter({
  onActivate(id) {
    if (id !== "postaci") characters.closeIfOpen();
    chronicle.setVisible(id === "kronika");
    if (id === "mapa") initMap(jumpToChronicleSession);
    setArkanaActive(id === "arkana");
  },
});

initAmbient();
