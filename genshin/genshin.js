// genshin.js — Genshin Tracker (tutto manuale, salvato in localStorage, zero dipendenze).
// Caricare in fondo a index.html dopo star-features.js (o nella pagina standalone).
(() => {
  "use strict";
  if (window.__MORI_GENSHIN_TRACKER__) return;
  window.__MORI_GENSHIN_TRACKER__ = true;

  const STORAGE_KEY = "genshin_tracker_v1";
  const EMBEDDED_CSS = "/* genshin.css — Genshin Tracker (usa esclusivamente le variabili colore del sito) */\n\n.gt-root,\n.gt-modal,\n.gt-toast {\n  --gt-c1: var(--pink, #a98bec);\n  --gt-c2: var(--green, #22b3a0);\n  --gt-c1-ink: #1f1836;\n  --gt-c2-ink: #122925;\n  --gt-c1-soft: rgba(169, 139, 236, 0.16);\n  --gt-c2-soft: rgba(34, 179, 160, 0.15);\n  --gt-c1-mid: rgba(169, 139, 236, 0.34);\n  --gt-c2-mid: rgba(34, 179, 160, 0.3);\n  --gt-border: var(--border-dark, #3b2f63);\n  --gt-ink: var(--ink, #2a2147);\n  --gt-muted: #5d5580;\n  --gt-panel: var(--panel-bg, #eceee9);\n  --gt-surface: #f5f6f3;\n  --gt-well: #e2e5df;\n  --gt-frame: rgba(169, 139, 236, 0.22);\n  --gt-danger: #9e2240;\n  --gt-danger-soft: rgba(158, 34, 64, 0.1);\n  --gt-font-display: var(--font-title, \"Space Mono\", ui-monospace, SFMono-Regular, monospace);\n  --gt-font-body: var(--font-body, \"JetBrains Mono\", ui-monospace, SFMono-Regular, monospace);\n\n  box-sizing: border-box;\n  font-family: var(--gt-font-body);\n  color: var(--gt-ink);\n  line-height: 1.45;\n}\n\n.gt-root *,\n.gt-root *::before,\n.gt-root *::after,\n.gt-modal *,\n.gt-modal *::before,\n.gt-modal *::after,\n.gt-toast *,\n.gt-toast *::before,\n.gt-toast *::after {\n  box-sizing: border-box;\n}\n\n#tab-genshin {\n  display: none;\n}\n\n#tab-genshin.active {\n  display: block;\n}\n\n.gt-hidden {\n  display: none !important;\n}\n\n.gt-sr-only {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n  padding: 0;\n  margin: -1px;\n  overflow: hidden;\n  clip: rect(0, 0, 0, 0);\n  white-space: nowrap;\n  border: 0;\n}\n\n.gt-root h1,\n.gt-root h2,\n.gt-root h3,\n.gt-root h4,\n.gt-root button,\n.gt-root label,\n.gt-modal h3,\n.gt-modal h4,\n.gt-modal button,\n.gt-modal label {\n  font-family: var(--gt-font-display);\n}\n\n.gt-root :focus-visible,\n.gt-modal :focus-visible,\n.gt-toast :focus-visible {\n  outline: 3px solid var(--gt-c2);\n  outline-offset: 2px;\n}\n\n/* Pulsanti */\n.gt-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  min-height: 40px;\n  padding: 7px 14px;\n  font-family: var(--gt-font-display);\n  font-weight: 700;\n  font-size: 13px;\n  line-height: 1;\n  white-space: nowrap;\n  flex-shrink: 0;\n  border: 2px solid var(--gt-border);\n  border-radius: 6px;\n  background: var(--gt-well);\n  color: var(--gt-ink);\n  box-shadow: inset 1px 1px 0 rgba(255, 255, 255, 0.72), 2px 2px 0 var(--gt-border);\n  cursor: pointer;\n  transition: transform 120ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 120ms cubic-bezier(0.16, 1, 0.3, 1), filter 120ms ease;\n}\n\n.gt-btn:hover:not(:disabled) {\n  filter: brightness(0.97);\n}\n\n.gt-btn:active:not(:disabled) {\n  transform: translate(1px, 1px);\n  box-shadow: inset 1px 1px 0 rgba(255, 255, 255, 0.4);\n}\n\n.gt-btn:disabled {\n  opacity: 0.52;\n  cursor: not-allowed;\n}\n\n.gt-btn-primary {\n  background: var(--gt-c1);\n  color: var(--gt-c1-ink);\n}\n\n.gt-btn-secondary {\n  background: var(--gt-c2);\n  color: var(--gt-c2-ink);\n}\n\n.gt-btn-danger {\n  background: var(--gt-surface);\n  color: var(--gt-danger);\n}\n\n.gt-btn-danger:hover:not(:disabled) {\n  background: var(--gt-danger-soft);\n}\n\n.gt-btn-sm {\n  min-height: 36px;\n  padding: 6px 10px;\n  font-size: 12px;\n}\n\n/* Input */\n.gt-input {\n  width: 100%;\n  min-width: 0;\n  min-height: 40px;\n  padding: 7px 10px;\n  font-family: var(--gt-font-body);\n  font-size: 14px;\n  color: var(--gt-ink);\n  background: #ffffff;\n  border: 2px solid var(--gt-border);\n  border-radius: 6px;\n  transition: box-shadow 140ms ease;\n}\n\n.gt-input:focus {\n  outline: none;\n  box-shadow: 0 0 0 3px var(--gt-c1-mid);\n}\n\n.gt-input::placeholder {\n  color: var(--gt-muted);\n  opacity: 0.78;\n}\n\n.gt-input-sm {\n  min-height: 36px;\n  padding: 5px 8px;\n  font-size: 13px;\n}\n\n.gt-input-num {\n  font-variant-numeric: tabular-nums;\n}\n\n.gt-textarea {\n  min-height: 64px;\n  resize: vertical;\n  line-height: 1.4;\n}\n\n.gt-checkbox {\n  width: 18px;\n  height: 18px;\n  accent-color: var(--gt-c2);\n  cursor: pointer;\n  flex-shrink: 0;\n}\n\n/* Header e segment control */\n.gt-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: flex-end;\n  justify-content: space-between;\n  gap: 14px;\n  padding-bottom: 18px;\n  margin-bottom: 22px;\n  border-bottom: 2px solid rgba(59, 47, 99, 0.2);\n}\n\n.gt-head-left {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.gt-title {\n  margin: 0;\n  font-size: clamp(22px, 3vw, 28px);\n  font-weight: 700;\n  letter-spacing: -0.02em;\n  color: var(--gt-ink);\n}\n\n.gt-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n}\n\n.gt-segment {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  padding: 3px;\n  background: var(--gt-well);\n  border: 2px solid var(--gt-border);\n  border-radius: 7px;\n  width: fit-content;\n}\n\n.gt-segment-btn {\n  min-height: 34px;\n  padding: 4px 12px;\n  font-family: var(--gt-font-display);\n  font-weight: 700;\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n  color: var(--gt-muted);\n  background: transparent;\n  border: 0;\n  border-radius: 4px;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: background-color 140ms ease, color 140ms ease;\n}\n\n.gt-segment-btn:hover {\n  color: var(--gt-ink);\n}\n\n.gt-segment-btn[aria-pressed=\"true\"] {\n  background: var(--gt-c1);\n  color: var(--gt-c1-ink);\n  box-shadow: 0 0 0 1.5px var(--gt-border);\n}\n\n/* Toolbar galleria */\n.gt-toolbar {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  margin-bottom: 18px;\n}\n\n.gt-toolbar-left {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 10px;\n  flex: 1 1 280px;\n}\n\n.gt-search-wrap {\n  position: relative;\n  width: 100%;\n  max-width: 300px;\n}\n\n.gt-search-wrap .gt-input {\n  padding-left: 32px;\n}\n\n.gt-search-icon {\n  position: absolute;\n  left: 10px;\n  top: 50%;\n  transform: translateY(-50%);\n  width: 15px;\n  height: 15px;\n  color: var(--gt-muted);\n  pointer-events: none;\n}\n\n.gt-meta-line {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n  color: var(--gt-muted);\n}\n\n/* Card & Cornice immagine */\n.gt-card {\n  background: var(--gt-surface);\n  border: 2px solid var(--gt-border);\n  border-radius: 8px;\n  box-shadow: 2px 2px 0 var(--gt-border);\n}\n\n.gt-card-btn {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  width: 100%;\n  padding: 14px;\n  text-align: left;\n  color: var(--gt-ink);\n  cursor: pointer;\n  transition: transform 160ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 160ms cubic-bezier(0.16, 1, 0.3, 1);\n}\n\n.gt-card-btn:hover {\n  transform: translate(-1px, -1px);\n  box-shadow: 3px 3px 0 var(--gt-border);\n}\n\n.gt-card-btn:active {\n  transform: translate(1px, 1px);\n  box-shadow: 1px 1px 0 var(--gt-border);\n}\n\n.gt-art-frame {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  overflow: hidden;\n  background-color: var(--gt-frame);\n  background-image:\n    linear-gradient(45deg, rgba(59, 47, 99, 0.04) 25%, transparent 25%),\n    linear-gradient(-45deg, rgba(59, 47, 99, 0.04) 25%, transparent 25%),\n    linear-gradient(45deg, transparent 75%, rgba(59, 47, 99, 0.04) 75%),\n    linear-gradient(-45deg, transparent 75%, rgba(59, 47, 99, 0.04) 75%);\n  background-size: 16px 16px;\n  background-position: 0 0, 0 8px, 8px -8px, -8px 0;\n  border: 2px solid var(--gt-border);\n  border-radius: 8px;\n}\n\n.gt-art-frame img {\n  display: block;\n  object-fit: contain;\n}\n\n.gt-frame-card {\n  height: 210px;\n  width: 100%;\n  padding: 8px;\n}\n\n.gt-frame-card img {\n  max-width: 100%;\n  max-height: 100%;\n}\n\n.gt-frame-full {\n  min-height: 280px;\n  padding: 12px;\n}\n\n.gt-frame-full img {\n  width: 100%;\n  max-height: 70vh;\n}\n\n.gt-frame-weapon {\n  height: 170px;\n  padding: 10px;\n}\n\n.gt-frame-weapon img {\n  max-width: 100%;\n  max-height: 100%;\n}\n\n.gt-frame-artifact {\n  height: 92px;\n  padding: 8px;\n}\n\n.gt-frame-artifact img {\n  max-width: 100%;\n  max-height: 100%;\n}\n\n.gt-frame-empty {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  padding: 8px;\n  text-align: center;\n  font-family: var(--gt-font-display);\n  font-size: 12px;\n  color: var(--gt-muted);\n}\n\n/* Griglia galleria */\n.gt-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(215px, 1fr));\n  gap: 16px;\n}\n\n.gt-card-info {\n  min-width: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.gt-card-top {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.gt-card-name {\n  margin: 0;\n  font-size: 14px;\n  font-weight: 700;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.gt-card-pct {\n  font-family: var(--gt-font-display);\n  font-size: 12px;\n  font-weight: 700;\n  font-variant-numeric: tabular-nums;\n  flex-shrink: 0;\n}\n\n.gt-card-sub {\n  margin: 0;\n  font-size: 12px;\n  color: var(--gt-muted);\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n/* Stato vuoto */\n.gt-empty {\n  padding: 28px 8px;\n}\n\n.gt-empty-hero {\n  max-width: 540px;\n  margin: 0 auto;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  text-align: center;\n  gap: 12px;\n}\n\n.gt-empty-hero h2 {\n  margin: 6px 0 0;\n  font-size: 20px;\n  font-weight: 700;\n  text-wrap: balance;\n}\n\n.gt-empty-hero p {\n  margin: 0;\n  font-size: 13px;\n  color: var(--gt-muted);\n}\n\n.gt-empty-actions {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: center;\n  gap: 10px;\n  margin-top: 8px;\n}\n\n.gt-empty-pillars {\n  max-width: 760px;\n  margin: 28px auto 0;\n  padding-top: 20px;\n  border-top: 2px solid rgba(59, 47, 99, 0.2);\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));\n  gap: 16px;\n}\n\n.gt-empty-pillars strong {\n  display: block;\n  font-family: var(--gt-font-display);\n  font-size: 12px;\n  margin-bottom: 4px;\n}\n\n.gt-empty-pillars p {\n  margin: 0;\n  font-size: 12px;\n  color: var(--gt-muted);\n}\n\n.gt-dashed-box {\n  padding: 24px 16px;\n  text-align: center;\n  font-size: 12px;\n  color: var(--gt-muted);\n  border: 2px dashed rgba(59, 47, 99, 0.4);\n  border-radius: 8px;\n  background: rgba(245, 246, 243, 0.6);\n}\n\n/* Dettaglio personaggio */\n.gt-detail-bar {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  padding-bottom: 14px;\n  margin-bottom: 22px;\n  border-bottom: 2px solid rgba(59, 47, 99, 0.2);\n}\n\n.gt-detail-bar-left {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n\n.gt-hint {\n  font-size: 12px;\n  color: var(--gt-muted);\n}\n\n.gt-detail-cols {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  gap: 28px;\n  align-items: start;\n}\n\n@media (min-width: 900px) {\n  .gt-detail-cols {\n    grid-template-columns: minmax(280px, 380px) minmax(0, 1fr);\n  }\n  .gt-sticky-col {\n    position: sticky;\n    top: 20px;\n  }\n  .gt-frame-full {\n    min-height: 400px;\n  }\n}\n\n.gt-col-stack {\n  display: flex;\n  flex-direction: column;\n  gap: 26px;\n  min-width: 0;\n}\n\n.gt-section {\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  padding-top: 22px;\n  border-top: 2px solid rgba(59, 47, 99, 0.2);\n}\n\n.gt-section-first {\n  padding-top: 0;\n  border-top: 0;\n}\n\n.gt-section-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.gt-section-head h3 {\n  margin: 0;\n  font-size: 16px;\n  font-weight: 700;\n}\n\n.gt-field {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  font-size: 12px;\n  font-weight: 700;\n  color: var(--gt-ink);\n  min-width: 0;\n}\n\n.gt-field-err {\n  font-family: var(--gt-font-body);\n  font-size: 12px;\n  font-weight: 400;\n  color: var(--gt-danger);\n}\n\n/* Righe livello & talenti */\n.gt-level-row {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding-bottom: 14px;\n  border-bottom: 1px solid rgba(59, 47, 99, 0.16);\n}\n\n.gt-level-row:last-child {\n  padding-bottom: 0;\n  border-bottom: 0;\n}\n\n.gt-level-top {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n}\n\n.gt-level-label {\n  font-family: var(--gt-font-display);\n  font-size: 13px;\n  font-weight: 700;\n}\n\n.gt-level-pair {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n}\n\n.gt-level-pair label {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  font-size: 12px;\n  color: var(--gt-muted);\n}\n\n.gt-level-pair .gt-input {\n  width: 72px;\n  text-align: center;\n}\n\n/* Barre a strisce nei colori primari del sito */\n.gt-bar {\n  --pct: 0%;\n  position: relative;\n  padding-top: 36px;\n}\n\n.gt-bar-compact {\n  --pct: 0%;\n  position: relative;\n  padding-top: 0;\n}\n\n.gt-bar-pin {\n  position: absolute;\n  top: 0;\n  left: clamp(20px, var(--pct), calc(100% - 20px));\n  transform: translateX(-50%);\n  min-width: 38px;\n  height: 26px;\n  padding: 0 6px;\n  border-radius: 6px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  font-family: var(--gt-font-display);\n  font-weight: 700;\n  font-size: 11px;\n  font-variant-numeric: tabular-nums;\n  background: var(--gt-c1);\n  color: var(--gt-c1-ink);\n  border: 2px solid var(--gt-border);\n  box-shadow: 1px 1px 0 var(--gt-border);\n  transition: left 200ms cubic-bezier(0.16, 1, 0.3, 1);\n  pointer-events: none;\n}\n\n.gt-bar-pin::after {\n  content: \"\";\n  position: absolute;\n  top: 100%;\n  left: 50%;\n  transform: translateX(-50%);\n  border-left: 5px solid transparent;\n  border-right: 5px solid transparent;\n  border-top: 6px solid var(--gt-border);\n}\n\n.gt-bar-pin[data-done=\"true\"] {\n  background: var(--gt-c2);\n  color: var(--gt-c2-ink);\n}\n\n.gt-bar-track {\n  position: relative;\n  height: 16px;\n  border-radius: 7px;\n  border: 2px solid var(--gt-border);\n  background: var(--gt-well);\n  overflow: hidden;\n  box-shadow: inset 0 1px 2px rgba(42, 33, 71, 0.14);\n}\n\n.gt-bar-compact .gt-bar-track {\n  height: 10px;\n  border-radius: 5px;\n  border-width: 1.5px;\n}\n\n.gt-bar-fill {\n  position: absolute;\n  inset: 0;\n  background-image:\n    repeating-linear-gradient(\n      115deg,\n      rgba(255, 255, 255, 0.36) 0 7px,\n      transparent 7px 14px\n    ),\n    linear-gradient(90deg, var(--gt-c2) 0%, var(--gt-c1) 100%);\n  clip-path: inset(0 calc(100% - var(--pct)) 0 0);\n  transition: clip-path 200ms cubic-bezier(0.16, 1, 0.3, 1);\n}\n\n.gt-bar-fill[data-done=\"true\"] {\n  background-image:\n    repeating-linear-gradient(\n      115deg,\n      rgba(255, 255, 255, 0.38) 0 7px,\n      transparent 7px 14px\n    ),\n    linear-gradient(90deg, var(--gt-c2) 0%, var(--gt-c2) 100%);\n}\n\n.gt-bar-text {\n  display: block;\n  margin-top: 5px;\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n  color: var(--gt-muted);\n}\n\n.gt-bar-text[data-done=\"true\"] {\n  font-weight: 700;\n  color: var(--gt-ink);\n}\n\n/* Selettore immagine */\n.gt-picker {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.gt-picker-controls {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n\n.gt-picker-controls .gt-input {\n  flex: 1 1 120px;\n}\n\n.gt-picker-btns {\n  display: flex;\n  gap: 6px;\n}\n\n.gt-picker-compact .gt-picker-controls {\n  flex-direction: column;\n}\n\n.gt-picker-compact .gt-picker-btns .gt-btn:first-child {\n  flex: 1;\n}\n\n/* Griglia stats */\n.gt-stats-grid {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 10px;\n}\n\n@media (min-width: 640px) {\n  .gt-stats-grid {\n    grid-template-columns: repeat(4, minmax(0, 1fr));\n  }\n}\n\n/* Arma */\n.gt-weapon-search {\n  position: relative;\n}\n\n.gt-weapon-search .gt-input {\n  padding-left: 32px;\n}\n\n.gt-dropdown {\n  position: absolute;\n  left: 0;\n  right: 0;\n  top: calc(100% + 6px);\n  z-index: 30;\n  max-height: 240px;\n  overflow-y: auto;\n  padding: 6px;\n  background: var(--gt-surface);\n  border: 2px solid var(--gt-border);\n  border-radius: 8px;\n  box-shadow: 3px 3px 0 var(--gt-border);\n}\n\n.gt-drop-item {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  width: 100%;\n  min-height: 42px;\n  padding: 6px 10px;\n  border: 0;\n  border-radius: 5px;\n  background: transparent;\n  color: var(--gt-ink);\n  text-align: left;\n  cursor: pointer;\n}\n\n.gt-drop-item:hover {\n  background: var(--gt-well);\n}\n\n.gt-drop-item.is-active {\n  background: var(--gt-c1-soft);\n}\n\n.gt-drop-item.is-create {\n  margin-top: 4px;\n  background: var(--gt-c2-soft);\n  font-weight: 700;\n  font-size: 12px;\n}\n\n.gt-drop-item.is-create:hover {\n  background: var(--gt-c2-mid);\n}\n\n.gt-drop-thumb {\n  width: 32px;\n  height: 32px;\n  flex-shrink: 0;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  overflow: hidden;\n  border: 1px solid var(--gt-border);\n  border-radius: 4px;\n  background: var(--gt-frame);\n  font-size: 11px;\n  font-weight: 700;\n  color: var(--gt-muted);\n}\n\n.gt-drop-thumb img {\n  max-width: 100%;\n  max-height: 100%;\n  object-fit: contain;\n}\n\n.gt-drop-main {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  min-width: 0;\n}\n\n.gt-drop-text {\n  min-width: 0;\n}\n\n.gt-drop-text strong {\n  display: block;\n  font-size: 12px;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.gt-drop-text small {\n  display: block;\n  font-family: var(--gt-font-body);\n  font-size: 11px;\n  color: var(--gt-muted);\n  font-variant-numeric: tabular-nums;\n}\n\n.gt-weapon-card {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  gap: 16px;\n  padding: 16px;\n}\n\n@media (min-width: 580px) {\n  .gt-weapon-card {\n    grid-template-columns: 180px minmax(0, 1fr);\n  }\n}\n\n.gt-weapon-body {\n  display: flex;\n  flex-direction: column;\n  justify-content: space-between;\n  gap: 12px;\n  min-width: 0;\n}\n\n.gt-two-col {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 10px;\n}\n\n.gt-weapon-foot {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n/* Archivio armi */\n.gt-weapons-grid {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  gap: 16px;\n}\n\n@media (min-width: 880px) {\n  .gt-weapons-grid {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n}\n\n.gt-add-weapon-form {\n  display: flex;\n  gap: 8px;\n  width: 100%;\n  max-width: 420px;\n}\n\n/* Artefatti */\n.gt-arts-grid {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr);\n  gap: 14px;\n}\n\n@media (min-width: 680px) {\n  .gt-arts-grid {\n    grid-template-columns: repeat(3, minmax(0, 1fr));\n  }\n}\n\n.gt-art-card {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  padding: 14px;\n  transition: background-color 140ms ease;\n}\n\n.gt-art-card.is-ok {\n  background: var(--gt-c2-soft);\n}\n\n.gt-art-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding-bottom: 8px;\n  border-bottom: 1px solid rgba(59, 47, 99, 0.2);\n}\n\n.gt-art-head h4 {\n  margin: 0;\n  font-size: 13px;\n  font-weight: 700;\n}\n\n.gt-check-label {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  min-height: 32px;\n  font-size: 12px;\n  font-weight: 700;\n  cursor: pointer;\n}\n\n/* Modali */\n.gt-modal {\n  position: fixed;\n  inset: 0;\n  z-index: 9990;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 16px;\n  background: rgba(25, 15, 50, 0.65);\n}\n\n.gt-modal-box {\n  width: 100%;\n  max-width: 620px;\n  max-height: 92dvh;\n  display: flex;\n  flex-direction: column;\n  overflow: hidden;\n  background: var(--gt-panel);\n  border: 2px solid var(--gt-border);\n  border-radius: 10px;\n  box-shadow: inset 1px 1px 0 rgba(255, 255, 255, 0.65), 4px 4px 0 var(--gt-border);\n}\n\n.gt-modal-box.gt-modal-sm {\n  max-width: 440px;\n}\n\n.gt-modal-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  padding: 10px 16px;\n  background: var(--gt-border);\n  color: #ffffff;\n}\n\n.gt-modal-head h3 {\n  margin: 0;\n  font-size: 14px;\n  font-weight: 700;\n}\n\n.gt-modal-close {\n  width: 32px;\n  height: 32px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  border: 1px solid rgba(255, 255, 255, 0.65);\n  border-radius: 5px;\n  background: transparent;\n  color: #ffffff;\n  font-size: 14px;\n  cursor: pointer;\n}\n\n.gt-modal-close:hover {\n  background: rgba(255, 255, 255, 0.16);\n}\n\n.gt-modal-body {\n  padding: 18px;\n  overflow-y: auto;\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n}\n\n.gt-modal-foot {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: flex-end;\n  gap: 10px;\n  padding: 12px 18px;\n  background: var(--gt-well);\n  border-top: 2px solid var(--gt-border);\n}\n\n.gt-collapse-btn {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  width: 100%;\n  min-height: 38px;\n  padding: 4px 0;\n  border: 0;\n  border-top: 2px solid rgba(59, 47, 99, 0.2);\n  background: transparent;\n  font-size: 12px;\n  font-weight: 700;\n  color: var(--gt-ink);\n  text-align: left;\n  cursor: pointer;\n}\n\n.gt-talents-mini {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));\n  gap: 10px;\n}\n\n.gt-mini-pair {\n  display: flex;\n  align-items: center;\n  gap: 5px;\n}\n\n.gt-mini-pair .gt-input {\n  text-align: center;\n}\n\n/* Toast */\n.gt-toast {\n  position: fixed;\n  right: 16px;\n  bottom: 16px;\n  left: 16px;\n  max-width: 420px;\n  margin: 0 auto;\n  z-index: 9995;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  padding: 10px 14px;\n  background: var(--gt-panel);\n  border: 2px solid var(--gt-border);\n  border-radius: 8px;\n  box-shadow: 3px 3px 0 var(--gt-border);\n  font-size: 13px;\n}\n\n@media (min-width: 600px) {\n  .gt-toast {\n    left: auto;\n    right: 24px;\n    bottom: 24px;\n    margin: 0;\n  }\n}\n\n.gt-toast-badge {\n  width: 24px;\n  height: 24px;\n  border-radius: 5px;\n  border: 2px solid var(--gt-border);\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  font-family: var(--gt-font-display);\n  font-weight: 700;\n  font-size: 12px;\n  flex-shrink: 0;\n  background: var(--gt-c1);\n  color: var(--gt-c1-ink);\n}\n\n.gt-toast[data-tone=\"success\"] .gt-toast-badge {\n  background: var(--gt-c2);\n  color: var(--gt-c2-ink);\n}\n\n.gt-toast[data-tone=\"error\"] .gt-toast-badge {\n  background: var(--gt-danger);\n  color: #ffffff;\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .gt-root *,\n  .gt-modal *,\n  .gt-toast * {\n    transition-duration: 0.01ms !important;\n  }\n}\n";

  const STATS = [
    { key: "hp", label: "PV", short: "PV", placeholder: "es. 38500" },
    { key: "atk", label: "ATK", short: "ATK", placeholder: "es. 1920" },
    { key: "def", label: "DEF", short: "DEF", placeholder: "es. 780" },
    { key: "em", label: "Maestria Elementale", short: "ME", placeholder: "es. 120" },
    { key: "cr", label: "Tasso Crit (%)", short: "TC %", placeholder: "es. 72.5" },
    { key: "cd", label: "Danno Crit (%)", short: "DC %", placeholder: "es. 185.0" },
    { key: "er", label: "Ricarica Energia (%)", short: "RE %", placeholder: "es. 145.0" },
    { key: "dmg", label: "Bonus Elementale (%)", short: "BE %", placeholder: "es. 46.6" },
  ];

  const TALENTS = [
    { key: "na", targetKey: "naT", label: "Attacco normale (NA)", short: "NA", max: 15 },
    { key: "sk", targetKey: "skT", label: "Skill", short: "SK", max: 15 },
    { key: "bu", targetKey: "buT", label: "Burst", short: "BU", max: 15 },
  ];

  const SLOTS = [
    { key: "sands", label: "Clessidra", okLabel: "Ottenuta", placeholder: "es. ATK %, PV %, RE %, ME" },
    { key: "goblet", label: "Calice", okLabel: "Ottenuto", placeholder: "es. Bonus Elementale %, ATK %" },
    { key: "circlet", label: "Corona", okLabel: "Ottenuta", placeholder: "es. Tasso Crit %, Danno Crit %" },
  ];

  const SEARCH_SVG =
    '<svg class="gt-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>';

  const STAR_EMPTY_SVG =
    '<svg width="70" height="70" viewBox="0 0 72 72" fill="none" aria-hidden="true"><rect x="6" y="6" width="60" height="60" rx="10" fill="var(--gt-surface)" stroke="var(--gt-border)" stroke-width="2.5"/><path d="M36 14L42.2 29.8L58 36L42.2 42.2L36 58L29.8 42.2L14 36L29.8 29.8L36 14Z" fill="var(--gt-c1)" stroke="var(--gt-border)" stroke-width="2.2"/><circle cx="36" cy="36" r="5.5" fill="var(--gt-c2)" stroke="var(--gt-border)" stroke-width="2"/></svg>';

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
      const n = Number(t);
      return Number.isFinite(n) ? n : fallback;
    }
    return fallback;
  };

  const numeric = (v) => {
    if (typeof v === "number") return Number.isFinite(v) ? Math.max(0, v) : 0;
    if (typeof v === "string" && v.trim() !== "") {
      const n = Number(v.trim());
      return Number.isFinite(n) ? Math.max(0, n) : 0;
    }
    return 0;
  };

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
      const stats = {};
      const rs = c.stats && typeof c.stats === "object" ? c.stats : {};
      for (const s of STATS) {
        const val = rs[s.key];
        if (typeof val === "number" && Number.isFinite(val)) stats[s.key] = val;
        else if (typeof val === "string" && val.trim() !== "") stats[s.key] = val.trim();
      }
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
        stats,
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
    openId: null,
    search: "",
    filter: "all", // "all" | "active" | "done"
    weaponQuery: "",
  };

  const saveDb = (next) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      db = next;
      return true;
    } catch {
      toast("Spazio locale pieno: usa immagini più leggere o un URL esterno.", "error");
      return false;
    }
  };

  const cloneDb = () => JSON.parse(JSON.stringify(db));

  const getChar = () => db.chars.find((c) => c.id === state.openId) || null;
  const getWeapon = (id) => db.weapons.find((w) => w.id === id) || null;
  const getWeaponOwners = (wid) =>
    db.chars.filter((c) => c.weapon === wid).map((c) => c.name || "Senza nome");

  const progress = (cur, tgt) => {
    const a = numeric(cur);
    const b = numeric(tgt);
    if (b <= 0) return { a, b: 0, pct: 0, left: 0, done: false };
    const pct = Math.min(100, Math.round((a / b) * 100));
    const left = Math.max(0, b - a);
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
    const pct = Math.round(parts.reduce((acc, v) => acc + v, 0) / parts.length);
    return { pct, done: pct >= 100, okArts, hasWeapon: Boolean(w) };
  };

  const leftText = (p) => {
    if (p.b <= 0) return "imposta un obiettivo";
    if (p.left <= 0) return p.a + " / " + p.b + " · completato";
    if (p.left === 1) return p.a + " / " + p.b + " · manca 1 livello";
    return p.a + " / " + p.b + " · mancano " + p.left + " livelli";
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
      el.style.setProperty("--gt-frame", rgba(rgb1, 0.22));
    }
  };

  const shrinkFile = async (file, maxDim) => {
    if (!file || !file.type.startsWith("image/")) throw new Error("Seleziona un file immagine valido.");
    let w = 0, h = 0, src = null, close = null;
    if (typeof createImageBitmap === "function") {
      const bmp = await createImageBitmap(file);
      w = bmp.width; h = bmp.height; src = bmp; close = () => bmp.close();
    } else {
      const url = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(String(r.result || ""));
        r.onerror = () => rej(new Error("Impossibile leggere il file."));
        r.readAsDataURL(file);
      });
      const img = await new Promise((res, rej) => {
        const i = new Image();
        i.onload = () => res(i);
        i.onerror = () => rej(new Error("Formato immagine non supportato."));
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
      '</span></div><button type="button" class="gt-btn gt-btn-sm" data-dismiss-toast aria-label="Chiudi avviso">✕</button>';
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

  const openConfirm = ({ title, message, confirmLabel = "Conferma", danger = false, onConfirm }) => {
    const host = modalHost();
    host.innerHTML =
      '<div class="gt-modal" role="dialog" aria-modal="true" aria-labelledby="gtConfirmTitle">' +
      '<div class="gt-modal-box gt-modal-sm">' +
      '<div class="gt-modal-head"><h3 id="gtConfirmTitle">' + esc(title) + '</h3>' +
      '<button type="button" class="gt-modal-close" data-mc aria-label="Chiudi">✕</button></div>' +
      '<div class="gt-modal-body"><p style="margin:0;font-size:14px">' + esc(message) + "</p></div>" +
      '<div class="gt-modal-foot">' +
      '<button type="button" class="gt-btn" data-mc>Annulla</button>' +
      '<button type="button" class="gt-btn ' + (danger ? "gt-btn-danger" : "gt-btn-primary") + '" data-mok>' +
      esc(confirmLabel) + "</button></div></div></div>";
    syncTheme(document.getElementById("gtRoot"));
    const backdrop = host.firstElementChild;
    backdrop.addEventListener("click", (e) => { if (e.target === backdrop) closeModal(); });
    host.querySelectorAll("[data-mc]").forEach((b) => (b.onclick = closeModal));
    host.querySelector("[data-mok]").onclick = () => { closeModal(); onConfirm(); };
  };

  const openAddModal = () => {
    const host = modalHost();
    const draft = newChar("");
    let newWeaponName = "";
    let showAdv = false;

    const draw = () => {
      host.innerHTML =
        '<div class="gt-modal" role="dialog" aria-modal="true" aria-labelledby="gtAddTitle">' +
        '<div class="gt-modal-box">' +
        '<div class="gt-modal-head"><h3 id="gtAddTitle">Nuovo personaggio</h3>' +
        '<button type="button" class="gt-modal-close" data-mc aria-label="Chiudi">✕</button></div>' +
        '<form id="gtAddForm" style="display:flex;flex-direction:column;min-height:0;flex:1">' +
        '<div class="gt-modal-body">' +
        '<div class="gt-weapon-card" style="padding:0;border:0;box-shadow:none;background:transparent">' +
        '<div><span class="gt-field" style="margin-bottom:6px">Immagine intera</span>' +
        pickerHtml({ key: "modal.img", value: draft.img, alt: "Anteprima", variant: "weapon", placeholder: "Opzionale", maxDim: 1000 }) +
        "</div>" +
        '<div style="display:flex;flex-direction:column;gap:12px">' +
        '<label class="gt-field">Nome personaggio *<input type="text" class="gt-input" id="gtAddName" value="' + esc(draft.name) + '" placeholder="es. Furina, Kazuha, Hu Tao..."><span class="gt-field-err gt-hidden" id="gtAddErr">Inserisci il nome del personaggio.</span></label>' +
        '<div class="gt-two-col">' +
        '<label class="gt-field">Livello attuale<input type="number" min="0" max="100" class="gt-input gt-input-num" data-df="lv" value="' + esc(draft.lv) + '"></label>' +
        '<label class="gt-field">Livello obiettivo<input type="number" min="1" max="100" class="gt-input gt-input-num" data-df="lvT" value="' + esc(draft.lvT) + '"></label>' +
        "</div>" +
        '<div class="gt-field">Arma collegata (opzionale)' +
        (db.weapons.length
          ? '<select class="gt-input gt-input-sm" id="gtAddWpnSel"><option value="">Scegli un’arma esistente...</option>' +
            db.weapons.map((w) => '<option value="' + esc(w.id) + '"' + (draft.weapon === w.id ? " selected" : "") + ">" + esc(w.name) + " (Lv " + esc(w.lv || 0) + "/" + esc(w.lvT || 0) + ")</option>").join("") +
            "</select>"
          : "") +
        '<input type="text" class="gt-input gt-input-sm" id="gtAddWpnNew" value="' + esc(newWeaponName) + '" placeholder="' +
        (db.weapons.length ? "Oppure scrivi il nome di una nuova arma..." : "Scrivi il nome di una nuova arma...") + '">' +
        "</div></div></div>" +
        '<button type="button" class="gt-collapse-btn" id="gtAddToggle" aria-expanded="' + showAdv + '"><span>Talenti, statistiche e artefatti iniziali (opzionali)</span><span>' + (showAdv ? "▲" : "▼") + "</span></button>" +
        (showAdv
          ? '<div class="gt-field" style="color:var(--gt-muted)">Talenti (attuale / obiettivo)</div>' +
            '<div class="gt-talents-mini">' +
            TALENTS.map((t) =>
              '<div class="gt-field">' + t.short + '<div class="gt-mini-pair"><input type="number" min="0" max="15" class="gt-input gt-input-sm gt-input-num" data-df="' + t.key + '" value="' + esc(draft[t.key]) + '"><span>/</span><input type="number" min="1" max="15" class="gt-input gt-input-sm gt-input-num" data-df="' + t.targetKey + '" value="' + esc(draft[t.targetKey]) + '"></div></div>'
            ).join("") +
            "</div>" +
            '<div class="gt-field" style="color:var(--gt-muted)">Statistiche</div>' +
            '<div class="gt-stats-grid">' +
            STATS.map((s) =>
              '<label class="gt-field" style="font-size:11px">' + esc(s.short) + '<input type="number" step="any" min="0" class="gt-input gt-input-sm gt-input-num" data-ds="' + s.key + '" value="' + esc(draft.stats[s.key] ?? "") + '"></label>'
            ).join("") +
            "</div>" +
            '<div class="gt-field" style="color:var(--gt-muted)">Stat principale artefatti</div>' +
            '<div class="gt-talents-mini">' +
            SLOTS.map((sl) =>
              '<label class="gt-field" style="font-size:11px">' + sl.label + '<input type="text" class="gt-input gt-input-sm" data-da="' + sl.key + '" value="' + esc(draft.arts[sl.key].main) + '" placeholder="' + esc(sl.placeholder) + '"></label>'
            ).join("") +
            "</div>"
          : "") +
        "</div>" +
        '<div class="gt-modal-foot">' +
        '<button type="button" class="gt-btn" data-mc>Annulla</button>' +
        '<button type="submit" class="gt-btn gt-btn-primary">Aggiungi personaggio</button>' +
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
      host.querySelectorAll("[data-da]").forEach((el) => { el.oninput = () => { draft.arts[el.dataset.da].main = el.value; }; });
      const sel = host.querySelector("#gtAddWpnSel");
      const wNew = host.querySelector("#gtAddWpnNew");
      if (sel) sel.onchange = () => { draft.weapon = sel.value; if (sel.value && wNew) { wNew.value = ""; newWeaponName = ""; } };
      if (wNew) wNew.oninput = () => { newWeaponName = wNew.value; if (wNew.value.trim() && sel) { sel.value = ""; draft.weapon = ""; } };
      host.querySelector("#gtAddToggle").onclick = () => { showAdv = !showAdv; draw(); };

      bindPickerEvents(host, (_key, nextVal) => { draft.img = nextVal; draw(); });

      host.querySelector("#gtAddForm").onsubmit = (e) => {
        e.preventDefault();
        const urlIn = host.querySelector("[data-picker-url]");
        if (urlIn && urlIn.value.trim() && isSafeUrl(urlIn.value.trim())) {
          draft.img = urlIn.value.trim();
        }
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
          state.openId = draft.id;
          render();
          toast(draft.name + " aggiunto alla galleria.", "success");
        }
      };
    };
    draw();
    host.querySelector("#gtAddName")?.focus();
  };

  // ---------- Pezzi UI ----------
  const barHtml = ({ pct, done, text, compact = false, id = "" }) => {
    const c = Math.max(0, Math.min(100, pct));
    const attr = id ? ' data-bar-id="' + esc(id) + '"' : "";
    if (compact) {
      return (
        '<div class="gt-bar-compact" style="--pct:' + c + '%"' + attr + ' role="progressbar" aria-valuenow="' + c + '" aria-valuemin="0" aria-valuemax="100">' +
        '<div class="gt-bar-track"><div class="gt-bar-fill" data-done="' + done + '"></div></div></div>'
      );
    }
    return (
      '<div class="gt-bar" style="--pct:' + c + '%"' + attr + ">" +
      '<div class="gt-bar-pin" data-done="' + done + '" aria-hidden="true">' + c + "%</div>" +
      '<div class="gt-bar-track" role="progressbar" aria-valuenow="' + c + '" aria-valuemin="0" aria-valuemax="100">' +
      '<div class="gt-bar-fill" data-done="' + done + '"></div></div>' +
      '<span class="gt-bar-text" data-done="' + done + '">' + (done ? "✓ " : "") + esc(text) + "</span></div>"
    );
  };

  const pickerHtml = ({ key, value, alt, variant, placeholder, maxDim }) => {
    const compact = variant === "artifact";
    const isData = typeof value === "string" && value.startsWith("data:");
    return (
      '<div class="gt-picker ' + (compact ? "gt-picker-compact" : "") + '" data-picker="' + esc(key) + '" data-maxdim="' + maxDim + '">' +
      '<div class="gt-art-frame gt-frame-' + variant + '">' +
      (value
        ? '<img src="' + esc(value) + '" alt="' + esc(alt) + '" referrerpolicy="no-referrer" data-fallback-label="' + esc(compact ? "URL non valido" : "Immagine non caricata") + '">'
        : '<div class="gt-frame-empty"><span>' + esc(placeholder) + "</span></div>") +
      "</div>" +
      '<div class="gt-picker-controls">' +
      '<input type="url" class="gt-input gt-input-sm" data-picker-url value="' + esc(isData ? "" : value) + '" placeholder="' + esc(isData ? "Immagine locale salvata (o URL)" : "Incolla URL immagine...") + '" aria-label="URL ' + esc(alt) + '">' +
      '<div class="gt-picker-btns">' +
      '<button type="button" class="gt-btn gt-btn-sm gt-btn-primary" data-picker-file-btn>' + (compact ? "File" : "Carica file") + "</button>" +
      (value ? '<button type="button" class="gt-btn gt-btn-sm gt-btn-danger" data-picker-clear aria-label="Rimuovi immagine" title="Rimuovi immagine">✕</button>' : "") +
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
          toast("Inserisci un URL valido (http/https) o carica un file.", "error");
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
          toast(err && err.message ? err.message : "Errore nel caricamento immagine.", "error");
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
      '<label>Att.<input type="number" min="0" max="' + max + '" inputmode="numeric" class="gt-input gt-input-sm gt-input-num" data-k="' + curPath + '" value="' + esc(cur) + '" aria-label="' + esc(label) + ' attuale"></label>' +
      '<span aria-hidden="true">/</span>' +
      '<label>Ob.<input type="number" min="1" max="' + max + '" inputmode="numeric" class="gt-input gt-input-sm gt-input-num" data-k="' + tgtPath + '" value="' + esc(tgt) + '" aria-label="' + esc(label) + ' obiettivo"></label>' +
      "</div></div>" +
      barHtml({ pct: p.pct, done: p.done, text: leftText(p), id: barId }) +
      "</div>"
    );
  };

  const portraitSvg = (name) => {
    const ch = (String(name || "?").trim().slice(0, 1) || "?").toUpperCase();
    return (
      '<svg width="44" height="44" viewBox="0 0 44 44" fill="none" aria-hidden="true">' +
      '<path d="M22 3L27.2 16.8L41 22L27.2 27.2L22 41L16.8 27.2L3 22L16.8 16.8L22 3Z" fill="var(--gt-surface)" stroke="var(--gt-border)" stroke-width="2"/>' +
      '<text x="22" y="26" text-anchor="middle" fill="var(--gt-ink)" font-size="13" font-weight="700" font-family="Space Mono, monospace">' + esc(ch) + "</text></svg>"
    );
  };

  // ---------- Viste ----------
  const headerHtml = () => {
    const empty = db.chars.length === 0 && db.weapons.length === 0;
    return (
      '<div class="gt-head">' +
      '<div class="gt-head-left">' +
      '<h1 class="gt-title">Genshin Tracker</h1>' +
      '<div class="gt-segment" role="group" aria-label="Vista archivio">' +
      '<button type="button" class="gt-segment-btn" data-sub="characters" aria-pressed="' + (state.subView === "characters") + '">Personaggi (' + db.chars.length + ")</button>" +
      '<button type="button" class="gt-segment-btn" data-sub="weapons" aria-pressed="' + (state.subView === "weapons") + '">Armi (' + db.weapons.length + ")</button>" +
      "</div></div>" +
      '<div class="gt-actions">' +
      '<button type="button" class="gt-btn gt-btn-sm" data-a="export"' + (empty ? " disabled" : "") + ">Esporta JSON</button>" +
      '<button type="button" class="gt-btn gt-btn-sm" data-a="import">Importa JSON</button>' +
      '<button type="button" class="gt-btn gt-btn-primary" data-a="add">+ Aggiungi personaggio</button>' +
      '<input type="file" id="gtImportInput" accept=".json,application/json" class="gt-hidden">' +
      "</div></div>"
    );
  };

  const galleryHtml = () => {
    if (db.chars.length === 0) {
      return (
        '<div class="gt-empty"><div class="gt-empty-hero">' +
        STAR_EMPTY_SVG +
        "<h2>Nessun personaggio nella galleria</h2>" +
        "<p>Aggiungi manualmente i tuoi personaggi con immagine intera (URL o file locale), obiettivi di livello e talenti, statistiche, arma e artefatti principali. Tutto resta salvato sul tuo dispositivo.</p>" +
        '<div class="gt-empty-actions">' +
        '<button type="button" class="gt-btn gt-btn-primary" data-a="add">+ Aggiungi personaggio</button>' +
        '<button type="button" class="gt-btn" data-a="import">Importa JSON</button>' +
        "</div></div>" +
        '<div class="gt-empty-pillars">' +
        "<div><strong>01. Immagine intera</strong><p>Artwork visibile per intero senza ritagli stretti, da URL o file locale compresso senza perdere la trasparenza.</p></div>" +
        "<div><strong>02. Barre a strisce</strong><p>Avanzamento immediato su livello personaggio, talenti (NA, Skill, Burst) e arma nei colori primari del sito.</p></div>" +
        "<div><strong>03. Backup in JSON</strong><p>Esporta e reimporta il tuo archivio locale in qualsiasi momento, senza chiamate automatiche a internet.</p></div>" +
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
      '<input type="search" id="gtGallerySearch" class="gt-input" value="' + esc(state.search) + '" placeholder="Cerca personaggio o arma..." aria-label="Cerca personaggio o arma"></div>' +
      '<div class="gt-segment" role="group" aria-label="Filtra per stato">' +
      [["all", "Tutti"], ["active", "In corso"], ["done", "Completati"]]
        .map(([k, l]) => '<button type="button" class="gt-segment-btn" data-filter="' + k + '" aria-pressed="' + (state.filter === k) + '">' + l + "</button>")
        .join("") +
      "</div></div>" +
      '<div class="gt-meta-line"><span>' + db.chars.length + (db.chars.length === 1 ? " personaggio" : " personaggi") + "</span>" +
      '<span aria-hidden="true">·</span><span>' + doneCount + " completati</span>" +
      '<span aria-hidden="true">·</span><span>' + db.weapons.length + (db.weapons.length === 1 ? " arma" : " armi") + "</span></div></div>" +
      (filtered.length === 0
        ? '<div class="gt-dashed-box"><p style="margin:0 0 10px;font-weight:700;color:var(--gt-ink)">Nessun risultato trovato</p><button type="button" class="gt-btn gt-btn-sm" data-a="clearFilter">Mostra tutti</button></div>'
        : '<div class="gt-grid">' +
          filtered.map(({ c, w, lv, ov }) =>
            '<button type="button" class="gt-card gt-card-btn" data-open="' + esc(c.id) + '">' +
            '<div class="gt-art-frame gt-frame-card">' +
            (c.img
              ? '<img src="' + esc(c.img) + '" alt="Anteprima di ' + esc(c.name) + '" referrerpolicy="no-referrer" data-fallback-label="' + esc(c.name) + '">'
              : portraitSvg(c.name)) +
            "</div>" +
            '<div class="gt-card-info">' +
            '<div class="gt-card-top"><h3 class="gt-card-name">' + esc(c.name || "Senza nome") + '</h3><span class="gt-card-pct">' + (ov.done ? "✓ " : "") + ov.pct + "%</span></div>" +
            barHtml({ pct: ov.pct, done: ov.done, compact: true }) +
            '<div class="gt-meta-line"><span>Lv ' + lv.a + "/" + lv.b + '</span><span aria-hidden="true">·</span><span>' + esc(c.na || 0) + "/" + esc(c.sk || 0) + "/" + esc(c.bu || 0) + '</span><span aria-hidden="true">·</span><span>Art ' + ov.okArts + "/" + SLOTS.length + "</span></div>" +
            (w ? '<p class="gt-card-sub" title="' + esc(w.name) + '">Arma: ' + esc(w.name) + "</p>" : "") +
            "</div></button>"
          ).join("") +
          "</div>")
    );
  };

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
          '<div class="gt-drop-main"><div class="gt-drop-thumb">' +
          (w.img ? '<img src="' + esc(w.img) + '" alt="" referrerpolicy="no-referrer">' : esc(w.name.slice(0, 1).toUpperCase())) +
          '</div><div class="gt-drop-text"><strong>' + esc(w.name) + "</strong><small>Lv " + esc(w.lv || 0) + "/" + esc(w.lvT || 0) + (others.length ? " · usata da " + esc(others.join(", ")) : "") + "</small></div></div>" +
          (active ? '<strong style="font-size:11px;flex-shrink:0">Equipaggiata</strong>' : "") +
          "</button>"
        );
      }).join("") +
      (trimmed && !exact
        ? '<button type="button" class="gt-drop-item is-create" data-create-weapon="' + esc(trimmed) + '">+ Crea e assegna “' + esc(trimmed) + "”</button>"
        : "") +
      "</div>"
    );
  };

  const detailHtml = (c) => {
    const w = c.weapon ? getWeapon(c.weapon) : null;
    const wp = w ? progress(w.lv, w.lvT) : null;
    const ov = overallProgress(c);
    const otherOwners = w ? getWeaponOwners(w.id).filter((n) => n !== c.name) : [];

    return (
      '<div class="gt-detail-bar">' +
      '<div class="gt-detail-bar-left"><button type="button" class="gt-btn" data-a="back">← Galleria</button>' +
      '<span class="gt-hint">Salvataggio automatico in locale</span></div>' +
      '<button type="button" class="gt-btn gt-btn-danger" data-a="delChar">Elimina personaggio</button></div>' +
      '<div class="gt-detail-cols">' +
      '<aside class="gt-col-stack gt-sticky-col">' +
      pickerHtml({ key: "img", value: c.img, alt: "Immagine intera di " + c.name, variant: "full", placeholder: "Carica immagine intera (URL o file)", maxDim: 1000 }) +
      '<div class="gt-section" style="padding-top:14px">' +
      '<div class="gt-section-head"><span class="gt-hint" style="font-weight:700">Completamento build</span>' +
      '<strong style="font-size:12px;font-variant-numeric:tabular-nums" data-ov-pct>' + ov.pct + "%</strong></div>" +
      barHtml({
        pct: ov.pct,
        done: ov.done,
        text: ov.done ? "tutti gli obiettivi raggiunti" : "media livelli, talenti" + (w ? ", arma" : "") + " e artefatti",
        id: "overall",
      }) +
      "</div></aside>" +
      '<div class="gt-col-stack">' +
      '<section class="gt-section gt-section-first">' +
      '<label class="gt-field">Nome personaggio<input type="text" class="gt-input" style="font-family:var(--gt-font-display);font-weight:700;font-size:16px" data-k="name" value="' + esc(c.name) + '" placeholder="Nome personaggio"></label>' +
      levelRowHtml({ label: "Livello personaggio", curPath: "lv", tgtPath: "lvT", cur: c.lv, tgt: c.lvT, max: 100, barId: "lv" }) +
      "</section>" +
      '<section class="gt-section"><div class="gt-section-head"><h3>Talenti</h3>' +
      '<span class="gt-hint" style="font-variant-numeric:tabular-nums" data-talents-readout>' + esc(c.na || 0) + " / " + esc(c.sk || 0) + " / " + esc(c.bu || 0) + "</span></div>" +
      TALENTS.map((t) => levelRowHtml({ label: t.label, curPath: t.key, tgtPath: t.targetKey, cur: c[t.key], tgt: c[t.targetKey], max: t.max, barId: t.key })).join("") +
      "</section>" +
      '<section class="gt-section"><div class="gt-section-head"><h3>Statistiche</h3></div>' +
      '<div class="gt-stats-grid">' +
      STATS.map((s) =>
        '<label class="gt-field"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + esc(s.label) + '">' + esc(s.label) + '</span>' +
        '<input type="number" step="any" min="0" inputmode="decimal" class="gt-input gt-input-sm gt-input-num" data-k="stats.' + s.key + '" value="' + esc(c.stats[s.key] ?? "") + '" placeholder="' + esc(s.placeholder) + '"></label>'
      ).join("") +
      "</div></section>" +
      '<section class="gt-section"><div class="gt-section-head"><h3>Arma</h3></div>' +
      '<div class="gt-weapon-search">' + SEARCH_SVG +
      '<input type="search" id="gtWpnSearch" class="gt-input" placeholder="Cerca tra le armi salvate o scrivi un nome per crearla..." aria-label="Cerca o crea un’arma">' +
      '<div id="gtWpnDrop"></div></div>' +
      (w
        ? '<div class="gt-card gt-weapon-card">' +
          pickerHtml({ key: "w.img", value: w.img, alt: "Immagine " + w.name, variant: "weapon", placeholder: "Nessuna immagine arma", maxDim: 360 }) +
          '<div class="gt-weapon-body"><div style="display:flex;flex-direction:column;gap:12px">' +
          '<label class="gt-field">Nome arma<input type="text" class="gt-input" data-k="w.name" value="' + esc(w.name) + '"></label>' +
          '<div class="gt-two-col">' +
          '<label class="gt-field">Livello attuale<input type="number" min="0" max="90" inputmode="numeric" class="gt-input gt-input-num" data-k="w.lv" value="' + esc(w.lv) + '"></label>' +
          '<label class="gt-field">Livello obiettivo<input type="number" min="1" max="90" inputmode="numeric" class="gt-input gt-input-num" data-k="w.lvT" value="' + esc(w.lvT) + '"></label>' +
          "</div>" +
          barHtml({ pct: wp.pct, done: wp.done, text: leftText(wp), id: "w.lv" }) +
          "</div>" +
          '<div class="gt-weapon-foot">' +
          (otherOwners.length ? '<span class="gt-hint">Condivisa anche con ' + esc(otherOwners.join(", ")) + "</span>" : "<span></span>") +
          '<button type="button" class="gt-btn gt-btn-sm" data-a="unequip">Togli arma</button>' +
          "</div></div></div>"
        : '<div class="gt-dashed-box">Nessuna arma assegnata. Usa la barra di ricerca qui sopra per sceglierne una esistente o crearne una nuova.</div>') +
      "</section>" +
      '<section class="gt-section"><div class="gt-section-head"><h3>Artefatti principali</h3>' +
      '<span class="gt-hint" style="font-variant-numeric:tabular-nums" data-arts-count>' + ov.okArts + " / " + SLOTS.length + " ottenuti</span></div>" +
      '<div class="gt-arts-grid">' +
      SLOTS.map((sl) => {
        const a = c.arts[sl.key];
        return (
          '<div class="gt-card gt-art-card' + (a.ok ? " is-ok" : "") + '" data-art-card="' + sl.key + '">' +
          '<div class="gt-art-head"><h4>' + sl.label + '</h4>' +
          '<label class="gt-check-label"><input type="checkbox" class="gt-checkbox" data-k="arts.' + sl.key + '.ok"' + (a.ok ? " checked" : "") + ">" + sl.okLabel + "</label></div>" +
          pickerHtml({ key: "arts." + sl.key + ".img", value: a.img, alt: "Icona " + sl.label, variant: "artifact", placeholder: "Icona opzionale", maxDim: 240 }) +
          '<label class="gt-field">Stat principale<input type="text" class="gt-input gt-input-sm" data-k="arts.' + sl.key + '.main" value="' + esc(a.main) + '" placeholder="' + esc(sl.placeholder) + '"></label>' +
          '<label class="gt-field">Note e sub-stat<textarea rows="2" class="gt-input gt-input-sm gt-textarea" data-k="arts.' + sl.key + '.notes" placeholder="es. Tasso Crit, Danno Crit, RE%">' + esc(a.notes) + "</textarea></label>" +
          "</div>"
        );
      }).join("") +
      "</div></section></div></div>"
    );
  };

  const weaponsHtml = () => {
    const q = state.weaponQuery.trim().toLowerCase();
    const list = q ? db.weapons.filter((w) => w.name.toLowerCase().includes(q)) : db.weapons;
    return (
      '<div class="gt-toolbar">' +
      '<form class="gt-add-weapon-form" id="gtNewWpnForm">' +
      '<input type="text" id="gtNewWpnName" class="gt-input" placeholder="Nome nuova arma..." aria-label="Nome nuova arma">' +
      '<button type="submit" class="gt-btn gt-btn-secondary">+ Aggiungi</button></form>' +
      (db.weapons.length
        ? '<div class="gt-search-wrap">' + SEARCH_SVG +
          '<input type="search" id="gtWpnLibSearch" class="gt-input" value="' + esc(state.weaponQuery) + '" placeholder="Filtra armi salvate..." aria-label="Filtra armi salvate"></div>'
        : "") +
      "</div>" +
      (db.weapons.length === 0
        ? '<div class="gt-dashed-box"><strong style="display:block;color:var(--gt-ink);margin-bottom:4px">Archivio armi vuoto</strong>Le armi aggiunte qui o dentro la scheda di un personaggio restano disponibili per essere cercate e riassegnate.</div>'
        : list.length === 0
          ? '<p class="gt-hint" style="text-align:center;padding:24px 0">Nessuna arma corrisponde alla ricerca.</p>'
          : '<div class="gt-weapons-grid">' +
            list.map((w) => {
              const p = progress(w.lv, w.lvT);
              const owners = getWeaponOwners(w.id);
              return (
                '<div class="gt-card gt-weapon-card">' +
                pickerHtml({ key: "lib." + w.id, value: w.img, alt: "Immagine " + w.name, variant: "weapon", placeholder: "Nessuna immagine arma", maxDim: 360 }) +
                '<div class="gt-weapon-body"><div style="display:flex;flex-direction:column;gap:10px">' +
                '<label class="gt-field">Nome arma<input type="text" class="gt-input gt-input-sm" data-wk="' + esc(w.id) + '.name" value="' + esc(w.name) + '"></label>' +
                '<div class="gt-two-col">' +
                '<label class="gt-field">Attuale<input type="number" min="0" max="90" inputmode="numeric" class="gt-input gt-input-sm gt-input-num" data-wk="' + esc(w.id) + '.lv" value="' + esc(w.lv) + '"></label>' +
                '<label class="gt-field">Obiettivo<input type="number" min="1" max="90" inputmode="numeric" class="gt-input gt-input-sm gt-input-num" data-wk="' + esc(w.id) + '.lvT" value="' + esc(w.lvT) + '"></label>' +
                "</div>" +
                barHtml({ pct: p.pct, done: p.done, text: leftText(p), id: "lib." + w.id }) +
                '</div><div class="gt-weapon-foot" style="padding-top:8px;border-top:1px solid rgba(59,47,99,0.16)">' +
                '<span class="gt-hint">' + (owners.length ? "Equipaggiata: " + esc(owners.join(", ")) : "Non assegnata") + "</span>" +
                '<button type="button" class="gt-btn gt-btn-sm gt-btn-danger" data-del-weapon="' + esc(w.id) + '">Elimina</button>' +
                "</div></div></div>"
              );
            }).join("") +
            "</div>")
    );
  };

  // ---------- Aggiornamento live barre senza perdere focus ----------
  const updateBarDom = (root, id, pct, done, text) => {
    const el = root.querySelector('[data-bar-id="' + id + '"]');
    if (!el) return;
    const c = Math.max(0, Math.min(100, pct));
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
      ov.done ? "tutti gli obiettivi raggiunti" : "media livelli, talenti" + (w ? ", arma" : "") + " e artefatti"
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
    const c = state.subView === "characters" ? getChar() : null;
    const body =
      state.subView === "weapons" ? weaponsHtml() : c ? detailHtml(c) : galleryHtml();
    root.innerHTML = headerHtml() + body;
    syncTheme(root);
    bindBrokenImages(root);

    // Eventi ricerca galleria (preserva cursore)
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

    // Eventi ricerca archivio armi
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

    const newWpnForm = root.querySelector("#gtNewWpnForm");
    if (newWpnForm) {
      newWpnForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const inp = root.querySelector("#gtNewWpnName");
        const name = inp.value.trim();
        if (!name) return;
        const next = cloneDb();
        next.weapons.push(newWeapon(name));
        if (saveDb(next)) {
          toast('Arma "' + name + '" salvata.', "success");
          render();
        }
      });
    }

    // Ricerca arma dentro scheda personaggio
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
        const exact = db.weapons.find((w) => w.name.trim().toLowerCase() === trimmed.toLowerCase());
        const next = cloneDb();
        const target = next.chars.find((x) => x.id === state.openId);
        if (!target) return;
        if (exact) {
          target.weapon = exact.id;
        } else {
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
        const target = next.chars.find((x) => x.id === state.openId);
        if (!target) return;
        if (pick) {
          target.weapon = pick.dataset.pickWeapon;
          if (saveDb(next)) render();
        } else if (create) {
          const cw = newWeapon(create.dataset.createWeapon);
          next.weapons.push(cw);
          target.weapon = cw.id;
          if (saveDb(next)) {
            toast('Arma "' + cw.name + '" creata e assegnata.', "success");
            render();
          }
        }
      });
    }

    // Input immagini
    bindPickerEvents(root, (key, val) => {
      const next = cloneDb();
      if (key.startsWith("lib.")) {
        const wid = key.slice(4);
        const w = next.weapons.find((x) => x.id === wid);
        if (w) w.img = val;
      } else {
        const target = next.chars.find((x) => x.id === state.openId);
        if (!target) return;
        if (key === "w.img") {
          const w = next.weapons.find((x) => x.id === target.weapon);
          if (w) w.img = val;
        } else {
          setByPath(target, key, val);
        }
      }
      if (saveDb(next)) render();
    });

    // Import file JSON
    const imp = root.querySelector("#gtImportInput");
    if (imp) {
      imp.addEventListener("change", async () => {
        const f = imp.files && imp.files[0];
        imp.value = "";
        if (!f) return;
        try {
          const normalized = normalizeDb(JSON.parse(await f.text()));
          if (!normalized) {
            toast('File JSON non valido: servono i campi "chars" e "weapons".', "error");
            return;
          }
          const apply = () => {
            if (saveDb(normalized)) {
              state.openId = null;
              state.subView = "characters";
              render();
              toast("Importati " + normalized.chars.length + " personaggi e " + normalized.weapons.length + " armi.", "success");
            }
          };
          if (db.chars.length === 0 && db.weapons.length === 0) apply();
          else {
            openConfirm({
              title: "Sostituisci dati locali",
              message: "Il file contiene " + normalized.chars.length + " personaggi e " + normalized.weapons.length + " armi. Sostituire i dati salvati su questo dispositivo?",
              confirmLabel: "Sostituisci",
              onConfirm: apply,
            });
          }
        } catch {
          toast("Impossibile leggere il file JSON selezionato.", "error");
        }
      });
    }
  };

  const attachDelegatedEvents = () => {
    root.addEventListener("click", (e) => {
      const btn = e.target.closest("[data-sub],[data-filter],[data-open],[data-a],[data-del-weapon]");
      if (!btn) return;
      if (btn.dataset.sub) {
        state.subView = btn.dataset.sub;
        state.openId = null;
        render();
      } else if (btn.dataset.filter) {
        state.filter = btn.dataset.filter;
        render();
      } else if (btn.dataset.open) {
        state.openId = btn.dataset.open;
        render();
      } else if (btn.dataset.delWeapon) {
        const w = getWeapon(btn.dataset.delWeapon);
        if (!w) return;
        openConfirm({
          title: "Elimina arma",
          message: 'Vuoi eliminare "' + w.name + '" dall’archivio? Verrà rimossa dai personaggi che la equipaggiano.',
          confirmLabel: "Elimina",
          danger: true,
          onConfirm: () => {
            const next = cloneDb();
            next.weapons = next.weapons.filter((x) => x.id !== w.id);
            next.chars.forEach((c) => { if (c.weapon === w.id) c.weapon = ""; });
            if (saveDb(next)) { toast('Arma "' + w.name + '" eliminata.', "info"); render(); }
          },
        });
      } else if (btn.dataset.a === "add") {
        openAddModal();
      } else if (btn.dataset.a === "import") {
        root.querySelector("#gtImportInput")?.click();
      } else if (btn.dataset.a === "export") {
        const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "genshin-tracker-" + new Date().toISOString().slice(0, 10) + ".json";
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast("Backup JSON esportato.", "success");
      } else if (btn.dataset.a === "clearFilter") {
        state.search = "";
        state.filter = "all";
        render();
      } else if (btn.dataset.a === "back") {
        state.openId = null;
        render();
      } else if (btn.dataset.a === "unequip") {
        const next = cloneDb();
        const target = next.chars.find((x) => x.id === state.openId);
        if (target) target.weapon = "";
        if (saveDb(next)) render();
      } else if (btn.dataset.a === "delChar") {
        const c = getChar();
        if (!c) return;
        openConfirm({
          title: "Elimina personaggio",
          message: 'Vuoi eliminare "' + (c.name || "questo personaggio") + '"? Le armi salvate resteranno nell’archivio.',
          confirmLabel: "Elimina",
          danger: true,
          onConfirm: () => {
            const next = cloneDb();
            next.chars = next.chars.filter((x) => x.id !== c.id);
            if (saveDb(next)) {
              state.openId = null;
              toast((c.name || "Personaggio") + " eliminato.", "info");
              render();
            }
          },
        });
      }
    });

    const handleFieldEdit = (e) => {
      const el = e.target;
      if (el.dataset && el.dataset.k) {
        const key = el.dataset.k;
        const val = el.type === "checkbox" ? el.checked : el.value;
        const next = cloneDb();
        const target = next.chars.find((x) => x.id === state.openId);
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
      } else if (el.dataset && el.dataset.wk) {
        const [wid, field] = el.dataset.wk.split(".");
        const next = cloneDb();
        const w = next.weapons.find((x) => x.id === wid);
        if (!w) return;
        w[field] = el.value;
        if (saveDb(next)) {
          const p = progress(w.lv, w.lvT);
          updateBarDom(root, "lib." + wid, p.pct, p.done, leftText(p));
        }
      }
    };

    root.addEventListener("input", handleFieldEdit);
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

    // Modalità 1: pagina standalone
    const standalone = document.getElementById("gt-standalone-mount");
    if (standalone) {
      root = document.createElement("div");
      root.id = "gtRoot";
      root.className = "gt-root";
      standalone.appendChild(root);
      attachDelegatedEvents();
      render();
      window.syncGenshinTheme = () => syncTheme(root);
      window.resetGenshinTracker = () => { state.subView = "characters"; state.openId = null; render(); };
      return;
    }

    // Modalità 2: integrato nel sito SOFT.SIGNAL // MORI'S
    const main = document.querySelector("main.viewport");
    if (!main) return;

    const panel = document.createElement("section");
    panel.id = "tab-genshin";
    panel.className = "panel";
    panel.innerHTML =
      '<div class="window-header"><span class="win-title">Genshin Tracker</span><span class="win-tag">GAME</span></div>' +
      '<div class="panel-body"><div id="gtRoot" class="gt-root"></div></div>';
    main.appendChild(panel);
    root = panel.querySelector("#gtRoot");
    attachDelegatedEvents();

    let entryBtn = null;
    const show = () => {
      document.querySelectorAll("main.viewport .panel").forEach((p) => p.classList.toggle("active", p === panel));
      document.querySelectorAll(".tab-nav .tab-btn").forEach((b) => b.classList.toggle("active", b === entryBtn));
      const ch = document.getElementById("activeChannelName");
      if (ch) ch.textContent = "GENSHIN_TRACKER";
      render();
    };
    window.openGenshinTracker = show;
    window.syncGenshinTheme = () => syncTheme(root);

    const tabNav = document.querySelector(".tab-nav");
    if (tabNav) {
      tabNav.addEventListener("click", (e) => {
        const clicked = e.target.closest(".tab-btn");
        if (clicked && clicked !== entryBtn) {
          panel.classList.remove("active");
          if (entryBtn) entryBtn.classList.remove("active");
        }
      });
    }

    const menu = document.getElementById("starMenuPanel");
    entryBtn = document.createElement("button");
    entryBtn.type = "button";
    entryBtn.textContent = menu ? "Genshin Tracker" : "GENSHIN";
    entryBtn.className = (menu ? menu.querySelector("button")?.className : "tab-btn") || "gt-btn";
    entryBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      if (menu) menu.hidden = true;
      show();
    });
    (menu || tabNav)?.appendChild(entryBtn);

    document.getElementById("saveStylePrefBtn")?.addEventListener("click", () => {
      setTimeout(() => syncTheme(root), 80);
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
