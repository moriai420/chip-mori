// Service worker di MORI'S: tutta la logica e' in extras/sw-core.js (uguale per tutti i siti).
// Quando aggiorni il sito alza "version": i telefoni scaricano i file nuovi.
importScripts("extras/sw-core.js");
SS_SW({
  id: "mori",
  version: 6,
  core: [
  "./",
  "index.html",
  "index_mori.html",
  "style_mori.css",
  "app_mori.js",
  "diario-foto.js",
  "suonerie_mori.js",
  "manifest_mori.json",
  "config.js",
  "site-config.js?v=3",
  "extras/extras.js?v=3",
  "extras/extras.css?v=3",
  "readme/readme.js?v=3",
  "readme/readme_mori.css?v=3",
  "tamagochi/pou_mori.html",
  "tamagochi/pou_mori.css",
  "tamagochi/pou_mori.js",
  "mama/mama.html",
  "mama/mama.css",
  "mama/mama.js",
  "games/index.html",
  "games/galaga.html",
  "games/peggle.html",
  "games/block-blaster.html",
  "daily-meme/daily-meme.html",
  "daily-meme/daily-meme.css",
  "daily-meme/daily-meme.js",
  "daily-meme/config.js",
  "daily-meme/bottone.js"
]
});
