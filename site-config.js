window.SITE = {
  id: "mori",
  name: "SOFT.SIGNAL // MORI'S",
  unlockCode: "1102",
  birthday: { month: 4, day: 27 }, // mese 1-12 (4 = aprile)
  friendSince: "2005-04-27",

  // Colori base del sito (cambia questi per ogni persona/sito)
  colors: {
    pink: "#a98bec",
    pinkSoft: "#d9c8fb",
    green: "#22b3a0",
    shellBg: "#d9dcd6",
    panelBg: "#eceee9",
    ink: "#2a2147",
    borderDark: "#3b2f63"
  },

  // Alza "version" quando aggiorni: fa comparire il pallino "Novità"
  version: 4,
  changelog: [
    {
      v: 4,
      date: "07/12/2026",
      items: [
        "PIN separato per il diario",
        "nuovi temi, testo grande, meno animazioni e suoni on/off",
        "bottone 'scrivimi' su WhatsApp / Telegram",
        "salvataggio offline completo di foto e mp3",
        "link YouTube -> MP3 nella sezione suonerie"
      ]
    }
  ],

  // "Scrivimi" (senza server: apre wa.me o t.me con testo già pronto)
  contact: {
    whatsapp: "393519190662", // es. "393331234567" (senza +)
    defaultText: "ciao troia come stai"
  },

  // Endpoint opzionale per YouTube -> MP3 (es. funzione Vercel/Netlify o istanza Cobalt)
  // Deve accettare POST { url } e restituire il file audio (o { url: "https://..." })
  ytToMp3Endpoint: "",

  letter: {
    heading: "buon natale mori ⋆✴︎˚｡⋆,",
    paragraphs: [
      "questo spazio è tutto tuo: musica per staccare o concentrarti, gallerie foto, minigiochi, un diario privato e qualche strumento rapido per la quotidianità.",
      "spero che quest'anno tu potrai riscattarti!! ANDRAI IN GIAPPONE!!!",
      "buon natale! sii felice ♥"
    ],
    signature: "ti voglio bene, serena☆"
  },

  tracks: [
    {
      id: "song-1",
      title: "dance to this",
      artist: "troye sivan ft. ariana grande",
      src: "assets/audio/canzone1.mp3",
      cover: "assets/foto/cover1.jpg"
    }
  ],

  memories: [
    {
      id: "mem-1",
      title: "mare",
      date: "",
      thumb: "assets/foto/mare1.jpg",
      photos: [
        "assets/foto/mare1.jpg",
        "assets/foto/mare2.jpg",
        "assets/foto/mare3.jpg",
        "assets/foto/mare4.jpg",
        "assets/foto/mare5.jpg"
      ],
      description: "",
      trackId: "song-1"
    }
  ],

  fortunes: [
    "sei una cacona bakona",
    "anche se sei piena di difetti, ti amo lo stesso",
    "oggi sei bellissima, come sempre"
  ],

  offlineAssets: [
    "./",
    "index.html",
    "style.css",
    "app.js",
    "suonerie.js",
    "site-config.js",
    "assets/audio/canzone1.mp3",
    "assets/foto/cover1.jpg",
    "assets/foto/mare1.jpg",
    "assets/foto/sfondo.jpg"
  ]
};