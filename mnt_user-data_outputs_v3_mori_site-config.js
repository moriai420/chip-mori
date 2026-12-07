// SITE-CONFIG // le impostazioni di questo sito. Qui si cambia tutto cio' che e' diverso da un sito all'altro.
window.SITE = {
  id: "mori",
  name: "SOFT.SIGNAL // MORI'S",
  // aumenta questo numero ogni volta che aggiorni il sito: compare un pallino sul read-me con le novita'
  version: 3,
  changelog: [
  {
    "v": 3,
    "date": "07/12/2026",
    "items": [
      "nuove impostazioni: tema notte o contrasto alto, testo grande, meno animazioni, suoni on/off",
      "il diario si può chiudere con un PIN",
      "uso offline: puoi salvare foto e brani sul telefono",
      "backup: esporta e importa i tuoi dati",
      "tutorial: come mettere il sito sulla schermata Home"
    ]
  },
  {
    "v": 2,
    "date": "06/12/2026",
    "items": [
      "nuovo read-me.exe con il tutorial",
      "il daily meme ha un bottone sempre a portata di mano"
    ]
  }
],
  // codice d'ingresso del sito: serve solo per "ho dimenticato il PIN" del diario (deve essere uguale a SECRET_CODE in app_mori.js)
  unlockCode: "1102",
  // quali dati finiscono nel backup (devono combaciare con le chiavi usate da app_mori.js)
  storagePrefixes: ["mori_", "nfc_"],
  dbNames: ["mori_blobs_v1"],
  // "scrivimi" nel read-me: compila almeno uno dei due. whatsapp = numero con prefisso, senza + (es. "393331234567"); telegram = nome utente senza @
  contact: {
    whatsapp: "",
    telegram: "",
    intro: "vuoi dirmi qualcosa? scegli un messaggio o scrivine uno.",
    presets: ["pensami!", "chiamami quando puoi", "ti voglio bene ♥"]
  },
  // file salvati dal bottone "salva tutto offline"
  offlineAssets: [
  "assets/audio/canzone1.mp3",
  "assets/audio/canzone2.mp3",
  "assets/audio/canzone3.mp3",
  "assets/foto/citta1.jpg",
  "assets/foto/citta2.jpg",
  "assets/foto/citta3.jpg",
  "assets/foto/citta4.jpg",
  "assets/foto/citta5.jpg",
  "assets/foto/citta6.jpg",
  "assets/foto/citta7.jpg",
  "assets/foto/cover1.gif",
  "assets/foto/cover1.jpg",
  "assets/foto/cover2.jpg",
  "assets/foto/cover3.jpg",
  "assets/foto/icon-192.png",
  "assets/foto/icona-sito.gif",
  "assets/foto/mare1.jpg",
  "assets/foto/mare2.jpg",
  "assets/foto/mare3.jpg",
  "assets/foto/mare4.jpg",
  "assets/foto/mare5.jpg",
  "assets/foto/sfondo.jpg"
]
};
