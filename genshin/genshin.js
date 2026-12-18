// genshin.js — genshin tracker di mori (tutto manuale, salvato in localStorage, zero dipendenze).
// va caricato da genshin/index.html (o in una pagina con #gt-standalone-mount).
(() => {
  "use strict";
  if (window.__MORI_GENSHIN_TRACKER__) return;
  window.__MORI_GENSHIN_TRACKER__ = true;

  const STORAGE_KEY = "genshin_tracker_v1";
  const EXPORT_PREFIX = "genshin-tracker-";
  const EMBEDDED_CSS = "/* genshin.css — Genshin Tracker (usa esclusivamente le variabili colore del sito) */\n\n.gt-root,\n.gt-modal,\n.gt-toast {\n  --gt-c1: var(--pink, #a98bec);\n  --gt-c2: var(--green, #22b3a0);\n  --gt-c1-ink: #1f1836;\n  --gt-c2-ink: #122925;\n  --gt-c1-soft: rgba(169, 139, 236, 0.16);\n  --gt-c2-soft: rgba(34, 179, 160, 0.15);\n  --gt-c1-mid: rgba(169, 139, 236, 0.34);\n  --gt-c2-mid: rgba(34, 179, 160, 0.3);\n  --gt-border: var(--border-dark, #3b2f63);\n  --gt-border-soft: rgba(59, 47, 99, 0.18);\n  --gt-ink: var(--ink, #2a2147);\n  --gt-muted: #5d5580;\n  --gt-panel: var(--panel-bg, #eceee9);\n  --gt-surface: #f5f6f3;\n  --gt-well: #e2e5df;\n  --gt-frame: rgba(169, 139, 236, 0.2);\n  --gt-danger: #9e2240;\n  --gt-danger-soft: rgba(158, 34, 64, 0.1);\n  --gt-font-display: var(--font-title, \"Space Mono\", ui-monospace, SFMono-Regular, monospace);\n  --gt-font-body: var(--font-body, \"JetBrains Mono\", ui-monospace, SFMono-Regular, monospace);\n\n  box-sizing: border-box;\n  font-family: var(--gt-font-body);\n  color: var(--gt-ink);\n  line-height: 1.45;\n  text-transform: lowercase;\n}\n\n.gt-root *,\n.gt-root *::before,\n.gt-root *::after,\n.gt-modal *,\n.gt-modal *::before,\n.gt-modal *::after,\n.gt-toast *,\n.gt-toast *::before,\n.gt-toast *::after {\n  box-sizing: border-box;\n}\n\n.gt-root input,\n.gt-root textarea,\n.gt-root select,\n.gt-root button,\n.gt-modal input,\n.gt-modal textarea,\n.gt-modal select,\n.gt-modal button {\n  text-transform: lowercase;\n}\n\n.gt-root ::placeholder,\n.gt-modal ::placeholder {\n  text-transform: lowercase;\n}\n\n.gt-root .gt-raw-case,\n.gt-modal .gt-raw-case,\n.gt-root .gt-raw-case::placeholder,\n.gt-modal .gt-raw-case::placeholder {\n  text-transform: none;\n}\n\n#tab-genshin {\n  display: none;\n}\n\n#tab-genshin.active {\n  display: block;\n}\n\n.gt-hidden {\n  display: none !important;\n}\n\n.gt-root h1,\n.gt-root h2,\n.gt-root h3,\n.gt-root h4,\n.gt-root button,\n.gt-root label,\n.gt-modal h3,\n.gt-modal h4,\n.gt-modal button,\n.gt-modal label {\n  font-family: var(--gt-font-display);\n}\n\n.gt-root :focus-visible,\n.gt-modal :focus-visible,\n.gt-toast :focus-visible {\n  outline: 3px solid var(--gt-c2);\n  outline-offset: 2px;\n}\n\n/* Pulsanti */\n.gt-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  min-height: 40px;\n  padding: 7px 14px;\n  font-family: var(--gt-font-display);\n  font-weight: 700;\n  font-size: 13px;\n  line-height: 1;\n  white-space: nowrap;\n  flex-shrink: 0;\n  border: 2px solid var(--gt-border);\n  border-radius: 6px;\n  background: var(--gt-well);\n  color: var(--gt-ink);\n  box-shadow: inset 1px 1px 0 rgba(255, 255, 255, 0.72), 2px 2px 0 var(--gt-border);\n  cursor: pointer;\n  transition: transform 120ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 120ms cubic-bezier(0.16, 1, 0.3, 1), filter 120ms ease;\n}\n\n.gt-btn:hover:not(:disabled) {\n  filter: brightness(0.96);\n}\n\n.gt-btn:active:not(:disabled) {\n  transform: translate(1px, 1px);\n  box-shadow: inset 1px 1px 0 rgba(255, 255, 255, 0.4);\n}\n\n.gt-btn:disabled {\n  opacity: 0.5;\n  cursor: not-allowed;\n}\n\n.gt-btn-primary {\n  background: var(--gt-c1);\n  color: var(--gt-c1-ink);\n}\n\n.gt-btn-secondary {\n  background: var(--gt-c2);\n  color: var(--gt-c2-ink);\n}\n\n.gt-btn-danger {\n  background: var(--gt-surface);\n  color: var(--gt-danger);\n}\n\n.gt-btn-danger:hover:not(:disabled) {\n  background: var(--gt-danger-soft);\n}\n\n.gt-btn-sm {\n  min-height: 36px;\n  padding: 6px 10px;\n  font-size: 12px;\n}\n\n.gt-btn-sm svg {\n  width: 14px;\n  height: 14px;\n}\n\n.gt-btn-icon {\n  min-width: 40px;\n  min-height: 40px;\n  padding: 0;\n}\n\n@media (max-width: 639px) {\n  .gt-btn-icon {\n    min-width: 44px;\n    min-height: 44px;\n  }\n}\n\n.gt-gear-btn svg {\n  transition: transform 220ms cubic-bezier(0.16, 1, 0.3, 1);\n}\n\n.gt-gear-btn:hover svg {\n  transform: rotate(45deg);\n}\n\n.gt-hide-xs {\n  display: none;\n}\n\n@media (min-width: 420px) {\n  .gt-hide-xs {\n    display: inline;\n  }\n}\n\n/* Input */\n.gt-input {\n  width: 100%;\n  min-width: 0;\n  min-height: 40px;\n  padding: 7px 10px;\n  font-family: var(--gt-font-body);\n  font-size: 13px;\n  color: var(--gt-ink);\n  background: #ffffff;\n  border: 2px solid var(--gt-border);\n  border-radius: 6px;\n  transition: box-shadow 140ms ease;\n}\n\n.gt-input:focus {\n  outline: none;\n  box-shadow: 0 0 0 3px var(--gt-c1-mid);\n}\n\n.gt-input::placeholder {\n  color: var(--gt-muted);\n  opacity: 0.78;\n}\n\n.gt-input-sm {\n  min-height: 36px;\n  padding: 5px 8px;\n  font-size: 12.5px;\n}\n\n.gt-input-num {\n  font-variant-numeric: tabular-nums;\n}\n\n.gt-textarea {\n  min-height: 60px;\n  resize: vertical;\n  line-height: 1.4;\n}\n\n.gt-checkbox {\n  width: 18px;\n  height: 18px;\n  accent-color: var(--gt-c2);\n  cursor: pointer;\n  flex-shrink: 0;\n}\n\n/* Header e segment control */\n.gt-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: flex-end;\n  justify-content: space-between;\n  gap: 12px;\n  padding-bottom: 16px;\n  margin-bottom: 18px;\n  border-bottom: 2px solid var(--gt-border-soft);\n}\n\n.gt-head-left {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.gt-title {\n  margin: 0;\n  font-size: clamp(20px, 3vw, 26px);\n  font-weight: 700;\n  letter-spacing: -0.02em;\n  color: var(--gt-ink);\n}\n\n.gt-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n}\n\n@media (min-width: 640px) {\n  .gt-actions {\n    gap: 8px;\n  }\n}\n\n.gt-segment {\n  display: inline-flex;\n  align-items: center;\n  gap: 3px;\n  padding: 3px;\n  background: var(--gt-well);\n  border: 2px solid var(--gt-border);\n  border-radius: 7px;\n  width: fit-content;\n}\n\n.gt-segment-btn {\n  min-height: 34px;\n  padding: 4px 11px;\n  font-family: var(--gt-font-display);\n  font-weight: 700;\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n  color: var(--gt-muted);\n  background: transparent;\n  border: 0;\n  border-radius: 4px;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: background-color 140ms ease, color 140ms ease;\n}\n\n.gt-segment-btn:hover {\n  color: var(--gt-ink);\n}\n\n.gt-segment-btn[aria-pressed=\"true\"] {\n  background: var(--gt-c1);\n  color: var(--gt-c1-ink);\n  box-shadow: 0 0 0 1.5px var(--gt-border);\n}\n\n/* Toolbar galleria */\n.gt-toolbar {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  margin-bottom: 14px;\n}\n\n.gt-toolbar-left {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  flex: 1 1 240px;\n  min-width: 0;\n}\n\n.gt-search-wrap {\n  position: relative;\n  width: 100%;\n  max-width: 260px;\n  min-width: 150px;\n  flex: 1 1 160px;\n}\n\n.gt-search-wrap .gt-input {\n  padding-left: 32px;\n}\n\n.gt-search-icon {\n  position: absolute;\n  left: 10px;\n  top: 50%;\n  transform: translateY(-50%);\n  width: 14px;\n  height: 14px;\n  color: var(--gt-muted);\n  pointer-events: none;\n}\n\n.gt-meta-line {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  font-size: 11.5px;\n  font-variant-numeric: tabular-nums;\n  color: var(--gt-muted);\n}\n\n/* Card & Cornice immagine */\n.gt-card {\n  background: var(--gt-surface);\n  border: 2px solid var(--gt-border);\n  border-radius: 8px;\n  box-shadow: 2px 2px 0 var(--gt-border);\n}\n\n.gt-card-btn {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  width: 100%;\n  padding: 6px;\n  text-align: left;\n  color: var(--gt-ink);\n  cursor: pointer;\n  transition: transform 150ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 150ms cubic-bezier(0.16, 1, 0.3, 1), background-color 150ms ease;\n}\n\n@media (min-width: 640px) {\n  .gt-card-btn {\n    padding: 8px;\n  }\n}\n\n.gt-card-btn:hover {\n  transform: translate(-1px, -1px);\n  box-shadow: 3px 3px 0 var(--gt-border);\n  background: #ffffff;\n}\n\n.gt-card-btn:active {\n  transform: translate(1px, 1px);\n  box-shadow: 1px 1px 0 var(--gt-border);\n}\n\n.gt-art-frame {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  overflow: hidden;\n  background-color: var(--gt-frame);\n  background-image:\n    linear-gradient(45deg, rgba(59, 47, 99, 0.045) 25%, transparent 25%),\n    linear-gradient(-45deg, rgba(59, 47, 99, 0.045) 25%, transparent 25%),\n    linear-gradient(45deg, transparent 75%, rgba(59, 47, 99, 0.045) 75%),\n    linear-gradient(-45deg, transparent 75%, rgba(59, 47, 99, 0.045) 75%);\n  background-size: 14px 14px;\n  background-position: 0 0, 0 7px, 7px -7px, -7px 0;\n  border: 2px solid var(--gt-border);\n  border-radius: 6px;\n}\n\n.gt-art-frame img {\n  display: block;\n  max-width: 100%;\n  max-height: 100%;\n  object-fit: contain;\n}\n\n.gt-frame-square {\n  aspect-ratio: 1 / 1;\n  width: 100%;\n  padding: 4px;\n}\n\n.gt-frame-showcase {\n  width: 100%;\n  height: 250px;\n  padding: 12px;\n}\n\n.gt-frame-showcase-wpn {\n  width: 100%;\n  height: 220px;\n  padding: 14px;\n}\n\n@media (min-width: 640px) {\n  .gt-frame-showcase {\n    height: 310px;\n  }\n  .gt-frame-showcase-wpn {\n    height: 260px;\n  }\n}\n\n@media (min-width: 768px) {\n  .gt-frame-showcase {\n    height: 100%;\n    min-height: 340px;\n    max-height: 470px;\n  }\n  .gt-frame-showcase-wpn {\n    height: 100%;\n    min-height: 280px;\n    max-height: 380px;\n  }\n}\n\n.gt-frame-full {\n  min-height: 240px;\n  max-height: 60vh;\n  width: 100%;\n  padding: 12px;\n}\n\n.gt-frame-weapon {\n  height: 150px;\n  width: 100%;\n  padding: 10px;\n}\n\n.gt-frame-weapon-lg {\n  height: 220px;\n  width: 100%;\n  padding: 12px;\n}\n\n.gt-frame-artifact {\n  height: 82px;\n  width: 100%;\n  padding: 6px;\n}\n\n.gt-frame-thumb {\n  width: 48px;\n  height: 48px;\n  padding: 3px;\n  flex-shrink: 0;\n}\n\n.gt-frame-thumb-sm {\n  width: 34px;\n  height: 34px;\n  padding: 2px;\n  flex-shrink: 0;\n}\n\n.gt-frame-empty {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  padding: 6px;\n  text-align: center;\n  font-family: var(--gt-font-display);\n  font-size: 11px;\n  color: var(--gt-muted);\n}\n\n.gt-wpn-glyph {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  padding: 6px;\n  border-radius: 6px;\n  border: 1.5px solid var(--gt-border);\n  background: var(--gt-surface);\n  color: var(--gt-ink);\n}\n\n/* Griglia compatta (piccola anche sul telefono) */\n.gt-compact-grid {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 8px;\n}\n\n@media (min-width: 480px) {\n  .gt-compact-grid {\n    grid-template-columns: repeat(4, minmax(0, 1fr));\n    gap: 10px;\n  }\n}\n\n@media (min-width: 680px) {\n  .gt-compact-grid {\n    grid-template-columns: repeat(5, minmax(0, 1fr));\n    gap: 12px;\n  }\n}\n\n@media (min-width: 920px) {\n  .gt-compact-grid {\n    grid-template-columns: repeat(6, minmax(0, 1fr));\n    gap: 12px;\n  }\n}\n\n@media (min-width: 1120px) {\n  .gt-compact-grid {\n    grid-template-columns: repeat(7, minmax(0, 1fr));\n    gap: 12px;\n  }\n}\n\n.gt-tile-meta {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  padding: 0 2px;\n  min-width: 0;\n}\n\n.gt-tile-name {\n  display: block;\n  font-family: var(--gt-font-display);\n  font-size: 11px;\n  font-weight: 700;\n  line-height: 1.25;\n  text-align: center;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  color: var(--gt-ink);\n}\n\n@media (min-width: 640px) {\n  .gt-tile-name {\n    font-size: 12px;\n  }\n}\n\n/* Stato vuoto */\n.gt-empty {\n  padding: 24px 6px;\n}\n\n.gt-empty-hero {\n  max-width: 520px;\n  margin: 0 auto;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  text-align: center;\n  gap: 12px;\n}\n\n.gt-empty-hero h2 {\n  margin: 4px 0 0;\n  font-size: clamp(18px, 2.5vw, 20px);\n  font-weight: 700;\n  text-wrap: balance;\n}\n\n.gt-empty-hero p {\n  margin: 0;\n  font-size: 13px;\n  color: var(--gt-muted);\n}\n\n.gt-empty-actions {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: center;\n  gap: 10px;\n  margin-top: 6px;\n}\n\n.gt-empty-pillars {\n  max-width: 760px;\n  margin: 26px auto 0;\n  padding-top: 18px;\n  border-top: 2px solid var(--gt-border-soft);\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));\n  gap: 16px;\n}\n\n.gt-empty-pillars strong {\n  display: block;\n  font-family: var(--gt-font-display);\n  font-size: 12px;\n  margin-bottom: 4px;\n}\n\n.gt-empty-pillars p {\n  margin: 0;\n  font-size: 12px;\n  color: var(--gt-muted);\n}\n\n.gt-dashed-box {\n  padding: 22px 16px;\n  text-align: center;\n  font-size: 12px;\n  color: var(--gt-muted);\n  border: 2px dashed rgba(59, 47, 99, 0.38);\n  border-radius: 8px;\n  background: rgba(245, 246, 243, 0.65);\n}\n\n/* Barra dettaglio */\n.gt-detail-bar {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  padding-bottom: 12px;\n  margin-bottom: 20px;\n  border-bottom: 2px solid var(--gt-border-soft);\n}\n\n.gt-detail-bar-left {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 10px;\n}\n\n.gt-hint {\n  font-size: 12px;\n  color: var(--gt-muted);\n}\n\n/* Showcase sola lettura personaggio & arma */\n.gt-stack-lg {\n  display: flex;\n  flex-direction: column;\n  gap: 20px;\n}\n\n.gt-showcase-grid {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  gap: 16px;\n}\n\n.gt-showcase-name {\n  margin: 0;\n  font-size: clamp(22px, 3.2vw, 30px);\n  font-weight: 700;\n  letter-spacing: -0.02em;\n  line-height: 1.2;\n  text-wrap: balance;\n  color: var(--gt-ink);\n}\n\n@media (min-width: 768px) {\n  .gt-showcase-grid {\n    grid-template-columns: repeat(12, minmax(0, 1fr));\n    grid-template-rows: auto 1fr;\n    gap: 16px 24px;\n  }\n  .gt-showcase-head {\n    grid-column: span 6;\n  }\n  .gt-showcase-art {\n    grid-column: span 6;\n    grid-row: span 2;\n  }\n  .gt-showcase-stats {\n    grid-column: span 6;\n    align-self: start;\n  }\n  .gt-showcase-wpn-head {\n    grid-column: span 7;\n  }\n  .gt-showcase-wpn-art {\n    grid-column: span 5;\n    grid-row: span 2;\n  }\n  .gt-showcase-wpn-body {\n    grid-column: span 7;\n  }\n}\n\n.gt-stats-card {\n  padding: 14px 16px;\n}\n\n.gt-stats-card h3 {\n  margin: 0 0 8px;\n  padding-bottom: 8px;\n  font-size: 12px;\n  font-weight: 700;\n  color: var(--gt-muted);\n  border-bottom: 1px solid var(--gt-border-soft);\n}\n\n.gt-stats-dl {\n  margin: 0;\n}\n\n.gt-stats-dl-row {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 8px 0;\n  font-size: 13px;\n  border-bottom: 1px solid var(--gt-border-soft);\n}\n\n.gt-stats-dl-row:first-child {\n  padding-top: 4px;\n}\n\n.gt-stats-dl-row:last-child {\n  padding-bottom: 2px;\n  border-bottom: 0;\n}\n\n.gt-stats-dl-row dt {\n  color: var(--gt-muted);\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.gt-stats-dl-row dd {\n  margin: 0;\n  font-family: var(--gt-font-display);\n  font-weight: 700;\n  font-variant-numeric: tabular-nums;\n  color: var(--gt-ink);\n  flex-shrink: 0;\n}\n\n/* Grafico radar stats */\n.gt-radar-card {\n  padding: 16px;\n}\n\n@media (min-width: 640px) {\n  .gt-radar-card {\n    padding: 20px;\n  }\n}\n\n.gt-radar-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  padding-bottom: 12px;\n  margin-bottom: 14px;\n  border-bottom: 1px solid var(--gt-border-soft);\n}\n\n.gt-radar-head h3 {\n  margin: 0;\n  font-size: 15px;\n  font-weight: 700;\n}\n\n.gt-radar-head p {\n  margin: 2px 0 0;\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n  color: var(--gt-muted);\n}\n\n.gt-radar-layout {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  gap: 20px;\n  align-items: center;\n}\n\n@media (min-width: 960px) {\n  .gt-radar-layout {\n    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);\n  }\n}\n\n.gt-radar-svg-wrap {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n}\n\n.gt-radar-svg {\n  display: block;\n  width: 100%;\n  max-width: 390px;\n  height: auto;\n  user-select: none;\n}\n\n.gt-radar-node {\n  cursor: pointer;\n}\n\n.gt-radar-legend {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: center;\n  gap: 6px 16px;\n  margin-top: 6px;\n  font-size: 11px;\n  color: var(--gt-muted);\n}\n\n.gt-radar-legend span {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n}\n\n.gt-leg-sq {\n  width: 10px;\n  height: 10px;\n  border-radius: 2px;\n  border: 1px solid var(--gt-border);\n  background: var(--gt-c1);\n}\n\n.gt-leg-dash {\n  width: 14px;\n  height: 0;\n  border-top: 2px dashed var(--gt-border);\n}\n\n.gt-leg-dot {\n  width: 10px;\n  height: 10px;\n  border-radius: 999px;\n  border: 1px solid var(--gt-border);\n  background: var(--gt-c2);\n}\n\n.gt-radar-list {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n}\n\n.gt-radar-active-box {\n  margin-bottom: 6px;\n  padding: 8px 12px;\n  border-radius: 6px;\n  border: 1.5px solid var(--gt-border);\n  background: var(--gt-c1-soft);\n  font-size: 12px;\n}\n\n.gt-radar-row {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  width: 100%;\n  padding: 8px;\n  border: 0;\n  border-bottom: 1px solid var(--gt-border-soft);\n  border-radius: 5px;\n  background: transparent;\n  color: var(--gt-ink);\n  text-align: left;\n  cursor: pointer;\n  transition: background-color 120ms ease;\n}\n\n.gt-radar-row:last-child {\n  border-bottom: 0;\n}\n\n.gt-radar-row:hover,\n.gt-radar-row.is-active {\n  background: var(--gt-well);\n}\n\n.gt-radar-row-top {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 10px;\n  font-size: 12px;\n}\n\n.gt-radar-row-top strong {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.gt-radar-row-vals {\n  flex-shrink: 0;\n  font-family: var(--gt-font-body);\n  font-weight: 400;\n  font-variant-numeric: tabular-nums;\n  color: var(--gt-muted);\n}\n\n.gt-radar-row-vals em {\n  font-style: normal;\n  color: var(--gt-ink);\n}\n\n.gt-radar-row-bot {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n}\n\n.gt-radar-row-bot .gt-bar-thin {\n  flex: 1;\n}\n\n.gt-radar-row-diff {\n  flex-shrink: 0;\n  font-family: var(--gt-font-body);\n  font-size: 11px;\n  font-weight: 400;\n  font-variant-numeric: tabular-nums;\n  color: var(--gt-muted);\n}\n\n.gt-radar-row-diff.is-done {\n  font-weight: 700;\n  color: var(--gt-ink);\n}\n\n.gt-radar-empty {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 10px;\n  padding: 22px 16px;\n  text-align: center;\n}\n\n.gt-radar-empty h3 {\n  margin: 0;\n  font-size: 14px;\n}\n\n.gt-radar-empty p {\n  margin: 0;\n  max-width: 420px;\n  font-size: 12px;\n  color: var(--gt-muted);\n}\n\n/* Lista proprietari arma */\n.gt-owner-btn {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  width: 100%;\n  padding: 10px;\n  text-align: left;\n  color: var(--gt-ink);\n  cursor: pointer;\n  transition: transform 150ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 150ms cubic-bezier(0.16, 1, 0.3, 1), background-color 150ms ease;\n}\n\n.gt-owner-btn:hover {\n  transform: translate(-1px, -1px);\n  box-shadow: 3px 3px 0 var(--gt-border);\n  background: #ffffff;\n}\n\n.gt-owner-main {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n  min-width: 0;\n}\n\n.gt-owner-main strong {\n  display: block;\n  font-size: 14px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.gt-owner-main small {\n  display: block;\n  font-family: var(--gt-font-body);\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n  color: var(--gt-muted);\n}\n\n.gt-owners-assign {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  gap: 8px;\n}\n\n@media (min-width: 600px) {\n  .gt-owners-assign {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n}\n\n.gt-assign-row {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  min-height: 52px;\n  padding: 8px;\n  cursor: pointer;\n  transition: background-color 140ms ease;\n}\n\n.gt-assign-row.is-ok {\n  background: var(--gt-c2-soft);\n}\n\n/* Dettaglio modifica personaggio */\n.gt-detail-cols {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  gap: 24px;\n  align-items: start;\n}\n\n@media (min-width: 960px) {\n  .gt-detail-cols {\n    grid-template-columns: minmax(260px, 340px) minmax(0, 1fr);\n  }\n  .gt-sticky-col {\n    position: sticky;\n    top: 20px;\n  }\n  .gt-frame-full {\n    min-height: 340px;\n  }\n}\n\n.gt-detail-cols-wpn {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  gap: 24px;\n  align-items: start;\n}\n\n@media (min-width: 768px) {\n  .gt-detail-cols-wpn {\n    grid-template-columns: minmax(220px, 280px) minmax(0, 1fr);\n  }\n}\n\n.gt-col-stack {\n  display: flex;\n  flex-direction: column;\n  gap: 22px;\n  min-width: 0;\n}\n\n.gt-section {\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  padding-top: 20px;\n  border-top: 2px solid var(--gt-border-soft);\n}\n\n.gt-section-first {\n  padding-top: 0;\n  border-top: 0;\n}\n\n.gt-section-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.gt-section-head h3 {\n  margin: 0;\n  font-size: 15px;\n  font-weight: 700;\n}\n\n.gt-field {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  font-size: 12px;\n  font-weight: 700;\n  color: var(--gt-ink);\n  min-width: 0;\n}\n\n.gt-field-err {\n  font-family: var(--gt-font-body);\n  font-size: 12px;\n  font-weight: 400;\n  color: var(--gt-danger);\n}\n\n/* Righe livello & talenti */\n.gt-level-row {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding-bottom: 14px;\n  border-bottom: 1px solid var(--gt-border-soft);\n}\n\n.gt-level-row:last-child {\n  padding-bottom: 0;\n  border-bottom: 0;\n}\n\n.gt-level-top {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.gt-level-label {\n  font-family: var(--gt-font-display);\n  font-size: 13px;\n  font-weight: 700;\n}\n\n.gt-level-pair {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n}\n\n.gt-level-pair label {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  font-size: 12px;\n  color: var(--gt-muted);\n}\n\n.gt-level-pair .gt-input {\n  width: 70px;\n  text-align: center;\n}\n\n/* Barre a strisce */\n.gt-bar {\n  --pct: 0%;\n  position: relative;\n  padding-top: 34px;\n}\n\n.gt-bar-thin {\n  --pct: 0%;\n  position: relative;\n  height: 6px;\n  width: 100%;\n  border-radius: 3px;\n  border: 1px solid var(--gt-border);\n  background: var(--gt-well);\n  overflow: hidden;\n}\n\n.gt-bar-pin {\n  position: absolute;\n  top: 0;\n  left: clamp(20px, var(--pct), calc(100% - 20px));\n  transform: translateX(-50%);\n  min-width: 38px;\n  height: 24px;\n  padding: 0 6px;\n  border-radius: 6px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  font-family: var(--gt-font-display);\n  font-weight: 700;\n  font-size: 11px;\n  font-variant-numeric: tabular-nums;\n  background: var(--gt-c1);\n  color: var(--gt-c1-ink);\n  border: 2px solid var(--gt-border);\n  box-shadow: 1px 1px 0 var(--gt-border);\n  transition: left 200ms cubic-bezier(0.16, 1, 0.3, 1);\n  pointer-events: none;\n}\n\n.gt-bar-pin::after {\n  content: \"\";\n  position: absolute;\n  top: 100%;\n  left: 50%;\n  transform: translateX(-50%);\n  border-left: 5px solid transparent;\n  border-right: 5px solid transparent;\n  border-top: 6px solid var(--gt-border);\n}\n\n.gt-bar-pin[data-done=\"true\"] {\n  background: var(--gt-c2);\n  color: var(--gt-c2-ink);\n}\n\n.gt-bar-track {\n  position: relative;\n  height: 14px;\n  border-radius: 6px;\n  border: 2px solid var(--gt-border);\n  background: var(--gt-well);\n  overflow: hidden;\n  box-shadow: inset 0 1px 2px rgba(42, 33, 71, 0.14);\n}\n\n.gt-bar-fill {\n  position: absolute;\n  inset: 0;\n  background-image:\n    repeating-linear-gradient(\n      115deg,\n      rgba(255, 255, 255, 0.36) 0 7px,\n      transparent 7px 14px\n    ),\n    linear-gradient(90deg, var(--gt-c2) 0%, var(--gt-c1) 100%);\n  clip-path: inset(0 calc(100% - var(--pct)) 0 0);\n  transition: clip-path 200ms cubic-bezier(0.16, 1, 0.3, 1);\n}\n\n.gt-bar-fill[data-done=\"true\"] {\n  background-image:\n    repeating-linear-gradient(\n      115deg,\n      rgba(255, 255, 255, 0.38) 0 7px,\n      transparent 7px 14px\n    ),\n    linear-gradient(90deg, var(--gt-c2) 0%, var(--gt-c2) 100%);\n}\n\n.gt-bar-text {\n  display: block;\n  margin-top: 5px;\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n  color: var(--gt-muted);\n}\n\n.gt-bar-text[data-done=\"true\"] {\n  font-weight: 700;\n  color: var(--gt-ink);\n}\n\n/* Selettore immagine */\n.gt-picker {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.gt-picker-controls {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n\n.gt-picker-controls .gt-input {\n  flex: 1 1 120px;\n}\n\n.gt-picker-btns {\n  display: flex;\n  gap: 6px;\n}\n\n.gt-picker-compact .gt-picker-controls {\n  flex-direction: column;\n}\n\n.gt-picker-compact .gt-picker-btns .gt-btn:first-child {\n  flex: 1;\n}\n\n/* Griglia stats edit (attuale + obiettivo) */\n.gt-stats-edit-grid {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  gap: 10px;\n}\n\n@media (min-width: 600px) {\n  .gt-stats-edit-grid {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n}\n\n.gt-stat-box {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 10px;\n  transition: background-color 140ms ease;\n}\n\n.gt-stat-box.is-done {\n  background: var(--gt-c2-soft);\n}\n\n.gt-stat-box-head {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.gt-stat-box-head strong {\n  font-family: var(--gt-font-display);\n  font-size: 12px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.gt-stat-box-head span {\n  flex-shrink: 0;\n  font-size: 11px;\n  font-variant-numeric: tabular-nums;\n  color: var(--gt-muted);\n}\n\n.gt-stat-box.is-done .gt-stat-box-head span {\n  font-weight: 700;\n  color: var(--gt-ink);\n}\n\n.gt-sub-field {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  font-family: var(--gt-font-body) !important;\n  font-size: 11px;\n  font-weight: 400 !important;\n  color: var(--gt-muted);\n}\n\n/* Arma */\n.gt-weapon-search {\n  position: relative;\n}\n\n.gt-weapon-search .gt-input {\n  padding-left: 32px;\n}\n\n.gt-dropdown {\n  position: absolute;\n  left: 0;\n  right: 0;\n  top: calc(100% + 6px);\n  z-index: 30;\n  max-height: 240px;\n  overflow-y: auto;\n  padding: 6px;\n  background: var(--gt-surface);\n  border: 2px solid var(--gt-border);\n  border-radius: 8px;\n  box-shadow: 3px 3px 0 var(--gt-border);\n}\n\n.gt-drop-item {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  width: 100%;\n  min-height: 42px;\n  padding: 6px 10px;\n  border: 0;\n  border-radius: 5px;\n  background: transparent;\n  color: var(--gt-ink);\n  text-align: left;\n  cursor: pointer;\n}\n\n.gt-drop-item:hover {\n  background: var(--gt-well);\n}\n\n.gt-drop-item.is-active {\n  background: var(--gt-c1-soft);\n}\n\n.gt-drop-item.is-create {\n  margin-top: 4px;\n  background: var(--gt-c2-soft);\n  font-weight: 700;\n  font-size: 12px;\n}\n\n.gt-drop-item.is-create:hover {\n  background: var(--gt-c2-mid);\n}\n\n.gt-drop-main {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  min-width: 0;\n}\n\n.gt-drop-text {\n  min-width: 0;\n}\n\n.gt-drop-text strong {\n  display: block;\n  font-size: 12px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.gt-drop-text small {\n  display: block;\n  font-family: var(--gt-font-body);\n  font-size: 11px;\n  color: var(--gt-muted);\n  font-variant-numeric: tabular-nums;\n}\n\n.gt-weapon-card {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  gap: 14px;\n  padding: 14px;\n}\n\n@media (min-width: 580px) {\n  .gt-weapon-card {\n    grid-template-columns: 165px minmax(0, 1fr);\n  }\n}\n\n.gt-weapon-body {\n  display: flex;\n  flex-direction: column;\n  justify-content: space-between;\n  gap: 12px;\n  min-width: 0;\n}\n\n.gt-two-col {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 10px;\n}\n\n.gt-weapon-foot {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n/* Artefatti */\n.gt-arts-grid {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  gap: 12px;\n}\n\n@media (min-width: 680px) {\n  .gt-arts-grid {\n    grid-template-columns: repeat(3, minmax(0, 1fr));\n  }\n}\n\n.gt-art-card {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  padding: 12px;\n  transition: background-color 140ms ease;\n}\n\n.gt-art-card.is-ok {\n  background: var(--gt-c2-soft);\n}\n\n.gt-art-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding-bottom: 8px;\n  border-bottom: 1px solid var(--gt-border-soft);\n}\n\n.gt-art-head h4 {\n  margin: 0;\n  font-size: 13px;\n  font-weight: 700;\n}\n\n.gt-check-label {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  min-height: 32px;\n  font-size: 12px;\n  font-weight: 700;\n  cursor: pointer;\n}\n\n/* Modali */\n.gt-modal {\n  position: fixed;\n  inset: 0;\n  z-index: 9990;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 12px;\n  background: rgba(25, 15, 50, 0.65);\n}\n\n@media (min-width: 640px) {\n  .gt-modal {\n    padding: 16px;\n  }\n}\n\n.gt-modal-box {\n  width: 100%;\n  max-width: 600px;\n  max-height: 92dvh;\n  display: flex;\n  flex-direction: column;\n  overflow: hidden;\n  background: var(--gt-panel);\n  border: 2px solid var(--gt-border);\n  border-radius: 10px;\n  box-shadow: inset 1px 1px 0 rgba(255, 255, 255, 0.65), 4px 4px 0 var(--gt-border);\n}\n\n.gt-modal-box.gt-modal-md {\n  max-width: 520px;\n}\n\n.gt-modal-box.gt-modal-sm {\n  max-width: 430px;\n}\n\n.gt-modal-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  padding: 10px 16px;\n  background: var(--gt-border);\n  color: #ffffff;\n}\n\n.gt-modal-head h3 {\n  margin: 0;\n  font-size: 14px;\n  font-weight: 700;\n}\n\n.gt-modal-close {\n  width: 32px;\n  height: 32px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  border: 1px solid rgba(255, 255, 255, 0.65);\n  border-radius: 5px;\n  background: transparent;\n  color: #ffffff;\n  font-size: 14px;\n  cursor: pointer;\n}\n\n.gt-modal-close:hover {\n  background: rgba(255, 255, 255, 0.16);\n}\n\n.gt-modal-body {\n  padding: 16px;\n  overflow-y: auto;\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n}\n\n@media (min-width: 640px) {\n  .gt-modal-body {\n    padding: 18px;\n  }\n}\n\n.gt-modal-foot {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: flex-end;\n  gap: 8px;\n  padding: 12px 16px;\n  background: var(--gt-well);\n  border-top: 2px solid var(--gt-border);\n}\n\n.gt-collapse-btn {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  width: 100%;\n  min-height: 38px;\n  padding: 8px 0 0;\n  border: 0;\n  border-top: 2px solid var(--gt-border-soft);\n  background: transparent;\n  font-size: 12px;\n  font-weight: 700;\n  color: var(--gt-ink);\n  text-align: left;\n  cursor: pointer;\n}\n\n.gt-talents-mini {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));\n  gap: 10px;\n}\n\n.gt-mini-pair {\n  display: flex;\n  align-items: center;\n  gap: 5px;\n}\n\n.gt-mini-pair .gt-input {\n  text-align: center;\n}\n\n/* Toast */\n.gt-toast {\n  position: fixed;\n  right: 16px;\n  bottom: 16px;\n  left: 16px;\n  max-width: 420px;\n  margin: 0 auto;\n  z-index: 9995;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  padding: 10px 14px;\n  background: var(--gt-panel);\n  border: 2px solid var(--gt-border);\n  border-radius: 8px;\n  box-shadow: 3px 3px 0 var(--gt-border);\n  font-size: 13px;\n}\n\n@media (min-width: 600px) {\n  .gt-toast {\n    left: auto;\n    right: 24px;\n    bottom: 24px;\n    margin: 0;\n  }\n}\n\n.gt-toast-badge {\n  width: 24px;\n  height: 24px;\n  border-radius: 5px;\n  border: 2px solid var(--gt-border);\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  font-family: var(--gt-font-display);\n  font-weight: 700;\n  font-size: 12px;\n  flex-shrink: 0;\n  background: var(--gt-c1);\n  color: var(--gt-c1-ink);\n}\n\n.gt-toast[data-tone=\"success\"] .gt-toast-badge {\n  background: var(--gt-c2);\n  color: var(--gt-c2-ink);\n}\n\n.gt-toast[data-tone=\"error\"] .gt-toast-badge {\n  background: var(--gt-danger);\n  color: #ffffff;\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .gt-root *,\n  .gt-modal *,\n  .gt-toast * {\n    transition-duration: 0.01ms !important;\n  }\n}\n";

  const STATS = [
    { key: "hp", label: "pv", radar: "pv", short: "pv", unit: "", placeholder: "es. 38500" },
    { key: "atk", label: "atk", radar: "atk", short: "atk", unit: "", placeholder: "es. 1920" },
    { key: "def", label: "def", radar: "def", short: "def", unit: "", placeholder: "es. 780" },
    { key: "em", label: "maestria elementale", radar: "maestria", short: "me", unit: "", placeholder: "es. 120" },
    { key: "cr", label: "tasso crit", radar: "tasso crit", short: "tc %", unit: "%", placeholder: "es. 72.5" },
    { key: "cd", label: "danno crit", radar: "danno crit", short: "dc %", unit: "%", placeholder: "es. 185.0" },
    { key: "er", label: "ricarica energia", radar: "ricarica", short: "re %", unit: "%", placeholder: "es. 145.0" },
    { key: "dmg", label: "bonus elementale", radar: "bonus elem.", short: "be %", unit: "%", placeholder: "es. 46.6" },
  ];

  // ordine orario come su akasha
  const RADAR_ORDER = ["hp", "atk", "def", "em", "er", "cr", "cd", "dmg"].map((k) =>
    STATS.find((s) => s.key === k)
  );

  const TALENTS = [
    { key: "na", targetKey: "naT", label: "attacco normale (na)", short: "na", max: 15 },
    { key: "sk", targetKey: "skT", label: "skill", short: "sk", max: 15 },
    { key: "bu", targetKey: "buT", label: "burst", short: "bu", max: 15 },
  ];

  const SLOTS = [
    { key: "sands", label: "clessidra", okLabel: "ottenuta", placeholder: "es. atk %, pv %, re %, me" },
    { key: "goblet", label: "calice", okLabel: "ottenuto", placeholder: "es. bonus elementale %, atk %" },
    { key: "circlet", label: "corona", okLabel: "ottenuta", placeholder: "es. tasso crit %, danno crit %" },
  ];

  const SEARCH_SVG =
    '<svg class="gt-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';

  const GEAR_SVG =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';

  const SWORD_SVG = (size) =>
    '<span class="gt-wpn-glyph" aria-hidden="true"><svg width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="14.5 17.5 3 6 3 3 6 3 17.5 14.5"/><line x1="13" y1="19" x2="19" y2="13"/><line x1="16" y1="16" x2="20" y2="20"/><line x1="19" y1="21" x2="21" y2="19"/></svg></span>';

  const STAR_EMPTY_SVG =
    '<svg width="64" height="64" viewBox="0 0 72 72" fill="none" aria-hidden="true"><rect x="6" y="6" width="60" height="60" rx="10" fill="var(--gt-surface)" stroke="var(--gt-border)" stroke-width="2.5"/><path d="M36 14L42.2 29.8L58 36L42.2 42.2L36 58L29.8 42.2L14 36L29.8 29.8L36 14Z" fill="var(--gt-c1)" stroke="var(--gt-border)" stroke-width="2.2"/><circle cx="36" cy="36" r="5.5" fill="var(--gt-c2)" stroke="var(--gt-border)" stroke-width="2"/></svg>';

  const portraitSvg = (name, size = 32) => {
    const ch = (String(name || "?").trim().slice(0, 1) || "?").toLowerCase();
    return (
      '<svg width="' + size + '" height="' + size + '" viewBox="0 0 44 44" fill="none" aria-hidden="true">' +
      '<path d="M22 3L27.2 16.8L41 22L27.2 27.2L22 41L16.8 27.2L3 22L16.8 16.8L22 3Z" fill="var(--gt-surface)" stroke="var(--gt-border)" stroke-width="2"/>' +
      '<text x="22" y="26" text-anchor="middle" fill="var(--gt-ink)" font-size="13" font-weight="700" font-family="Space Mono, monospace">' + esc(ch) + "</text></svg>"
    );
  };

  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";");

  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const isSafeUrl = (value) => {
    const t = String(value || "").trim();
    if (!t) return true;
    if (t.startsWith("data:image/")) return true;
    if ((t.startsWith("/") && !t.startsWith("//")) || t.startsWith("./") || t.startsWith("../")) {
      return true;
    }
    try {
      const u = new URL(t);
      return u.protocol === "https:" || u.protocol === "http:";
    } catch {
      return false;
    }
  };

  const cleanImg = (v) => {
    if (typeof v !== "string") return "";
    const t = v.trim();
    return isSafeUrl(t) ? t : "";
  };

  const toNumOrStr = (v, fallback) => {
    if (typeof v === "number" && Number.isFinite(v)) return v;
    if (typeof v === "string") {
      const t = v.trim();
      if (t === "") return "";
      const n = Number(t.replace(",", "."));
      return Number.isFinite(n) ? n : fallback;
    }
    return fallback;
  };

  const numeric = (v) => {
    if (typeof v === "number") return Number.isFinite(v) ? Math.max(0, v) : 0;
    if (typeof v === "string" && v.trim() !== "") {
      const n = Number(v.trim().replace(",", "."));
      return Number.isFinite(n) ? Math.max(0, n) : 0;
    }
    return 0;
  };

  const hasValue = (v) => {
    if (typeof v === "number") return Number.isFinite(v);
    if (typeof v === "string") return v.trim() !== "" && Number.isFinite(Number(v.trim().replace(",", ".")));
    return false;
  };

  const formatNum = (n) => {
    const r = Math.round(n * 100) / 100;
    if (Number.isInteger(r)) return String(r);
    return String(r).replace(/\.0+$/, "").replace(/(\.\d*[1-9])0+$/, "$1");
  };

  const formatStat = (v, unit) => (hasValue(v) ? formatNum(numeric(v)) + unit : "—");

  const newChar = (name) => ({
    id: uid(),
    name: String(name || "").trim(),
    img: "",
    lv: 1,
    lvT: 90,
    na: 1,
    naT: 10,
    sk: 1,
    skT: 10,
    bu: 1,
    buT: 10,
    stats: {},
    statsT: {},
    weapon: "",
    arts: {
      sands: { img: "", main: "", notes: "", ok: false },
      goblet: { img: "", main: "", notes: "", ok: false },
      circlet: { img: "", main: "", notes: "", ok: false },
    },
  });

  const newWeapon = (name) => ({
    id: uid(),
    name: String(name || "").trim(),
    img: "",
    lv: 1,
    lvT: 90,
  });

  const normalizeStats = (raw) => {
    const out = {};
    if (!raw || typeof raw !== "object") return out;
    for (const s of STATS) {
      const val = raw[s.key];
      if (typeof val === "number" && Number.isFinite(val)) out[s.key] = val;
      else if (typeof val === "string" && val.trim() !== "") out[s.key] = val.trim();
    }
    return out;
  };

  const normalizeDb = (raw) => {
    if (!raw || typeof raw !== "object" || !Array.isArray(raw.chars) || !Array.isArray(raw.weapons)) {
      return null;
    }
    const weapons = [];
    for (const w of raw.weapons) {
      if (!w || typeof w !== "object") continue;
      const name = typeof w.name === "string" ? w.name.trim() : "";
      if (!name) continue;
      weapons.push({
        id: typeof w.id === "string" && w.id.trim() ? w.id : uid(),
        name,
        img: cleanImg(w.img),
        lv: toNumOrStr(w.lv, 1),
        lvT: toNumOrStr(w.lvT, 90),
      });
    }
    const weaponIds = new Set(weapons.map((w) => w.id));
    const chars = [];
    for (const c of raw.chars) {
      if (!c || typeof c !== "object") continue;
      const name = typeof c.name === "string" ? c.name.trim() : "";
      if (!name) continue;
      const arts = {};
      const ra = c.arts && typeof c.arts === "object" ? c.arts : {};
      for (const sl of SLOTS) {
        const item = ra[sl.key] && typeof ra[sl.key] === "object" ? ra[sl.key] : {};
        arts[sl.key] = {
          img: cleanImg(item.img),
          main: typeof item.main === "string" ? item.main : "",
          notes: typeof item.notes === "string" ? item.notes : "",
          ok: Boolean(item.ok),
        };
      }
      const wid = typeof c.weapon === "string" && weaponIds.has(c.weapon) ? c.weapon : "";
      chars.push({
        id: typeof c.id === "string" && c.id.trim() ? c.id : uid(),
        name,
        img: cleanImg(c.img),
        lv: toNumOrStr(c.lv, 1),
        lvT: toNumOrStr(c.lvT, 90),
        na: toNumOrStr(c.na, 1),
        naT: toNumOrStr(c.naT, 10),
        sk: toNumOrStr(c.sk, 1),
        skT: toNumOrStr(c.skT, 10),
        bu: toNumOrStr(c.bu, 1),
        buT: toNumOrStr(c.buT, 10),
        stats: normalizeStats(c.stats),
        statsT: normalizeStats(c.statsT),
        weapon: wid,
        arts,
      });
    }
    return { chars, weapons };
  };

  const loadDb = () => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { chars: [], weapons: [] };
      return normalizeDb(JSON.parse(raw)) || { chars: [], weapons: [] };
    } catch {
      return { chars: [], weapons: [] };
    }
  };

  let db = loadDb();
  const state = {
    subView: "characters", // "characters" | "weapons"
    openCharId: null,
    openWeaponId: null,
    editing: false,
    search: "",
    filter: "all",
    weaponQuery: "",
    radarAll: false,
    radarActive: null,
  };

  const saveDb = (next) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      db = next;
      return true;
    } catch {
      toast("spazio locale pieno (╥﹏╥) usa immagini più leggere o un url esterno.", "error");
      return false;
    }
  };

  const cloneDb = () => JSON.parse(JSON.stringify(db));
  const getChar = (id = state.openCharId) => db.chars.find((c) => c.id === id) || null;
  const getWeapon = (id = state.openWeaponId) => db.weapons.find((w) => w.id === id) || null;
  const getWeaponOwnerObjs = (wid) => db.chars.filter((c) => c.weapon === wid);
  const getWeaponOwners = (wid) => getWeaponOwnerObjs(wid).map((c) => c.name || "senza nome");

  const progress = (cur, tgt) => {
    const a = numeric(cur);
    const b = numeric(tgt);
    if (b <= 0) return { a, b: 0, pct: 0, left: 0, done: false };
    const pct = Math.min(100, Math.round((a / b) * 100));
    const left = Math.max(0, Math.round((b - a) * 100) / 100);
    return { a, b, pct, left, done: a >= b };
  };

  const overallProgress = (c) => {
    const w = c.weapon ? getWeapon(c.weapon) : null;
    const parts = [
      progress(c.lv, c.lvT).pct,
      progress(c.na, c.naT).pct,
      progress(c.sk, c.skT).pct,
      progress(c.bu, c.buT).pct,
    ];
    if (w) parts.push(progress(w.lv, w.lvT).pct);
    const okArts = SLOTS.filter((s) => c.arts[s.key] && c.arts[s.key].ok).length;
    parts.push(Math.round((okArts / SLOTS.length) * 100));
    const targeted = STATS.filter((s) => numeric(c.statsT && c.statsT[s.key]) > 0);
    if (targeted.length) {
      const avg = Math.round(
        targeted.reduce((acc, s) => acc + progress(c.stats[s.key], c.statsT[s.key]).pct, 0) /
          targeted.length
      );
      parts.push(avg);
    }
    const pct = Math.round(parts.reduce((acc, v) => acc + v, 0) / parts.length);
    return { pct, done: pct >= 100, okArts, hasWeapon: Boolean(w), statTargets: targeted.length };
  };

  const leftText = (p) => {
    if (p.b <= 0) return "imposta un obiettivo";
    if (p.left <= 0) return formatNum(p.a) + " / " + formatNum(p.b) + " · completato ✧";
    if (p.left === 1) return formatNum(p.a) + " / " + formatNum(p.b) + " · manca 1 livello";
    return formatNum(p.a) + " / " + formatNum(p.b) + " · mancano " + formatNum(p.left) + " livelli";
  };

  const parseHex = (color) => {
    const m = String(color || "").trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (m) {
      let h = m[1];
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      const n = parseInt(h, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    const rgb = String(color || "").match(/rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
    if (rgb) return [+rgb[1], +rgb[2], +rgb[3]];
    return null;
  };

  const readableInk = (rgb) => {
    const lum = ([r, g, b]) => {
      const f = (c) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    const bg = lum(rgb);
    const ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    return ratio(bg, lum([31, 24, 54])) >= ratio(bg, lum([255, 255, 255])) ? "#1f1836" : "#ffffff";
  };

  const rgba = (rgb, a) => "rgba(" + rgb[0] + "," + rgb[1] + "," + rgb[2] + "," + a + ")";

  const syncTheme = (rootEl) => {
    if (!rootEl) return;
    const cs = getComputedStyle(document.documentElement);
    const c1 = cs.getPropertyValue("--pink").trim() || cs.getPropertyValue("--site-c1").trim() || "#a98bec";
    const c2 = cs.getPropertyValue("--green").trim() || cs.getPropertyValue("--site-c2").trim() || "#22b3a0";
    const rgb1 = parseHex(c1) || [169, 139, 236];
    const rgb2 = parseHex(c2) || [34, 179, 160];
    const targets = [rootEl, document.getElementById("gtModalHost"), document.getElementById("gtToast")];
    for (const el of targets) {
      if (!el) continue;
      el.style.setProperty("--gt-c1", c1);
      el.style.setProperty("--gt-c2", c2);
      el.style.setProperty("--gt-c1-ink", readableInk(rgb1));
      el.style.setProperty("--gt-c2-ink", readableInk(rgb2));
      el.style.setProperty("--gt-c1-soft", rgba(rgb1, 0.16));
      el.style.setProperty("--gt-c2-soft", rgba(rgb2, 0.15));
      el.style.setProperty("--gt-c1-mid", rgba(rgb1, 0.34));
      el.style.setProperty("--gt-c2-mid", rgba(rgb2, 0.3));
      el.style.setProperty("--gt-frame", rgba(rgb1, 0.2));
    }
  };

  const shrinkFile = async (file, maxDim) => {
    if (!file || !file.type.startsWith("image/")) throw new Error("scegli un file immagine valido (・_・;)");
    let w = 0, h = 0, src = null, close = null;
    if (typeof createImageBitmap === "function") {
      const bmp = await createImageBitmap(file);
      w = bmp.width; h = bmp.height; src = bmp; close = () => bmp.close();
    } else {
      const url = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result || ""));
        r.onerror = () => rej(new Error("non riesco a leggere il file (╥﹏╥)"));
        r.readAsDataURL(file);
      });
      const img = await new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = () => rej(new Error("formato immagine non supportato (；ω；)"));
        i.src = url;
      });
      w = img.naturalWidth; h = img.naturalHeight; src = img;
    }
    try {
      const scale = Math.min(1, maxDim / Math.max(w, h, 1));
      const cv = document.createElement("canvas");
      cv.width = Math.max(1, Math.round(w * scale));
      cv.height = Math.max(1, Math.round(h * scale));
      cv.getContext("2d").drawImage(src, 0, 0, cv.width, cv.height);
      const webp = cv.toDataURL("image/webp", 0.84);
      return webp.startsWith("data:image/webp") ? webp : cv.toDataURL("image/png");
    } finally {
      if (close) close();
    }
  };

  // ---------- Toast ----------
  let toastTimer = null;
  const toast = (text, tone = "info") => {
    let el = document.getElementById("gtToast");
    if (!el) {
      el = document.createElement("div");
      el.id = "gtToast";
      el.className = "gt-toast";
      el.setAttribute("role", "status");
      el.setAttribute("aria-live", "polite");
      document.body.appendChild(el);
    }
    el.dataset.tone = tone;
    const sym = tone === "success" ? "✓" : tone === "error" ? "!" : "i";
    el.innerHTML =
      '<div style="display:flex;align-items:center;gap:10px;min-width:0"><span class="gt-toast-badge">' +
      sym +
      '</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' +
      esc(text) +
      '</span></div><button type="button" class="gt-btn gt-btn-sm" data-dismiss-toast aria-label="chiudi avviso">✕</button>';
    el.querySelector("[data-dismiss-toast]").onclick = () => el.classList.add("gt-hidden");
    el.classList.remove("gt-hidden");
    syncTheme(document.getElementById("gtRoot"));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add("gt-hidden"), 3600);
  };

  // ---------- Modali ----------
  const modalHost = () => {
    let host = document.getElementById("gtModalHost");
    if (!host) {
      host = document.createElement("div");
      host.id = "gtModalHost";
      document.body.appendChild(host);
    }
    return host;
  };

  const closeModal = () => {
    modalHost().innerHTML = "";
  };

  const openConfirm = ({ title, message, confirmLabel = "conferma", danger = false, onConfirm }) => {
    const host = modalHost();
    host.innerHTML =
      '<div class="gt-modal" role="dialog" aria-modal="true" aria-labelledby="gtConfirmTitle">' +
      '<div class="gt-modal-box gt-modal-sm">' +
      '<div class="gt-modal-head"><h3 id="gtConfirmTitle">' + esc(title) + "</h3>" +
      '<button type="button" class="gt-modal-close" data-mc aria-label="chiudi">✕</button></div>' +
      '<div class="gt-modal-body"><p style="margin:0;font-size:14px">' + esc(message) + "</p></div>" +
      '<div class="gt-modal-foot">' +
      '<button type="button" class="gt-btn gt-btn-sm" data-mc>annulla</button>' +
      '<button type="button" class="gt-btn gt-btn-sm ' + (danger ? "gt-btn-danger" : "gt-btn-primary") + '" data-mok>' +
      esc(confirmLabel) + "</button></div></div></div>";
    syncTheme(document.getElementById("gtRoot"));
    const backdrop = host.firstElementChild;
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(); });
    host.querySelectorAll("[data-mc]").forEach((b) => (b.onclick = closeModal));
    host.querySelector("[data-mok]").onclick = () => { closeModal(); onConfirm(); };
  };

  const openAddCharModal = () => {
    const host = modalHost();
    const draft = newChar("");
    let newWeaponName = "";
    let showAdv = false;

    const draw = () => {
      host.innerHTML =
        '<div class="gt-modal" role="dialog" aria-modal="true" aria-labelledby="gtAddTitle">' +
        '<div class="gt-modal-box">' +
        '<div class="gt-modal-head"><h3 id="gtAddTitle">nuovo personaggio (◕‿◕)</h3>' +
        '<button type="button" class="gt-modal-close" data-mc aria-label="chiudi">✕</button></div>' +
        '<form id="gtAddForm" style="display:flex;flex-direction:column;min-height:0;flex:1">' +
        '<div class="gt-modal-body">' +
        '<div class="gt-weapon-card" style="padding:0;border:0;box-shadow:none;background:transparent">' +
        '<div><span class="gt-field" style="margin-bottom:6px">immagine intera</span>' +
        pickerHtml({ key: "modal.img", value: draft.img, alt: "anteprima", variant: "weapon", compact: true, placeholder: "opzionale", maxDim: 1000 }) +
        "</div>" +
        '<div style="display:flex;flex-direction:column;gap:12px">' +
        '<label class="gt-field">nome personaggio *<input type="text" class="gt-input" id="gtAddName" value="' + esc(draft.name) + '" placeholder="es. furina, kazuha, yae miko..."><span class="gt-field-err gt-hidden" id="gtAddErr">scrivi il nome del personaggio (・・；)</span></label>' +
        '<div class="gt-two-col">' +
        '<label class="gt-field">livello attuale<input type="number" min="0" max="100" class="gt-input gt-input-num" data-df="lv" value="' + esc(draft.lv) + '"></label>' +
        '<label class="gt-field">livello obiettivo<input type="number" min="1" max="100" class="gt-input gt-input-num" data-df="lvT" value="' + esc(draft.lvT) + '"></label>' +
        "</div>" +
        '<div class="gt-field">arma collegata (opzionale)' +
        (db.weapons.length
          ? '<select class="gt-input gt-input-sm" id="gtAddWpnSel"><option value="">scegli un’arma esistente...</option>' +
            db.weapons.map((w) => '<option value="' + esc(w.id) + '"' + (draft.weapon === w.id ? " selected" : "") + ">" + esc(w.name) + " (lv " + esc(w.lv || 0) + "/" + esc(w.lvT || 0) + ")</option>").join("") +
            "</select>"
          : "") +
        '<input type="text" class="gt-input gt-input-sm" id="gtAddWpnNew" value="' + esc(newWeaponName) + '" placeholder="' +
        (db.weapons.length ? "oppure scrivi il nome di una nuova arma..." : "scrivi il nome di una nuova arma...") + '">' +
        "</div></div></div>" +
        '<button type="button" class="gt-collapse-btn" id="gtAddToggle" aria-expanded="' + showAdv + '"><span>talenti, stats (attuali / obiettivi) e artefatti (opzionali)</span><span>' + (showAdv ? "▲" : "▼") + "</span></button>" +
        (showAdv
          ? '<div class="gt-field" style="color:var(--gt-muted)">talenti (attuale / obiettivo)</div>' +
            '<div class="gt-talents-mini">' +
            TALENTS.map((t) =>
              '<div class="gt-field">' + t.short + '<div class="gt-mini-pair"><input type="number" min="0" max="15" class="gt-input gt-input-sm gt-input-num" data-df="' + t.key + '" value="' + esc(draft[t.key]) + '"><span>/</span><input type="number" min="1" max="15" class="gt-input gt-input-sm gt-input-num" data-df="' + t.targetKey + '" value="' + esc(draft[t.targetKey]) + '"></div></div>'
            ).join("") +
            "</div>" +
            '<div class="gt-field" style="color:var(--gt-muted)">statistiche (attuale / obiettivo)</div>' +
            '<div class="gt-stats-edit-grid">' +
            STATS.map((s) =>
              '<div class="gt-field" style="font-size:11px">' + esc(s.short) + '<div class="gt-mini-pair"><input type="number" step="any" min="0" placeholder="att." class="gt-input gt-input-sm gt-input-num" data-ds="' + s.key + '" value="' + esc(draft.stats[s.key] ?? "") + '"><span>/</span><input type="number" step="any" min="0" placeholder="ob." class="gt-input gt-input-sm gt-input-num" data-dst="' + s.key + '" value="' + esc(draft.statsT[s.key] ?? "") + '"></div></div>'
            ).join("") +
            "</div>" +
            '<div class="gt-field" style="color:var(--gt-muted)">stat principale artefatti</div>' +
            '<div class="gt-talents-mini">' +
            SLOTS.map((sl) =>
              '<label class="gt-field" style="font-size:11px">' + sl.label + '<input type="text" class="gt-input gt-input-sm" data-da="' + sl.key + '" value="' + esc(draft.arts[sl.key].main) + '" placeholder="' + esc(sl.placeholder) + '"></label>'
            ).join("") +
            "</div>"
          : "") +
        "</div>" +
        '<div class="gt-modal-foot">' +
        '<button type="button" class="gt-btn gt-btn-sm" data-mc>annulla</button>' +
        '<button type="submit" class="gt-btn gt-btn-sm gt-btn-primary">aggiungi personaggio (＾▽＾)</button>' +
        "</div></form></div></div>";

      syncTheme(document.getElementById("gtRoot"));
      bindBrokenImages(host);
      const backdrop = host.firstElementChild;
      backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(); });
      host.querySelectorAll("[data-mc]").forEach((b) => (b.onclick = closeModal));
      const nameInput = host.querySelector("#gtAddName");
      nameInput.oninput = () => {
        draft.name = nameInput.value;
        host.querySelector("#gtAddErr").classList.add("gt-hidden");
      };
      host.querySelectorAll("[data-df]").forEach((el) => { el.oninput = () => { draft[el.dataset.df] = el.value; }; });
      host.querySelectorAll("[data-ds]").forEach((el) => { el.oninput = () => { draft.stats[el.dataset.ds] = el.value; }; });
      host.querySelectorAll("[data-dst]").forEach((el) => { el.oninput = () => { draft.statsT[el.dataset.dst] = el.value; }; });
      host.querySelectorAll("[data-da]").forEach((el) => { el.oninput = () => { draft.arts[el.dataset.da].main = el.value; }; });
      const sel = host.querySelector("#gtAddWpnSel");
      const wNew = host.querySelector("#gtAddWpnNew");
      if (sel) sel.onchange = () => { draft.weapon = sel.value; if (sel.value && wNew) { wNew.value = ""; newWeaponName = ""; } };
      if (wNew) wNew.oninput = () => { newWeaponName = wNew.value; if (wNew.value.trim() && sel) { sel.value = ""; draft.weapon = ""; } };
      host.querySelector("#gtAddToggle").onclick = () => { showAdv = !showAdv; draw(); };
      bindPickerEvents(host, (_k, v) => { draft.img = v; draw(); });

      host.querySelector("#gtAddForm").onsubmit = (e) => {
        e.preventDefault();
        const urlIn = host.querySelector("[data-picker-url]");
        if (urlIn && urlIn.value.trim() && isSafeUrl(urlIn.value.trim())) draft.img = urlIn.value.trim();
        const cleaned = draft.name.trim();
        if (!cleaned) {
          host.querySelector("#gtAddErr").classList.remove("gt-hidden");
          nameInput.focus();
          return;
        }
        draft.name = cleaned;
        const next = cloneDb();
        const wn = newWeaponName.trim();
        if (wn) {
          const existing = next.weapons.find((w) => w.name.trim().toLowerCase() === wn.toLowerCase());
          if (existing) draft.weapon = existing.id;
          else {
            const cw = newWeapon(wn);
            next.weapons.push(cw);
            draft.weapon = cw.id;
          }
        }
        next.chars.push(draft);
        if (saveDb(next)) {
          closeModal();
          state.subView = "characters";
          state.openCharId = draft.id;
          state.openWeaponId = null;
          state.editing = false;
          state.radarActive = null;
          state.radarAll = false;
          render();
          toast(draft.name + " aggiunto alla galleria ヾ(＾∇＾)", "success");
        }
      };
    };
    draw();
    host.querySelector("#gtAddName")?.focus();
  };

  const openAddWeaponModal = () => {
    const host = modalHost();
    const draft = newWeapon("");
    let assignCharId = "";

    const draw = () => {
      host.innerHTML =
        '<div class="gt-modal" role="dialog" aria-modal="true" aria-labelledby="gtAddWTitle">' +
        '<div class="gt-modal-box gt-modal-md">' +
        '<div class="gt-modal-head"><h3 id="gtAddWTitle">nuova arma (◕‿◕)</h3>' +
        '<button type="button" class="gt-modal-close" data-mc aria-label="chiudi">✕</button></div>' +
        '<form id="gtAddWForm" style="display:flex;flex-direction:column;min-height:0;flex:1">' +
        '<div class="gt-modal-body">' +
        '<div class="gt-weapon-card" style="padding:0;border:0;box-shadow:none;background:transparent">' +
        '<div><span class="gt-field" style="margin-bottom:6px">immagine arma</span>' +
        pickerHtml({ key: "modal.wimg", value: draft.img, alt: "anteprima arma", kind: "weapon", variant: "weapon", compact: true, placeholder: "opzionale", maxDim: 400 }) +
        "</div>" +
        '<div style="display:flex;flex-direction:column;gap:12px">' +
        '<label class="gt-field">nome arma *<input type="text" class="gt-input" id="gtAddWName" value="' + esc(draft.name) + '" placeholder="es. kagura\'s verity..."><span class="gt-field-err gt-hidden" id="gtAddWErr">scrivi il nome dell’arma (・・；)</span></label>' +
        '<div class="gt-two-col">' +
        '<label class="gt-field">livello attuale<input type="number" min="0" max="90" class="gt-input gt-input-num" data-dwf="lv" value="' + esc(draft.lv) + '"></label>' +
        '<label class="gt-field">livello obiettivo<input type="number" min="1" max="90" class="gt-input gt-input-num" data-dwf="lvT" value="' + esc(draft.lvT) + '"></label>' +
        "</div>" +
        (db.chars.length
          ? '<label class="gt-field">assegna a personaggio (opzionale)<select class="gt-input gt-input-sm" id="gtAddWChar"><option value="">nessuno per ora...</option>' +
            db.chars.map((c) => '<option value="' + esc(c.id) + '"' + (assignCharId === c.id ? " selected" : "") + ">" + esc(c.name || "senza nome") + "</option>").join("") +
            "</select></label>"
          : "") +
        "</div></div></div>" +
        '<div class="gt-modal-foot">' +
        '<button type="button" class="gt-btn gt-btn-sm" data-mc>annulla</button>' +
        '<button type="submit" class="gt-btn gt-btn-sm gt-btn-secondary">salva arma (＾▽＾)</button>' +
        "</div></form></div></div>";

      syncTheme(document.getElementById("gtRoot"));
      bindBrokenImages(host);
      const backdrop = host.firstElementChild;
      backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(); });
      host.querySelectorAll("[data-mc]").forEach((b) => (b.onclick = closeModal));
      const nameIn = host.querySelector("#gtAddWName");
      nameIn.oninput = () => {
        draft.name = nameIn.value;
        host.querySelector("#gtAddWErr").classList.add("gt-hidden");
      };
      host.querySelectorAll("[data-dwf]").forEach((el) => { el.oninput = () => { draft[el.dataset.dwf] = el.value; }; });
      const chSel = host.querySelector("#gtAddWChar");
      if (chSel) chSel.onchange = () => { assignCharId = chSel.value; };
      bindPickerEvents(host, (_k, v) => { draft.img = v; draw(); });

      host.querySelector("#gtAddWForm").onsubmit = (e) => {
        e.preventDefault();
        const urlIn = host.querySelector("[data-picker-url]");
        if (urlIn && urlIn.value.trim() && isSafeUrl(urlIn.value.trim())) draft.img = urlIn.value.trim();
        const cleaned = draft.name.trim();
        if (!cleaned) {
          host.querySelector("#gtAddWErr").classList.remove("gt-hidden");
          nameIn.focus();
          return;
        }
        draft.name = cleaned;
        const next = cloneDb();
        next.weapons.push(draft);
        if (assignCharId) {
          const target = next.chars.find((c) => c.id === assignCharId);
          if (target) target.weapon = draft.id;
        }
        if (saveDb(next)) {
          closeModal();
          render();
          toast('arma "' + draft.name + '" salvata (＾▽＾)', "success");
        }
      };
    };
    draw();
    host.querySelector("#gtAddWName")?.focus();
  };

  // ---------- Pezzi UI ----------
  const barHtml = ({ pct, done, text, thin = false, id = "" }) => {
    const c = Math.max(0, Math.min(100, Math.round(pct)));
    const attr = id ? ' data-bar-id="' + esc(id) + '"' : "";
    if (thin) {
      return (
        '<div class="gt-bar-thin" style="--pct:' + c + '%"' + attr + ' role="progressbar" aria-valuenow="' + c + '" aria-valuemin="0" aria-valuemax="100">' +
        '<div class="gt-bar-fill" data-done="' + done + '"></div></div>'
      );
    }
    return (
      '<div class="gt-bar" style="--pct:' + c + '%"' + attr + ">" +
      '<div class="gt-bar-pin" data-done="' + done + '" aria-hidden="true">' + c + "%</div>" +
      '<div class="gt-bar-track" role="progressbar" aria-valuenow="' + c + '" aria-valuemin="0" aria-valuemax="100">' +
      '<div class="gt-bar-fill" data-done="' + done + '"></div></div>' +
      (text !== undefined ? '<span class="gt-bar-text" data-done="' + done + '">' + (done ? "✓ " : "") + esc(text) + "</span>" : "") +
      "</div>"
    );
  };

  const frameContentHtml = ({ value, alt, kind = "character", label = "", placeholder = "", size = "md" }) => {
    if (value) {
      return '<img src="' + esc(value) + '" alt="' + esc(alt) + '" referrerpolicy="no-referrer" loading="lazy" data-fallback-label="' + esc(kind === "artifact" ? "url non valido" : "immagine non caricata") + '">';
    }
    const glyphSize = size === "xs" ? 14 : size === "sm" ? 20 : size === "lg" ? 36 : 26;
    const starSize = size === "xs" ? 20 : size === "sm" ? 30 : size === "lg" ? 56 : 40;
    const icon = kind === "weapon" ? SWORD_SVG(glyphSize) : kind === "artifact" ? "" : portraitSvg(label || alt, starSize);
    const caption = kind === "artifact" ? placeholder || "icona" : size === "xs" || size === "sm" ? "" : placeholder;
    return '<div class="gt-frame-empty">' + icon + (caption ? "<span>" + esc(caption) + "</span>" : "") + "</div>";
  };

  const pickerHtml = ({ key, value, alt, kind = "character", variant, compact, placeholder, maxDim }) => {
    const isCompact = compact || variant === "artifact";
    const isData = typeof value === "string" && value.startsWith("data:");
    return (
      '<div class="gt-picker ' + (isCompact ? "gt-picker-compact" : "") + '" data-picker="' + esc(key) + '" data-maxdim="' + maxDim + '">' +
      '<div class="gt-art-frame gt-frame-' + variant + '">' +
      frameContentHtml({ value, alt, kind, placeholder, size: isCompact ? "sm" : "md" }) +
      "</div>" +
      '<div class="gt-picker-controls">' +
      '<input type="text" inputmode="url" class="gt-input gt-input-sm gt-raw-case" data-picker-url value="' + esc(isData ? "" : value) + '" placeholder="' + esc(isData ? "file salvato in locale (o incolla url)" : "incolla url immagine...") + '" aria-label="url ' + esc(alt) + '">' +
      '<div class="gt-picker-btns">' +
      '<button type="button" class="gt-btn gt-btn-sm gt-btn-primary" data-picker-file-btn>' + (isCompact ? "file" : "carica file") + "</button>" +
      (value ? '<button type="button" class="gt-btn gt-btn-sm gt-btn-danger" data-picker-clear aria-label="rimuovi immagine" title="rimuovi immagine">✕</button>' : "") +
      "</div>" +
      '<input type="file" accept="image/*" class="gt-hidden" data-picker-file>' +
      "</div></div>"
    );
  };

  const bindBrokenImages = (scope) => {
    scope.querySelectorAll("img[data-fallback-label]").forEach((img) => {
      if (img.dataset.boundErr) return;
      img.dataset.boundErr = "1";
      img.addEventListener("error", () => {
        const box = img.parentElement;
        if (box) box.innerHTML = '<div class="gt-frame-empty"><strong>' + esc(img.dataset.fallbackLabel) + "</strong></div>";
      });
    });
  };

  const bindPickerEvents = (scope, onChange) => {
    scope.querySelectorAll("[data-picker]").forEach((wrap) => {
      const key = wrap.dataset.picker;
      const maxDim = Number(wrap.dataset.maxdim) || 360;
      const urlIn = wrap.querySelector("[data-picker-url]");
      const fileIn = wrap.querySelector("[data-picker-file]");
      const fileBtn = wrap.querySelector("[data-picker-file-btn]");
      const clearBtn = wrap.querySelector("[data-picker-clear]");

      const applyUrl = () => {
        const val = urlIn.value.trim();
        if (!val) return;
        if (!isSafeUrl(val)) {
          toast("inserisci un url valido (http/https) o carica un file (・_・;)", "error");
          return;
        }
        onChange(key, val);
      };

      urlIn.addEventListener("change", applyUrl);
      urlIn.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); applyUrl(); }
      });
      fileBtn.addEventListener("click", () => fileIn.click());
      fileIn.addEventListener("change", async () => {
        const f = fileIn.files && fileIn.files[0];
        fileIn.value = "";
        if (!f) return;
        fileBtn.disabled = true;
        const oldText = fileBtn.textContent;
        fileBtn.textContent = "...";
        try {
          const dataUrl = await shrinkFile(f, maxDim);
          onChange(key, dataUrl);
        } catch (err) {
          toast(err && err.message ? err.message : "errore nel caricamento immagine (╥﹏╥)", "error");
          fileBtn.disabled = false;
          fileBtn.textContent = oldText;
        }
      });
      if (clearBtn) clearBtn.addEventListener("click", () => onChange(key, ""));
    });
  };

  const levelRowHtml = ({ label, curPath, tgtPath, cur, tgt, max, barId }) => {
    const p = progress(cur, tgt);
    return (
      '<div class="gt-level-row">' +
      '<div class="gt-level-top"><span class="gt-level-label">' + esc(label) + "</span>" +
      '<div class="gt-level-pair">' +
      '<label>att.<input type="number" min="0" max="' + max + '" inputmode="numeric" class="gt-input gt-input-sm gt-input-num" data-k="' + curPath + '" value="' + esc(cur) + '" aria-label="' + esc(label) + ' attuale"></label>' +
      '<span aria-hidden="true">/</span>' +
      '<label>ob.<input type="number" min="1" max="' + max + '" inputmode="numeric" class="gt-input gt-input-sm gt-input-num" data-k="' + tgtPath + '" value="' + esc(tgt) + '" aria-label="' + esc(label) + ' obiettivo"></label>' +
      "</div></div>" +
      barHtml({ pct: p.pct, done: p.done, text: leftText(p), id: barId }) +
      "</div>"
    );
  };

  // ---------- Grafico radar SVG ----------
  const radarHtml = (c) => {
    const MAX_RATIO = 1.15;
    const RINGS = [0.25, 0.5, 0.75, 1, 1.15];
    const CX = 210, CY = 164, R = 104;
    const polar = (i, n, ratio) => {
      const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
      const r = (ratio / MAX_RATIO) * R;
      return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
    };
    const pts = (arr) => arr.map(([x, y]) => x.toFixed(1) + "," + y.toFixed(1)).join(" ");

    const items = RADAR_ORDER.map((def) => {
      const cur = numeric(c.stats[def.key]);
      const tgt = numeric(c.statsT && c.statsT[def.key]);
      const hasT = tgt > 0;
      const raw = hasT ? cur / tgt : 0;
      const clamped = hasT ? Math.min(raw, MAX_RATIO) : 0;
      const pct = hasT ? Math.round(raw * 100) : 0;
      const diff = hasT ? Math.round((tgt - cur) * 100) / 100 : 0;
      const done = hasT && cur >= tgt;
      return { def, cur, tgt, hasT, raw, clamped, pct, diff, done };
    });

    const targeted = items.filter((i) => i.hasT);
    if (!targeted.length) {
      const ghost = pts(RADAR_ORDER.map((_, i) => polar(i, 8, 1)));
      const inner = pts(RADAR_ORDER.map((_, i) => polar(i, 8, 0.5)));
      const spokes = RADAR_ORDER.map((_, i) => {
        const [x, y] = polar(i, 8, 1);
        return '<line x1="' + CX + '" y1="' + CY + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="var(--gt-border)" stroke-width="1" opacity="0.22"/>';
      }).join("");
      return (
        '<section class="gt-card gt-radar-empty">' +
        '<svg viewBox="0 0 220 180" width="176" height="144" aria-hidden="true"><g transform="translate(-100,-74)">' +
        '<polygon points="' + ghost + '" fill="var(--gt-c1-soft)" stroke="var(--gt-border)" stroke-width="1.5" stroke-dasharray="4 4" opacity="0.55"/>' +
        '<polygon points="' + inner + '" fill="none" stroke="var(--gt-border)" stroke-width="1" opacity="0.3"/>' +
        spokes + "</g></svg>" +
        "<h3>grafico obiettivi statistiche</h3>" +
        "<p>non hai ancora impostato obiettivi per le stats di " + esc(c.name || "questo personaggio") + ". apri la rotellina in alto per inserirli e vedere quanto manca (・ω・)</p>" +
        '<button type="button" class="gt-btn gt-btn-sm gt-btn-primary" data-a="edit">' + GEAR_SVG + "<span>imposta obiettivi</span></button>" +
        "</section>"
      );
    }

    const canToggle = targeted.length >= 3 && targeted.length < 8;
    const axes = canToggle && !state.radarAll ? targeted : items;
    const closed = targeted.length >= 3;
    const doneCount = targeted.filter((i) => i.done).length;
    const avgPct = Math.round(targeted.reduce((s, i) => s + Math.min(100, i.pct), 0) / targeted.length);
    const active = state.radarActive ? items.find((i) => i.def.key === state.radarActive && i.hasT) : null;
    const n = axes.length;

    const targetPoly = pts(axes.map((_, i) => polar(i, n, 1)));
    const curPoly = pts(axes.map((it, i) => polar(i, n, it.hasT ? (it.cur > 0 ? Math.max(it.clamped, 0.04) : 0) : 0)));

    const ringsSvg = RINGS.map((ring) => {
      const isT = ring === 1;
      const isOut = ring === MAX_RATIO;
      return '<polygon points="' + pts(axes.map((_, i) => polar(i, n, ring))) + '" fill="' + (isT ? "var(--gt-well)" : "none") + '" fill-opacity="' + (isT ? "0.55" : "0") + '" stroke="var(--gt-border)" stroke-opacity="' + (isT ? "0.72" : isOut ? "0.16" : "0.22") + '" stroke-width="' + (isT ? "1.6" : "1") + '"' + (isT ? ' stroke-dasharray="5 4"' : isOut ? ' stroke-dasharray="2 4"' : "") + "/>";
    }).join("");

    const spokesSvg = axes.map((it, i) => {
      const [x, y] = polar(i, n, MAX_RATIO);
      const isA = state.radarActive === it.def.key;
      return '<line x1="' + CX + '" y1="' + CY + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="var(--gt-border)" stroke-opacity="' + (isA ? "0.75" : it.hasT ? "0.28" : "0.12") + '" stroke-width="' + (isA ? "1.6" : "1") + '"/>';
    }).join("");

    const shapeSvg = closed
      ? '<polygon points="' + curPoly + '" fill="url(#gtRadarGrad)" stroke="var(--gt-c1)" stroke-width="2.4" stroke-linejoin="round"/>' +
        '<polygon points="' + curPoly + '" fill="none" stroke="var(--gt-border)" stroke-opacity="0.7" stroke-width="1" stroke-linejoin="round"/>'
      : axes.filter((it) => it.hasT).map((it) => {
          const i = axes.indexOf(it);
          const [x, y] = polar(i, n, it.cur > 0 ? Math.max(it.clamped, 0.04) : 0);
          return '<line x1="' + CX + '" y1="' + CY + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="var(--gt-c1)" stroke-width="3.2" stroke-linecap="round"/>';
        }).join("");

    const nodesSvg = axes.map((it, i) => {
      const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
      const [vx, vy] = polar(i, n, it.hasT ? (it.cur > 0 ? Math.max(it.clamped, 0.04) : 0) : 0);
      const [tx, ty] = polar(i, n, 1);
      const lx = CX + (R + 20) * Math.cos(a);
      const ly = CY + (R + 20) * Math.sin(a);
      const cos = Math.cos(a), sin = Math.sin(a);
      const anchor = Math.abs(cos) < 0.2 ? "middle" : cos > 0 ? "start" : "end";
      const base = sin < -0.75 ? "auto" : sin > 0.75 ? "hanging" : "central";
      const isA = state.radarActive === it.def.key;
      const subY = ly + (sin < -0.75 ? -13 : 13);
      return (
        "<g" + (it.hasT ? ' class="gt-radar-node" data-rkey="' + it.def.key + '"' : "") + ">" +
        (it.hasT ? '<circle cx="' + tx.toFixed(1) + '" cy="' + ty.toFixed(1) + '" r="' + (isA ? 3.5 : 2.2) + '" fill="var(--gt-surface)" stroke="var(--gt-border)" stroke-width="1.2"/>' : "") +
        (it.hasT && isA ? '<circle cx="' + vx.toFixed(1) + '" cy="' + vy.toFixed(1) + '" r="9" fill="' + (it.done ? "var(--gt-c2-mid)" : "var(--gt-c1-mid)") + '"/>' : "") +
        (it.hasT ? '<circle cx="' + vx.toFixed(1) + '" cy="' + vy.toFixed(1) + '" r="' + (isA ? 5.2 : 4) + '" fill="' + (it.done ? "var(--gt-c2)" : "var(--gt-c1)") + '" stroke="var(--gt-border)" stroke-width="1.7"/><circle cx="' + vx.toFixed(1) + '" cy="' + vy.toFixed(1) + '" r="18" fill="transparent"/>' : "") +
        '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + anchor + '" dominant-baseline="' + base + '" font-size="' + (isA ? "11.5" : "10.5") + '" font-weight="' + (isA || it.hasT ? "700" : "400") + '" font-family="Space Mono, monospace" fill="' + (it.hasT ? "var(--gt-ink)" : "var(--gt-muted)") + '" opacity="' + (it.hasT ? "1" : "0.55") + '">' + esc(it.def.radar) + "</text>" +
        (it.hasT ? '<text x="' + lx.toFixed(1) + '" y="' + subY.toFixed(1) + '" text-anchor="' + anchor + '" dominant-baseline="' + base + '" font-size="9.5" font-family="JetBrains Mono, monospace" fill="' + (it.done ? "var(--gt-ink)" : "var(--gt-muted)") + '" font-weight="' + (it.done ? "600" : "400") + '">' + (it.done ? "✓ " : "") + it.pct + "%</text>" : "") +
        "</g>"
      );
    }).join("");

    const activeBox = active
      ? '<div class="gt-radar-active-box"><div style="display:flex;justify-content:space-between;gap:8px;font-family:var(--gt-font-display);font-weight:700"><span>' +
        esc(active.def.label) + "</span><span>" + active.pct + "%</span></div>" +
        '<div style="margin-top:2px;color:var(--gt-muted);font-variant-numeric:tabular-nums">attuale ' +
        esc(formatStat(c.stats[active.def.key], active.def.unit)) + " · obiettivo " + formatNum(active.tgt) + esc(active.def.unit) +
        ' · <strong style="color:var(--gt-ink)">' +
        (active.done ? (active.diff < 0 ? "raggiunto (+" + formatNum(Math.abs(active.diff)) + esc(active.def.unit) + ")" : "raggiunto ✓") : "manca " + formatNum(active.diff) + esc(active.def.unit)) +
        "</strong></div></div>"
      : "";

    const rowsHtml = targeted.map((it) => {
      const isA = state.radarActive === it.def.key;
      const diffLabel = it.done
        ? it.diff < 0 ? "✓ +" + formatNum(Math.abs(it.diff)) + it.def.unit : "✓ raggiunto"
        : "manca " + formatNum(it.diff) + it.def.unit;
      return (
        '<button type="button" class="gt-radar-row' + (isA ? " is-active" : "") + '" data-rrow="' + it.def.key + '">' +
        '<div class="gt-radar-row-top"><strong>' + esc(it.def.label) + '</strong><span class="gt-radar-row-vals"><em>' +
        esc(formatStat(c.stats[it.def.key], it.def.unit)) + "</em> / " + formatNum(it.tgt) + esc(it.def.unit) + "</span></div>" +
        '<div class="gt-radar-row-bot">' + barHtml({ pct: it.pct, done: it.done, thin: true }) +
        '<span class="gt-radar-row-diff' + (it.done ? " is-done" : "") + '">' + esc(diffLabel) + "</span></div></button>"
      );
    }).join("");

    return (
      '<section class="gt-card gt-radar-card">' +
      '<div class="gt-radar-head"><div><h3>stats da raggiungere</h3><p>' +
      doneCount + " / " + targeted.length + " obiettivi raggiunti · media " + avgPct + "%</p></div>" +
      (canToggle
        ? '<div class="gt-segment" role="group" aria-label="assi grafico radar">' +
          '<button type="button" class="gt-segment-btn" data-rmode="targeted" aria-pressed="' + (!state.radarAll) + '">obiettivi (' + targeted.length + ")</button>" +
          '<button type="button" class="gt-segment-btn" data-rmode="all" aria-pressed="' + state.radarAll + '">tutte (8)</button></div>'
        : "") +
      "</div>" +
      '<div class="gt-radar-layout">' +
      '<div class="gt-radar-svg-wrap">' +
      '<svg class="gt-radar-svg" viewBox="0 0 420 328" role="img" aria-label="grafico radar statistiche di ' + esc(c.name) + '">' +
      '<defs><radialGradient id="gtRadarGrad" cx="50%" cy="50%" r="55%">' +
      '<stop offset="0%" stop-color="var(--gt-c2)" stop-opacity="0.22"/>' +
      '<stop offset="100%" stop-color="var(--gt-c1)" stop-opacity="0.48"/></radialGradient></defs>' +
      ringsSvg + spokesSvg +
      '<polygon points="' + targetPoly + '" fill="none" stroke="var(--gt-c2)" stroke-opacity="0.55" stroke-width="1.2" stroke-dasharray="5 4"/>' +
      shapeSvg +
      '<text x="' + (CX + 5) + '" y="' + (CY - (1 / MAX_RATIO) * R + 11).toFixed(1) + '" font-size="8.5" font-family="JetBrains Mono, monospace" fill="var(--gt-muted)" opacity="0.85">100%</text>' +
      nodesSvg + "</svg>" +
      '<div class="gt-radar-legend"><span><i class="gt-leg-sq"></i>attuale</span><span><i class="gt-leg-dash"></i>obiettivo (100%)</span><span><i class="gt-leg-dot"></i>raggiunto</span></div>' +
      (!closed ? '<p class="gt-hint" style="margin:8px 0 0;text-align:center;font-size:11px">aggiungi almeno 3 obiettivi stats per chiudere l’area del grafico (・ω・)</p>' : "") +
      "</div>" +
      '<div class="gt-radar-list">' + activeBox + rowsHtml + "</div>" +
      "</div></section>"
    );
  };

  // ---------- Viste ----------
  const headerHtml = () => {
    const empty = db.chars.length === 0 && db.weapons.length === 0;
    return (
      '<div class="gt-head">' +
      '<div class="gt-head-left">' +
      '<h1 class="gt-title">genshin tracker (≧◡≦)</h1>' +
      '<div class="gt-segment" role="group" aria-label="vista archivio">' +
      '<button type="button" class="gt-segment-btn" data-sub="characters" aria-pressed="' + (state.subView === "characters") + '">personaggi (' + db.chars.length + ")</button>" +
      '<button type="button" class="gt-segment-btn" data-sub="weapons" aria-pressed="' + (state.subView === "weapons") + '">armi (' + db.weapons.length + ")</button>" +
      "</div></div>" +
      '<div class="gt-actions">' +
      '<button type="button" class="gt-btn gt-btn-sm" data-a="export" title="esporta backup json" aria-label="esporta backup json"' + (empty ? " disabled" : "") + '>↓ <span class="gt-hide-xs">esporta</span></button>' +
      '<button type="button" class="gt-btn gt-btn-sm" data-a="import" title="importa backup json" aria-label="importa backup json">↑ <span class="gt-hide-xs">importa</span></button>' +
      (state.subView === "characters"
        ? '<button type="button" class="gt-btn gt-btn-sm gt-btn-primary" data-a="addChar">+ aggiungi personaggio</button>'
        : '<button type="button" class="gt-btn gt-btn-sm gt-btn-secondary" data-a="addWeapon">+ aggiungi arma</button>') +
      '<input type="file" id="gtImportInput" accept=".json,application/json" class="gt-hidden">' +
      "</div></div>"
    );
  };

  const galleryHtml = () => {
    if (db.chars.length === 0) {
      return (
        '<div class="gt-empty"><div class="gt-empty-hero">' +
        STAR_EMPTY_SVG +
        "<h2>nessun personaggio nella galleria (｡•́︿•̀｡)</h2>" +
        "<p>aggiungi manualmente i tuoi personaggi con foto intera, statistiche attuali e obiettivi, talenti, arma e artefatti. tutto resta salvato sul tuo dispositivo ♡</p>" +
        '<div class="gt-empty-actions">' +
        '<button type="button" class="gt-btn gt-btn-primary" data-a="addChar">+ aggiungi personaggio</button>' +
        '<button type="button" class="gt-btn" data-a="import">importa json</button>' +
        "</div></div>" +
        '<div class="gt-empty-pillars">' +
        "<div><strong>01. gallerie compatte</strong><p>personaggi e armi in schede piccole e ordinate, comode da sfogliare anche dal telefono.</p></div>" +
        "<div><strong>02. scheda pulita & radar</strong><p>aprendo un personaggio vedi subito nome, stats attuali, foto a destra e grafico radar delle stats ancora da raggiungere.</p></div>" +
        "<div><strong>03. modifica dalla rotellina</strong><p>nessuna modifica per sbaglio: aggiorni livelli, talenti, obiettivi, arma e artefatti solo aprendo la rotellina ✧</p></div>" +
        "</div></div>"
      );
    }

    const q = state.search.trim().toLowerCase();
    const enriched = db.chars.map((c) => ({
      c,
      w: c.weapon ? getWeapon(c.weapon) : null,
      lv: progress(c.lv, c.lvT),
      ov: overallProgress(c),
    }));
    const doneCount = enriched.filter((e) => e.ov.done).length;
    const filtered = enriched.filter(({ c, w, ov }) => {
      if (state.filter === "done" && !ov.done) return false;
      if (state.filter === "active" && ov.done) return false;
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || (w && w.name.toLowerCase().includes(q));
    });

    return (
      '<div class="gt-toolbar"><div class="gt-toolbar-left">' +
      '<div class="gt-search-wrap">' + SEARCH_SVG +
      '<input type="search" id="gtGallerySearch" class="gt-input gt-input-sm" value="' + esc(state.search) + '" placeholder="cerca personaggio o arma..." aria-label="cerca personaggio o arma"></div>' +
      '<div class="gt-segment" role="group" aria-label="filtra per stato">' +
      [["all", "tutti"], ["active", "in corso"], ["done", "completati"]]
        .map(([k, l]) => '<button type="button" class="gt-segment-btn" data-filter="' + k + '" aria-pressed="' + (state.filter === k) + '">' + l + "</button>")
        .join("") +
      "</div></div>" +
      '<div class="gt-meta-line"><span>' + db.chars.length + (db.chars.length === 1 ? " personaggio" : " personaggi") + "</span>" +
      '<span aria-hidden="true">·</span><span>' + doneCount + " completati</span>" +
      '<span aria-hidden="true">·</span><span>' + db.weapons.length + (db.weapons.length === 1 ? " arma" : " armi") + "</span></div></div>" +
      (filtered.length === 0
        ? '<div class="gt-dashed-box"><p style="margin:0 0 10px;font-weight:700;color:var(--gt-ink)">nessun risultato trovato (・・；)</p><button type="button" class="gt-btn gt-btn-sm" data-a="clearFilter">mostra tutti</button></div>'
        : '<div class="gt-compact-grid">' +
          filtered.map(({ c, lv, ov }) =>
            '<button type="button" class="gt-card gt-card-btn" data-open-char="' + esc(c.id) + '" title="' + esc((c.name || "senza nome") + " · lv " + lv.a + "/" + lv.b + " · " + ov.pct + "%") + '">' +
            '<div class="gt-art-frame gt-frame-square">' +
            frameContentHtml({ value: c.img, alt: c.name || "personaggio", label: c.name, size: "sm" }) +
            "</div>" +
            '<div class="gt-tile-meta"><span class="gt-tile-name">' + esc(c.name || "senza nome") + "</span>" +
            barHtml({ pct: ov.pct, done: ov.done, thin: true }) +
            "</div></button>"
          ).join("") +
          "</div>")
    );
  };

  const weaponsGalleryHtml = () => {
    if (db.weapons.length === 0) {
      return (
        '<div class="gt-dashed-box" style="padding:32px 16px"><strong style="display:block;color:var(--gt-ink);font-size:14px;margin-bottom:6px">archivio armi vuoto (｡•́︿•̀｡)</strong>' +
        '<p style="margin:0 auto 14px;max-width:420px">aggiungi le tue armi qui oppure dentro la scheda di un personaggio. le vedrai tutte in questa galleria e potrai aprirle per vedere chi le equipaggia ✧</p>' +
        '<button type="button" class="gt-btn gt-btn-secondary" data-a="addWeapon">+ aggiungi arma</button></div>'
      );
    }
    const q = state.weaponQuery.trim().toLowerCase();
    const list = q ? db.weapons.filter((w) => w.name.toLowerCase().includes(q)) : db.weapons;
    const assigned = db.weapons.filter((w) => db.chars.some((c) => c.weapon === w.id)).length;
    return (
      '<div class="gt-toolbar">' +
      '<div class="gt-search-wrap">' + SEARCH_SVG +
      '<input type="search" id="gtWpnLibSearch" class="gt-input gt-input-sm" value="' + esc(state.weaponQuery) + '" placeholder="cerca arma..." aria-label="cerca arma"></div>' +
      '<div class="gt-meta-line"><span>' + db.weapons.length + (db.weapons.length === 1 ? " arma" : " armi") + '</span><span aria-hidden="true">·</span><span>' + assigned + " assegnate</span></div>" +
      "</div>" +
      (list.length === 0
        ? '<div class="gt-dashed-box"><p style="margin:0 0 10px;font-weight:700;color:var(--gt-ink)">nessuna arma corrisponde alla ricerca (・・；)</p><button type="button" class="gt-btn gt-btn-sm" data-a="clearWpnSearch">mostra tutte</button></div>'
        : '<div class="gt-compact-grid">' +
          list.map((w) =>
            '<button type="button" class="gt-card gt-card-btn" data-open-wpn="' + esc(w.id) + '" title="' + esc(w.name) + '">' +
            '<div class="gt-art-frame gt-frame-square" style="padding:6px">' +
            frameContentHtml({ value: w.img, alt: w.name, kind: "weapon", label: w.name, size: "sm" }) +
            "</div>" +
            '<span class="gt-tile-name">' + esc(w.name) + "</span></button>"
          ).join("") +
          "</div>")
    );
  };

  const charShowcaseHtml = (c) => (
    '<div class="gt-detail-bar">' +
    '<button type="button" class="gt-btn gt-btn-sm" data-a="backChars">← galleria</button>' +
    '<button type="button" class="gt-btn gt-btn-icon gt-btn-primary gt-gear-btn" data-a="edit" aria-label="modifica dati personaggio" title="modifica dati e obiettivi">' + GEAR_SVG + "</button>" +
    "</div>" +
    '<div class="gt-stack-lg">' +
    '<div class="gt-showcase-grid">' +
    '<div class="gt-showcase-head"><h2 class="gt-showcase-name">' + esc(c.name || "senza nome") + "</h2></div>" +
    '<div class="gt-showcase-art"><div class="gt-art-frame gt-frame-showcase">' +
    frameContentHtml({ value: c.img, alt: "foto di " + (c.name || "personaggio"), label: c.name, placeholder: "nessuna foto", size: "lg" }) +
    "</div></div>" +
    '<section class="gt-card gt-stats-card gt-showcase-stats" aria-label="statistiche attuali"><h3>stats attuali</h3><dl class="gt-stats-dl">' +
    STATS.map((s) =>
      '<div class="gt-stats-dl-row"><dt>' + esc(s.label) + "</dt><dd>" + esc(formatStat(c.stats[s.key], s.unit)) + "</dd></div>"
    ).join("") +
    "</dl></section></div>" +
    radarHtml(c) +
    "</div>"
  );

  const weaponDropdownHtml = (c, q) => {
    const trimmed = String(q || "").trim();
    const norm = trimmed.toLowerCase();
    const matches = norm ? db.weapons.filter((w) => w.name.toLowerCase().includes(norm)) : db.weapons;
    const exact = Boolean(norm) && db.weapons.some((w) => w.name.trim().toLowerCase() === norm);
    if (!matches.length && !trimmed) return "";
    return (
      '<div class="gt-dropdown">' +
      matches.map((w) => {
        const active = w.id === c.weapon;
        const others = getWeaponOwners(w.id).filter((n) => n !== c.name);
        return (
          '<button type="button" class="gt-drop-item' + (active ? " is-active" : "") + '" data-pick-weapon="' + esc(w.id) + '">' +
          '<div class="gt-drop-main"><div class="gt-art-frame gt-frame-thumb-sm">' +
          frameContentHtml({ value: w.img, alt: "", kind: "weapon", label: w.name, size: "xs" }) +
          '</div><div class="gt-drop-text"><strong>' + esc(w.name) + "</strong><small>lv " + esc(w.lv || 0) + "/" + esc(w.lvT || 0) + (others.length ? " · usata da " + esc(others.join(", ")) : "") + "</small></div></div>" +
          (active ? '<strong style="font-size:11px;flex-shrink:0">equipaggiata</strong>' : "") +
          "</button>"
        );
      }).join("") +
      (trimmed && !exact
        ? '<button type="button" class="gt-drop-item is-create" data-create-weapon="' + esc(trimmed) + '">+ crea e assegna “' + esc(trimmed) + "”</button>"
        : "") +
      "</div>"
    );
  };

  const charEditHtml = (c) => {
    const w = c.weapon ? getWeapon(c.weapon) : null;
    const wp = w ? progress(w.lv, w.lvT) : null;
    const ov = overallProgress(c);
    const otherOwners = w ? getWeaponOwnerObjs(w.id).filter((x) => x.id !== c.id).map((x) => x.name || "senza nome") : [];

    return (
      '<div class="gt-detail-bar">' +
      '<div class="gt-detail-bar-left"><button type="button" class="gt-btn gt-btn-sm gt-btn-secondary" data-a="doneEdit">✓ fine modifiche</button>' +
      '<span class="gt-hint">salvataggio automatico ✧</span></div>' +
      '<button type="button" class="gt-btn gt-btn-sm gt-btn-danger" data-a="delChar">elimina</button></div>' +
      '<div class="gt-detail-cols">' +
      '<aside class="gt-col-stack gt-sticky-col">' +
      '<div><span class="gt-field" style="margin-bottom:6px">immagine intera</span>' +
      pickerHtml({ key: "img", value: c.img, alt: "immagine intera di " + c.name, variant: "full", placeholder: "carica immagine intera (url o file)", maxDim: 1000 }) +
      "</div>" +
      '<div class="gt-section" style="padding-top:14px">' +
      '<div class="gt-section-head"><span class="gt-hint" style="font-weight:700">completamento build</span>' +
      '<strong style="font-size:12px;font-variant-numeric:tabular-nums" data-ov-pct>' + ov.pct + "%</strong></div>" +
      barHtml({
        pct: ov.pct,
        done: ov.done,
        text: ov.done ? "tutti gli obiettivi raggiunti" : "media livelli, talenti" + (w ? ", arma" : "") + (ov.statTargets ? ", stats" : "") + " e artefatti",
        id: "overall",
      }) +
      "</div></aside>" +
      '<div class="gt-col-stack">' +
      '<section class="gt-section gt-section-first">' +
      '<label class="gt-field">nome personaggio<input type="text" class="gt-input" style="font-family:var(--gt-font-display);font-weight:700;font-size:15px" data-k="name" value="' + esc(c.name) + '" placeholder="nome personaggio"></label>' +
      levelRowHtml({ label: "livello personaggio", curPath: "lv", tgtPath: "lvT", cur: c.lv, tgt: c.lvT, max: 100, barId: "lv" }) +
      "</section>" +
      '<section class="gt-section"><div class="gt-section-head"><h3>talenti</h3>' +
      '<span class="gt-hint" style="font-variant-numeric:tabular-nums" data-talents-readout>' + esc(c.na || 0) + " / " + esc(c.sk || 0) + " / " + esc(c.bu || 0) + "</span></div>" +
      TALENTS.map((t) => levelRowHtml({ label: t.label, curPath: t.key, tgtPath: t.targetKey, cur: c[t.key], tgt: c[t.targetKey], max: t.max, barId: t.key })).join("") +
      "</section>" +
      '<section class="gt-section"><div class="gt-section-head"><h3>statistiche e obiettivi</h3><span class="gt-hint">usati nel grafico radar ✧</span></div>' +
      '<div class="gt-stats-edit-grid">' +
      STATS.map((s) => {
        const curV = c.stats[s.key] ?? "";
        const tgtV = (c.statsT && c.statsT[s.key]) ?? "";
        const curN = numeric(curV), tgtN = numeric(tgtV);
        const hasT = tgtN > 0;
        const diff = hasT ? Math.round((tgtN - curN) * 100) / 100 : 0;
        const done = hasT && curN >= tgtN;
        const pct = hasT ? Math.round((curN / tgtN) * 100) : 0;
        const status = hasT ? (done ? "✓ " + pct + "%" : "-" + formatNum(diff) + s.unit + " · " + pct + "%") : "";
        return (
          '<div class="gt-card gt-stat-box' + (done ? " is-done" : "") + '" data-stat-box="' + s.key + '">' +
          '<div class="gt-stat-box-head"><strong>' + esc(s.label + (s.unit ? " (" + s.unit + ")" : "")) + "</strong>" +
          '<span data-stat-status="' + s.key + '">' + esc(status) + "</span></div>" +
          '<div class="gt-two-col">' +
          '<label class="gt-sub-field">attuale<input type="number" step="any" min="0" inputmode="decimal" class="gt-input gt-input-sm gt-input-num" data-k="stats.' + s.key + '" value="' + esc(curV) + '" placeholder="' + esc(s.placeholder) + '"></label>' +
          '<label class="gt-sub-field">obiettivo<input type="number" step="any" min="0" inputmode="decimal" class="gt-input gt-input-sm gt-input-num" data-k="statsT.' + s.key + '" value="' + esc(tgtV) + '" placeholder="opzionale"></label>' +
          "</div></div>"
        );
      }).join("") +
      "</div></section>" +
      '<section class="gt-section"><div class="gt-section-head"><h3>arma</h3></div>' +
      '<div class="gt-weapon-search">' + SEARCH_SVG +
      '<input type="search" id="gtWpnSearch" class="gt-input gt-input-sm" placeholder="cerca tra le armi salvate o scrivi un nome per crearla..." aria-label="cerca o crea un’arma">' +
      '<div id="gtWpnDrop"></div></div>' +
      (w
        ? '<div class="gt-card gt-weapon-card">' +
          pickerHtml({ key: "w.img", value: w.img, alt: "immagine " + w.name, kind: "weapon", variant: "weapon", compact: true, placeholder: "nessuna foto arma", maxDim: 400 }) +
          '<div class="gt-weapon-body"><div style="display:flex;flex-direction:column;gap:10px">' +
          '<label class="gt-field">nome arma<input type="text" class="gt-input gt-input-sm" data-k="w.name" value="' + esc(w.name) + '"></label>' +
          '<div class="gt-two-col">' +
          '<label class="gt-field">livello attuale<input type="number" min="0" max="90" inputmode="numeric" class="gt-input gt-input-sm gt-input-num" data-k="w.lv" value="' + esc(w.lv) + '"></label>' +
          '<label class="gt-field">livello obiettivo<input type="number" min="1" max="90" inputmode="numeric" class="gt-input gt-input-sm gt-input-num" data-k="w.lvT" value="' + esc(w.lvT) + '"></label>' +
          "</div>" +
          barHtml({ pct: wp.pct, done: wp.done, text: leftText(wp), id: "w.lv" }) +
          "</div>" +
          '<div class="gt-weapon-foot">' +
          '<span class="gt-hint">' + (otherOwners.length ? "condivisa con " + esc(otherOwners.join(", ")) : "") + "</span>" +
          '<div style="display:flex;flex-wrap:wrap;gap:6px">' +
          '<button type="button" class="gt-btn gt-btn-sm" data-open-wpn="' + esc(w.id) + '">scheda arma</button>' +
          '<button type="button" class="gt-btn gt-btn-sm gt-btn-danger" data-a="unequip">togli</button>' +
          "</div></div></div></div>"
        : '<div class="gt-dashed-box">nessuna arma assegnata. usa la barra di ricerca qui sopra per sceglierne una esistente o crearne una nuova (・ω・)</div>') +
      "</section>" +
      '<section class="gt-section"><div class="gt-section-head"><h3>artefatti principali</h3>' +
      '<span class="gt-hint" style="font-variant-numeric:tabular-nums" data-arts-count>' + ov.okArts + " / " + SLOTS.length + " ottenuti</span></div>" +
      '<div class="gt-arts-grid">' +
      SLOTS.map((sl) => {
        const a = c.arts[sl.key];
        return (
          '<div class="gt-card gt-art-card' + (a.ok ? " is-ok" : "") + '" data-art-card="' + sl.key + '">' +
          '<div class="gt-art-head"><h4>' + sl.label + "</h4>" +
          '<label class="gt-check-label"><input type="checkbox" class="gt-checkbox" data-k="arts.' + sl.key + '.ok"' + (a.ok ? " checked" : "") + ">" + sl.okLabel + "</label></div>" +
          pickerHtml({ key: "arts." + sl.key + ".img", value: a.img, alt: "icona " + sl.label, kind: "artifact", variant: "artifact", compact: true, placeholder: "icona opzionale", maxDim: 240 }) +
          '<label class="gt-field">stat principale<input type="text" class="gt-input gt-input-sm" data-k="arts.' + sl.key + '.main" value="' + esc(a.main) + '" placeholder="' + esc(sl.placeholder) + '"></label>' +
          '<label class="gt-field">note e sub-stat<textarea rows="2" class="gt-input gt-input-sm gt-textarea" data-k="arts.' + sl.key + '.notes" placeholder="es. tasso crit, danno crit, re%">' + esc(a.notes) + "</textarea></label>" +
          "</div>"
        );
      }).join("") +
      "</div></section></div></div>"
    );
  };

  const weaponShowcaseHtml = (w) => {
    const p = progress(w.lv, w.lvT);
    const owners = getWeaponOwnerObjs(w.id);
    return (
      '<div class="gt-detail-bar">' +
      '<button type="button" class="gt-btn gt-btn-sm" data-a="backWpns">← armi</button>' +
      '<button type="button" class="gt-btn gt-btn-icon gt-btn-primary gt-gear-btn" data-a="edit" aria-label="modifica dati arma" title="modifica arma">' + GEAR_SVG + "</button>" +
      "</div>" +
      '<div class="gt-showcase-grid">' +
      '<div class="gt-showcase-wpn-head"><h2 class="gt-showcase-name">' + esc(w.name || "senza nome") + "</h2></div>" +
      '<div class="gt-showcase-wpn-art"><div class="gt-art-frame gt-frame-showcase-wpn">' +
      frameContentHtml({ value: w.img, alt: "foto di " + w.name, kind: "weapon", label: w.name, placeholder: "nessuna foto arma", size: "lg" }) +
      "</div></div>" +
      '<div class="gt-showcase-wpn-body gt-stack-lg">' +
      '<section class="gt-card" style="padding:16px">' +
      '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:4px">' +
      '<h3 style="margin:0;font-size:12px;color:var(--gt-muted)">livello arma</h3>' +
      '<strong style="font-family:var(--gt-font-display);font-size:12px;font-variant-numeric:tabular-nums">lv ' + p.a + " / " + p.b + "</strong></div>" +
      barHtml({ pct: p.pct, done: p.done, text: leftText(p) }) +
      "</section>" +
      '<section style="display:flex;flex-direction:column;gap:10px">' +
      '<h3 style="margin:0;font-size:12px;color:var(--gt-muted)">equipaggiata da (' + owners.length + ")</h3>" +
      (owners.length === 0
        ? '<div class="gt-dashed-box" style="text-align:left">nessun personaggio ha ancora quest’arma. premi la rotellina in alto per assegnarla (・ω・)</div>'
        : '<div style="display:flex;flex-direction:column;gap:8px">' +
          owners.map((c) => {
            const clv = progress(c.lv, c.lvT);
            return (
              '<button type="button" class="gt-card gt-owner-btn" data-open-char="' + esc(c.id) + '">' +
              '<div class="gt-owner-main"><div class="gt-art-frame gt-frame-thumb">' +
              frameContentHtml({ value: c.img, alt: c.name, label: c.name, size: "xs" }) +
              "</div><div><strong>" + esc(c.name || "senza nome") + "</strong><small>lv " + clv.a + " / " + clv.b + "</small></div></div>" +
              '<span style="color:var(--gt-muted);font-weight:700" aria-hidden="true">›</span></button>'
            );
          }).join("") +
          "</div>") +
      "</section></div></div>"
    );
  };

  const weaponEditHtml = (w) => {
    const p = progress(w.lv, w.lvT);
    const wMap = new Map(db.weapons.map((x) => [x.id, x.name]));
    return (
      '<div class="gt-detail-bar">' +
      '<div class="gt-detail-bar-left"><button type="button" class="gt-btn gt-btn-sm gt-btn-secondary" data-a="doneEdit">✓ fine modifiche</button>' +
      '<span class="gt-hint">salvataggio automatico ✧</span></div>' +
      '<button type="button" class="gt-btn gt-btn-sm gt-btn-danger" data-del-weapon="' + esc(w.id) + '">elimina</button></div>' +
      '<div class="gt-detail-cols-wpn">' +
      '<div><span class="gt-field" style="margin-bottom:6px">immagine arma</span>' +
      pickerHtml({ key: "wpn.img", value: w.img, alt: "immagine " + w.name, kind: "weapon", variant: "weapon-lg", placeholder: "carica foto arma (url o file)", maxDim: 400 }) +
      "</div>" +
      '<div class="gt-col-stack">' +
      '<section class="gt-section gt-section-first">' +
      '<label class="gt-field">nome arma<input type="text" class="gt-input" style="font-family:var(--gt-font-display);font-weight:700;font-size:15px" data-wk="' + esc(w.id) + '.name" value="' + esc(w.name) + '"></label>' +
      '<div class="gt-two-col">' +
      '<label class="gt-field">livello attuale<input type="number" min="0" max="90" inputmode="numeric" class="gt-input gt-input-num" data-wk="' + esc(w.id) + '.lv" value="' + esc(w.lv) + '"></label>' +
      '<label class="gt-field">livello obiettivo<input type="number" min="1" max="90" inputmode="numeric" class="gt-input gt-input-num" data-wk="' + esc(w.id) + '.lvT" value="' + esc(w.lvT) + '"></label>' +
      "</div>" +
      barHtml({ pct: p.pct, done: p.done, text: leftText(p), id: "wpn.lv" }) +
      "</section>" +
      '<section class="gt-section"><div class="gt-section-head"><h3>assegna a personaggi</h3><span class="gt-hint">può essere condivisa</span></div>' +
      (db.chars.length === 0
        ? '<div class="gt-dashed-box">aggiungi prima almeno un personaggio per assegnargli quest’arma (・ω・)</div>'
        : '<div class="gt-owners-assign">' +
          db.chars.map((c) => {
            const eq = c.weapon === w.id;
            const other = c.weapon && c.weapon !== w.id ? wMap.get(c.weapon) : "";
            return (
              '<label class="gt-card gt-assign-row' + (eq ? " is-ok" : "") + '">' +
              '<input type="checkbox" class="gt-checkbox" data-assign-char="' + esc(c.id) + '"' + (eq ? " checked" : "") + ">" +
              '<div class="gt-art-frame gt-frame-thumb-sm">' +
              frameContentHtml({ value: c.img, alt: "", label: c.name, size: "xs" }) +
              '</div><div class="gt-drop-text"><strong>' + esc(c.name || "senza nome") + "</strong>" +
              (other ? "<small>ora: " + esc(other) + "</small>" : "") +
              "</div></label>"
            );
          }).join("") +
          "</div>") +
      "</section></div></div>"
    );
  };

  // ---------- Aggiornamento live ----------
  const updateBarDom = (root, id, pct, done, text) => {
    const el = root.querySelector('[data-bar-id="' + id + '"]');
    if (!el) return;
    const c = Math.max(0, Math.min(100, Math.round(pct)));
    el.style.setProperty("--pct", c + "%");
    const pin = el.querySelector(".gt-bar-pin");
    if (pin) { pin.textContent = c + "%"; pin.dataset.done = String(done); }
    const fill = el.querySelector(".gt-bar-fill");
    if (fill) fill.dataset.done = String(done);
    const track = el.querySelector(".gt-bar-track");
    if (track) track.setAttribute("aria-valuenow", String(c));
    const lbl = el.querySelector(".gt-bar-text");
    if (lbl && text !== undefined) {
      lbl.textContent = (done ? "✓ " : "") + text;
      lbl.dataset.done = String(done);
    }
  };

  const refreshCharLive = (root, c) => {
    const lv = progress(c.lv, c.lvT);
    updateBarDom(root, "lv", lv.pct, lv.done, leftText(lv));
    for (const t of TALENTS) {
      const tp = progress(c[t.key], c[t.targetKey]);
      updateBarDom(root, t.key, tp.pct, tp.done, leftText(tp));
    }
    const tr = root.querySelector("[data-talents-readout]");
    if (tr) tr.textContent = (c.na || 0) + " / " + (c.sk || 0) + " / " + (c.bu || 0);

    for (const s of STATS) {
      const curN = numeric(c.stats[s.key]);
      const tgtN = numeric(c.statsT && c.statsT[s.key]);
      const hasT = tgtN > 0;
      const diff = hasT ? Math.round((tgtN - curN) * 100) / 100 : 0;
      const done = hasT && curN >= tgtN;
      const pct = hasT ? Math.round((curN / tgtN) * 100) : 0;
      const box = root.querySelector('[data-stat-box="' + s.key + '"]');
      if (box) box.classList.toggle("is-done", done);
      const st = root.querySelector('[data-stat-status="' + s.key + '"]');
      if (st) st.textContent = hasT ? (done ? "✓ " + pct + "%" : "-" + formatNum(diff) + s.unit + " · " + pct + "%") : "";
    }

    const w = c.weapon ? getWeapon(c.weapon) : null;
    if (w) {
      const wp = progress(w.lv, w.lvT);
      updateBarDom(root, "w.lv", wp.pct, wp.done, leftText(wp));
    }
    const ov = overallProgress(c);
    const ovPct = root.querySelector("[data-ov-pct]");
    if (ovPct) ovPct.textContent = ov.pct + "%";
    updateBarDom(
      root,
      "overall",
      ov.pct,
      ov.done,
      ov.done ? "tutti gli obiettivi raggiunti" : "media livelli, talenti" + (w ? ", arma" : "") + (ov.statTargets ? ", stats" : "") + " e artefatti"
    );
    const ac = root.querySelector("[data-arts-count]");
    if (ac) ac.textContent = ov.okArts + " / " + SLOTS.length + " ottenuti";
  };

  // ---------- Mount & Render ----------
  let root = null;

  const setByPath = (obj, path, value) => {
    const parts = path.split(".");
    let cur = obj;
    for (let i = 0; i < parts.length - 1; i++) {
      if (!cur[parts[i]] || typeof cur[parts[i]] !== "object") cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = value;
  };

  const render = () => {
    if (!root) return;
    const c = state.openCharId ? getChar() : null;
    const w = !c && state.openWeaponId ? getWeapon() : null;
    const isDetail = Boolean(c || w);
    let body = "";
    if (c) body = state.editing ? charEditHtml(c) : charShowcaseHtml(c);
    else if (w) body = state.editing ? weaponEditHtml(w) : weaponShowcaseHtml(w);
    else body = state.subView === "weapons" ? weaponsGalleryHtml() : galleryHtml();

    root.innerHTML = (isDetail ? "" : headerHtml()) + body;
    syncTheme(root);
    bindBrokenImages(root);

    const gs = root.querySelector("#gtGallerySearch");
    if (gs) {
      gs.addEventListener("input", () => {
        state.search = gs.value;
        const pos = gs.selectionStart;
        render();
        const next = root.querySelector("#gtGallerySearch");
        if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch {} }
      });
    }

    const wsLib = root.querySelector("#gtWpnLibSearch");
    if (wsLib) {
      wsLib.addEventListener("input", () => {
        state.weaponQuery = wsLib.value;
        const pos = wsLib.selectionStart;
        render();
        const next = root.querySelector("#gtWpnLibSearch");
        if (next) { next.focus(); try { next.setSelectionRange(pos, pos); } catch {} }
      });
    }

    const wSearch = root.querySelector("#gtWpnSearch");
    const wDrop = root.querySelector("#gtWpnDrop");
    if (wSearch && wDrop && c) {
      const showDrop = () => { wDrop.innerHTML = weaponDropdownHtml(getChar() || c, wSearch.value); };
      wSearch.addEventListener("focus", showDrop);
      wSearch.addEventListener("input", showDrop);
      wSearch.addEventListener("blur", () => { setTimeout(() => { wDrop.innerHTML = ""; }, 160); });
      wSearch.addEventListener("keydown", (e) => {
        if (e.key !== "Enter" || !wSearch.value.trim()) return;
        e.preventDefault();
        const trimmed = wSearch.value.trim();
        const exact = db.weapons.find((x) => x.name.trim().toLowerCase() === trimmed.toLowerCase());
        const next = cloneDb();
        const target = next.chars.find((x) => x.id === state.openCharId);
        if (!target) return;
        if (exact) target.weapon = exact.id;
        else {
          const cw = newWeapon(trimmed);
          next.weapons.push(cw);
          target.weapon = cw.id;
        }
        if (saveDb(next)) render();
      });
      wDrop.addEventListener("mousedown", (e) => {
        const pick = e.target.closest("[data-pick-weapon]");
        const create = e.target.closest("[data-create-weapon]");
        if (!pick && !create) return;
        e.preventDefault();
        const next = cloneDb();
        const target = next.chars.find((x) => x.id === state.openCharId);
        if (!target) return;
        if (pick) {
          target.weapon = pick.dataset.pickWeapon;
          if (saveDb(next)) render();
        } else if (create) {
          const cw = newWeapon(create.dataset.createWeapon);
          next.weapons.push(cw);
          target.weapon = cw.id;
          if (saveDb(next)) {
            toast('arma "' + cw.name + '" creata e assegnata (＾▽＾)', "success");
            render();
          }
        }
      });
    }

    bindPickerEvents(root, (key, val) => {
      const next = cloneDb();
      if (key === "wpn.img") {
        const targetW = next.weapons.find((x) => x.id === state.openWeaponId);
        if (targetW) targetW.img = val;
      } else {
        const target = next.chars.find((x) => x.id === state.openCharId);
        if (!target) return;
        if (key === "w.img") {
          const tw = next.weapons.find((x) => x.id === target.weapon);
          if (tw) tw.img = val;
        } else {
          setByPath(target, key, val);
        }
      }
      if (saveDb(next)) render();
    });

    const imp = root.querySelector("#gtImportInput");
    if (imp) {
      imp.addEventListener("change", async () => {
        const f = imp.files && imp.files[0];
        imp.value = "";
        if (!f) return;
        try {
          const rawFile = JSON.parse(await f.text());
          const normalized = normalizeDb(rawFile);
          if (!normalized) {
            toast('file json non valido: servono i campi "chars" e "weapons" (・_・;)', "error");
            return;
          }
          const apply = () => {
            if (saveDb(normalized)) {
              state.openCharId = null;
              state.openWeaponId = null;
              state.editing = false;
              state.subView = "characters";
              render();
              if (typeof window.gtImportExtra === "function") window.gtImportExtra(rawFile);
              toast("importati " + normalized.chars.length + " personaggi e " + normalized.weapons.length + " armi (＾▽＾)", "success");
            }
          };
          if (db.chars.length === 0 && db.weapons.length === 0) apply();
          else {
            openConfirm({
              title: "sostituisci dati locali",
              message: "il file contiene " + normalized.chars.length + " personaggi e " + normalized.weapons.length + " armi. sostituire i dati salvati su questo dispositivo? (・_・;)",
              confirmLabel: "sostituisci",
              onConfirm: apply,
            });
          }
        } catch {
          toast("non riesco a leggere il file json scelto (╥﹏╥)", "error");
        }
      });
    }
  };

  const attachDelegatedEvents = () => {
    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-sub],[data-filter],[data-open-char],[data-open-wpn],[data-a],[data-del-weapon],[data-rmode],[data-rkey],[data-rrow]");
      if (!btn) return;
      if (btn.dataset.sub) {
        state.subView = btn.dataset.sub;
        state.openCharId = null;
        state.openWeaponId = null;
        state.editing = false;
        render();
      } else if (btn.dataset.filter) {
        state.filter = btn.dataset.filter;
        render();
      } else if (btn.dataset.openChar) {
        state.subView = "characters";
        state.openCharId = btn.dataset.openChar;
        state.openWeaponId = null;
        state.editing = false;
        state.radarActive = null;
        state.radarAll = false;
        render();
      } else if (btn.dataset.openWpn) {
        state.subView = "weapons";
        state.openWeaponId = btn.dataset.openWpn;
        state.openCharId = null;
        state.editing = false;
        render();
      } else if (btn.dataset.rmode) {
        state.radarAll = btn.dataset.rmode === "all";
        render();
      } else if (btn.dataset.rkey || btn.dataset.rrow) {
        const key = btn.dataset.rkey || btn.dataset.rrow;
        state.radarActive = state.radarActive === key ? null : key;
        render();
      } else if (btn.dataset.delWeapon) {
        const w = getWeapon(btn.dataset.delWeapon);
        if (!w) return;
        openConfirm({
          title: "elimina arma",
          message: 'vuoi eliminare "' + w.name + '" dall’archivio? verrà rimossa dai personaggi che la equipaggiano (；ω；)',
          confirmLabel: "elimina",
          danger: true,
          onConfirm: () => {
            const next = cloneDb();
            next.weapons = next.weapons.filter((x) => x.id !== w.id);
            next.chars.forEach((c) => { if (c.weapon === w.id) c.weapon = ""; });
            if (saveDb(next)) {
              state.openWeaponId = null;
              state.editing = false;
              state.subView = "weapons";
              toast('arma "' + w.name + '" eliminata (；ω；)', "info");
              render();
            }
          },
        });
      } else if (btn.dataset.a === "addChar") {
        openAddCharModal();
      } else if (btn.dataset.a === "addWeapon") {
        openAddWeaponModal();
      } else if (btn.dataset.a === "import") {
        root.querySelector("#gtImportInput")?.click();
      } else if (btn.dataset.a === "export") {
        const blob = new Blob([JSON.stringify(Object.assign({}, db, typeof window.gtExportExtra === "function" ? window.gtExportExtra() : {}), null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = EXPORT_PREFIX + new Date().toISOString().slice(0, 10) + ".json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast("backup json esportato (＾▽＾)", "success");
      } else if (btn.dataset.a === "clearFilter") {
        state.search = "";
        state.filter = "all";
        render();
      } else if (btn.dataset.a === "clearWpnSearch") {
        state.weaponQuery = "";
        render();
      } else if (btn.dataset.a === "backChars") {
        state.openCharId = null;
        state.editing = false;
        state.subView = "characters";
        render();
      } else if (btn.dataset.a === "backWpns") {
        state.openWeaponId = null;
        state.editing = false;
        state.subView = "weapons";
        render();
      } else if (btn.dataset.a === "edit") {
        state.editing = true;
        render();
      } else if (btn.dataset.a === "doneEdit") {
        state.editing = false;
        render();
      } else if (btn.dataset.a === "unequip") {
        const next = cloneDb();
        const target = next.chars.find((x) => x.id === state.openCharId);
        if (target) target.weapon = "";
        if (saveDb(next)) render();
      } else if (btn.dataset.a === "delChar") {
        const c = getChar();
        if (!c) return;
        openConfirm({
          title: "elimina personaggio",
          message: 'vuoi eliminare "' + (c.name || "questo personaggio") + '"? le armi salvate resteranno nell’archivio (；ω；)',
          confirmLabel: "elimina",
          danger: true,
          onConfirm: () => {
            const next = cloneDb();
            next.chars = next.chars.filter((x) => x.id !== c.id);
            if (saveDb(next)) {
              state.openCharId = null;
              state.editing = false;
              state.subView = "characters";
              toast((c.name || "personaggio") + " eliminato (；ω；)", "info");
              render();
            }
          },
        });
      }
    });

    const handleFieldEdit = (e) => {
      const el = e.target;
      if (!el || !el.dataset) return;
      if (el.dataset.k) {
        const key = el.dataset.k;
        const val = el.type === "checkbox" ? el.checked : el.value;
        const next = cloneDb();
        const target = next.chars.find((x) => x.id === state.openCharId);
        if (!target) return;
        if (key.startsWith("w.")) {
          const w = next.weapons.find((x) => x.id === target.weapon);
          if (w) w[key.slice(2)] = val;
        } else {
          setByPath(target, key, val);
        }
        if (saveDb(next)) {
          if (el.type === "checkbox" && key.endsWith(".ok")) {
            const slot = key.split(".")[1];
            const card = root.querySelector('[data-art-card="' + slot + '"]');
            if (card) card.classList.toggle("is-ok", Boolean(val));
          }
          refreshCharLive(root, target);
        }
      } else if (el.dataset.wk) {
        const [wid, field] = el.dataset.wk.split(".");
        const next = cloneDb();
        const w = next.weapons.find((x) => x.id === wid);
        if (!w) return;
        w[field] = el.value;
        if (saveDb(next)) {
          const p = progress(w.lv, w.lvT);
          updateBarDom(root, "wpn.lv", p.pct, p.done, leftText(p));
        }
      } else if (el.dataset.assignChar) {
        const cid = el.dataset.assignChar;
        const wid = state.openWeaponId;
        if (!wid) return;
        const next = cloneDb();
        const target = next.chars.find((x) => x.id === cid);
        if (!target) return;
        target.weapon = el.checked ? wid : target.weapon === wid ? "" : target.weapon;
        if (saveDb(next)) render();
      }
    };

    root.addEventListener("input", (e) => {
      if (e.target && e.target.type !== "checkbox") handleFieldEdit(e);
    });
    root.addEventListener("change", (e) => {
      if (e.target && e.target.type === "checkbox") handleFieldEdit(e);
    });

    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && modalHost().innerHTML) closeModal();
    });
  };

  const injectStyles = () => {
    if (document.getElementById("gt-styles") || document.querySelector("link[data-gt-css]")) return;
    if (!EMBEDDED_CSS) return;
    const style = document.createElement("style");
    style.id = "gt-styles";
    style.textContent = EMBEDDED_CSS;
    document.head.appendChild(style);
  };

  const boot = () => {
    injectStyles();
    const standalone = document.getElementById("gt-standalone-mount");
    if (standalone) {
      root = document.createElement("div");
      root.id = "gtRoot";
      root.className = "gt-root";
      standalone.appendChild(root);
      attachDelegatedEvents();
      render();
      window.syncGenshinTheme = () => syncTheme(root);
      window.resetGenshinTracker = () => {
        state.subView = "characters";
        state.openCharId = null;
        state.openWeaponId = null;
        state.editing = false;
        render();
      };
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
