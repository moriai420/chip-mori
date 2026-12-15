// app_mori UI → Japanese overlays (load AFTER app_mori.js)
// Covers: lock, HOME, MP3, Memories, Games, Diary, BOX, settings, style
(() => {
  "use strict";
  const map = [
    // ── LOCK / ACCESS ──
    ["inserisci codice.", "コードを入力してね。"],
    ["Codice segreto...", "秘密のコード…"],
    ["ENTRA", "入る"],

    // ── TOP BAR / NAV ──
    ["Impostazioni", "設定"],
    ["Sezioni", "セクション"],
    ["Stato segnale", "シグナル状態"],

    // ── HOME / LETTERA ──
    ["apri / chiudi", "開く / 閉じる"],
    ["buon natale mori", "メリークリスマス、mori"],
    ["ti voglio bene, serena☆", "大好きだよ、serena☆"],
    ["biscotto della fortuna", "フォーチュンクッキー"],
    ["uno nuovo ogni giorno. tocca il biscotto ♥", "毎日ひとつ新しいよ。クッキーをタップして ♥"],
    ["Apri il biscotto della fortuna", "フォーチュンクッキーを開く"],

    // ── MP3 / PLAYLIST ──
    ["seleziona song", "曲を選んでね"],
    ["pronto all'ascolto", "再生の準備OK"],
    ["Copertina brano", "ジャケット"],
    ["Aggiungi brano", "曲を追加"],
    ["AGGIUNGI BRANO MP3", "MP3を追加"],
    ["+ AGGIUNGI BRANO MP3", "+ MP3を追加"],
    ["Titolo brano (opzionale)...", "曲名（任意）…"],
    ["Artista / tag (opzionale)...", "アーティスト / タグ（任意）…"],
    ["Copertina (file immagine/GIF o link):", "ジャケット（画像/GIF またはリンク）："],
    ["Oppure URL/percorso copertina...", "またはジャケットのURL/パス…"],
    ["AGGIUNGI ALLA PLAYLIST", "プレイリストに追加"],
    ["+ AGGIUNGI ALLA PLAYLIST", "+ プレイリストに追加"],
    ["MODIFICA COPERTINA BRANO ATTUALE", "今の曲のジャケットを変更"],
    ["✎ MODIFICA COPERTINA BRANO ATTUALE", "✎ 今の曲のジャケットを変更"],
    ["Nuovo URL/percorso copertina...", "新しいジャケットURL/パス…"],
    ["SALVA COPERTINA", "ジャケットを保存"],
    ["scegli prima un file audio ♪", "先に音声ファイルを選んでね ♪"],
    ["elimina brano", "曲を削除"],
    ["select an MP3 audio file.", "MP3ファイルを選んでね。"],
    ["track added ✓", "曲を追加したよ ✓"],
    ["cover updated ✓", "ジャケットを更新したよ ✓"],
    ["error while saving the track.", "曲の保存中にエラー。"],
    ["error updating the cover.", "ジャケット更新エラー。"],
    ["are you sure???? delete", "本当に削除する？"],
    ["sicuro????", "本当に？"],
    ["untitled track", "無題の曲"],
    ["unknown artist", "不明なアーティスト"],
    ["new track", "新しい曲"],

    // ── MEMORIES / GALLERIE ──
    ["GALLERIE", "ギャラリー"],
    ["▣ GALLERIE", "▣ ギャラリー"],
    ["Nuova galleria", "新しいギャラリー"],
    ["NUOVA GALLERIA", "新しいギャラリー"],
    ["+ NUOVA GALLERIA", "+ 新しいギャラリー"],
    ["Nome galleria...", "ギャラリー名…"],
    ["Periodo / data (es. estate 2025)...", "時期 / 日付（例：2025夏）…"],
    ["Descrizione della galleria...", "ギャラリーの説明…"],
    ["Nessun brano associato", "関連曲なし"],
    ["Foto da dispositivo (più file selezionabili):", "端末から写真（複数可）："],
    ["Oppure URL/percorso foto (separati da virgola)...", "または写真URL/パス（カンマ区切り）…"],
    ["CREA GALLERIA", "ギャラリー作成"],
    ["+ CREA GALLERIA", "+ ギャラリー作成"],
    ["RESET DEFAULT", "デフォルトに戻す"],
    ["gallery created ✓", "ギャラリー作成 ✓"],
    ["galleries restored ✓", "ギャラリーを復元 ✓"],
    ["photo removed ✓", "写真を削除 ✓"],
    ["changes saved ✓", "変更を保存 ✓"],
    ["enter at least a title or a photo.", "タイトルか写真を入れてね。"],
    ["new gallery", "新しいギャラリー"],
    ["gallery", "ギャラリー"],

    // ── GAMES / ARCADE ──
    ["GIOCHI EXTRA", "おまけゲーム"],
    ["TORNA AI GIOCHI", "ゲームに戻る"],
    ["← TORNA AI GIOCHI", "← ゲームに戻る"],
    ["Usa i tasti freccia, i pulsanti o lo swipe sul gioco.", "矢印キー、ボタン、またはスワイプで操作。"],
    ["giochi extra", "おまけゲーム"],

    // ── DIARY ──
    ["Resta salvato qui sul dispositivo e puoi modificare o eliminare qualsiasi nota quando vuoi.", "この端末に保存されます。いつでもノートの編集・削除ができます。"],
    ["spunto", "ヒント"],
    ["✦ spunto", "✦ ヒント"],
    ["titolo (facoltativo)", "タイトル（任意）"],
    ["scrivi qui quello che ti va...", "ここに書いてね…"],
    ["salva nota", "ノートを保存"],
    ["annulla", "キャンセル"],
    ["esporta .txt", ".txt を書き出し"],
    ["preferite", "お気に入り"],
    ["★ preferite", "★ お気に入り"],
    ["privacy", "プライバシー"],
    ["👁 privacy", "👁 プライバシー"],
    ["cerca nel diario", "日記を検索"],
    ["cerca nel diario...", "日記を検索…"],
    ["0 parole", "0 語"],
    [" parole", " 語"],
    ["nota salvata", "ノートを保存したよ"],
    ["nota eliminata", "ノートを削除したよ"],
    ["nessuna nota", "ノートがまだないよ"],

    // ── BOX: TODO ──
    ["niente da fare per ora. premi + per aggiungere qualcosa ♥", "今はやることなし。+ で追加してね ♥"],
    ["scrivi prima cosa devi fare ✎", "先にやることを書いてね ✎"],
    ["salvataggio non riuscito (spazio pieno?)", "保存できませんでした（容量不足？）"],
    ["nessuna attività completata", "完了したタスクがありません"],
    ["nessuna attività con data da esportare", "日付付きのタスクがありません"],
    ["fatte", "完了"],
    ["fatto", "完了"],
    ["elimina", "削除"],
    ["Scarica evento per calendario", "カレンダー用イベントをダウンロード"],
    ["Aggiungi a Google Calendar", "Googleカレンダーに追加"],
    ["Aggiungi attività", "タスクを追加"],
    ["Cosa devi fare...", "やること…"],
    ["Nota (opzionale)...", "メモ（任意）…"],
    ["Pulisci completati", "完了を消去"],
    ["Esporta .ics", ".ics を書き出し"],
    ["APRI NOTION CALENDAR", "open notion calendarop"],

    // ── BOX: SITI ──
    ["nessun sito salvato. premi + per aggiungerne uno ♥", "サイト未登録。+ で追加してね ♥"],
    ["inserisci nome e link del sito ✎", "サイト名とリンクを入力してね ✎"],
    ["elimina sito", "サイトを削除"],
    ["eliminare", "削除する"],
    ["Nome sito...", "サイト名…"],
    ["Link (https://...)", "リンク（https://…）"],
    ["Icona (emoji o URL)", "アイコン（絵文字またはURL）"],
    ["Aggiungi sito", "サイトを追加"],


    // ── BOX: TIMER ──
    ["Avvia", "スタート"],
    ["Pausa", "一時停止"],
    ["minuti", "分"],
    ["secondi", "秒"],

    // ── BOX: PHOTO BOOTH ──
    ["camera non disponibile: usa 'CARICA FOTO' qui sotto", "カメラが使えません：下の「写真を読み込む」を使ってね"],
    ["CARICA FOTO", "写真を読み込む"],
    ["SCATTA", "シャッター"],
    ["AVVIA CAMERA", "カメラ起動"],
    ["CAMBIA CORNICE", "フレーム変更"],
    ["SCARICA", "ダウンロード"],
    ["PHOTO BOOTH", "フォトブース"],

    // ── BOOT ──
    ["SOFT.SIGNAL v3.0 booting...", "SOFT.SIGNAL v3.0 起動中…"],
    ["carico i ricordi ........ <b>OK</b>", "思い出を読み込み中 …… <b>OK</b>"],
    ["cerco la persona preferita ... <b>trovata ♥</b>", "大好きな人を探しています … <b>見つけた ♥</b>"],
    ["sblocco il portachiavi ... <b>OK</b>", "キーホルダー解除中 … <b>OK</b>"],
    ["tocca per saltare", "タップでスキップ"],

    // ── PREFERENZE / SETTINGS ──
    ["style saved ✓", "スタイルを保存 ✓"],
    ["current PIN is invalid", "現在のPINが違います"],
    ["the new PIN must be 4–6 digits", "新しいPINは4〜6桁にしてね"],
    ["the new PIN deve avere da 4 a 6 cifre", "新しいPINは4〜6桁にしてね"],
    ["new PIN confirmation doesn't match", "新しいPINの確認が一致しません"],
    ["la conferma del nuovo PIN non coincide", "新しいPINの確認が一致しません"],
    ["PIN updated ✓", "PINを更新したよ ✓"],
    ["PIN aggiornato ✓", "PINを更新したよ ✓"],
    ["enter the current PIN to reset it", "リセットするには現在のPINを入力してね"],
    ["inserisci il PIN attuale per resettarlo", "リセットするには現在のPINを入力してね"],
    ["Are you sure? This clears the PIN and you'll do setup again next time.", "本当に？PINを消すと次回はセットアップからになるよ。"],
    ["Sicuro? Cancelli il PIN e al prossimo accesso rifarai il setup.", "本当に？PINを消すと次回はセットアップからになるよ。"],
    ["PIN reset — reloading…", "PINリセット — 再読み込み中…"],
    ["PIN resettato — ricarico…", "PINリセット — 再読み込み中…"],
    ["enter a PIN with 4–6 digits", "4〜6桁のPINを入力してね"],
    ["the two PINs don't match", "PINが一致しません"],
    ["choose a background image", "背景画像を選んでね"],
    ["can't save in this browser/mode", "このブラウザ/モードでは保存できません"],
    ["error while saving", "保存中にエラー"],
    ["cache status: —", "キャッシュ状態: —"],
    ["stato cache: —", "キャッシュ状態: —"],
    ["Colore primario", "メインカラー"],
    ["Colore secondario", "サブカラー"],
    ["Sfondo", "背景"],
    ["immagine personalizzata", "カスタム画像"],
    ["Mostra GIF pet", "ペットGIFを表示"],
    ["Cambia PIN", "PINを変更"],
    ["PIN attuale", "現在のPIN"],
    ["Nuovo PIN", "新しいPIN"],
    ["Conferma PIN", "PIN確認"],
    ["Salva stile", "スタイルを保存"],
    ["Chiudi", "閉じる"],
    ["CHIUDI", "閉じる"],
    ["CHIUDI ✕", "閉じる ✕"],

    // ── STYLE WISHLIST ──
    ["Apri Style Wishlist", "Styleウィッシュリストを開く"],
    ["Style Wishlist", "Styleウィッシュリスト"],
    ["INDIETRO", "戻る"],
    ["← INDIETRO", "← 戻る"],
    ["ELIMINA", "削除"],
    ["RITAGLIA", "切り抜き"],
    ["✂ RITAGLIA", "✂ 切り抜き"],
    ["RITAGLIA LA FOTO", "写真を切り抜き"],
    ["trascina la foto per spostarla, usa lo slider per ingrandire. resta solo il quadrato.", "ドラッグで位置調整、スライダーで拡大。正方形だけ残るよ。"],
    ["ANNULLA", "キャンセル"],
    ["Non riesco a leggere questa foto.", "この写真を読めません。"],
    ["Impossibile salvare la modifica.", "変更を保存できません。"],
    ["Eliminare", "削除する"],
    ["questo capo", "このアイテム"],
    ["senza nome", "名前なし"],
    ["costo", "価格"],
    ["negozio", "お店"],
    ["perché lo vuoi", "欲しい理由"],
    ["descrizione", "説明"],
    ["nessun capo salvato ancora, premi + per aggiungerne uno ✦", "まだアイテムなし。+ で追加してね ✦"],
    ["scrivi almeno il nome del capo!", "少なくとも名前を書いてね！"],
    ["ritaglio annullato: premi di nuovo SALVA per ritagliare la foto.", "切り抜きキャンセル：もう一度保存で写真を切り抜いてね。"],
    ["immagine troppo grande: prova con una foto più piccola o usa un URL.", "画像が大きすぎる：小さい写真かURLを使ってね。"],
    ["capo salvato! ✦", "アイテム保存したよ！ ✦"],
    ["♡ no photo", "♡ 写真なし"],
    ["Nome del capo...", "アイテム名…"],
    ["Prezzo...", "価格…"],
    ["Negozio...", "お店…"],
    ["Perché lo vuoi...", "欲しい理由…"],
    ["Descrizione...", "説明…"],
    ["URL foto...", "写真URL…"],
    ["SALVA", "保存"],

    // ── OFFLINE / SW ──
    ["service worker communication error", "サービスワーカー通信エラー"],
    ["offline error", "オフラインエラー"],
    ["offline save error", "オフライン保存エラー"],
    ["error or timeout — try again online", "エラーまたはタイムアウト — オンラインで再試行してね"],
    ["offline check error", "オフライン確認エラー"],
    ["no response from service worker — try again", "サービスワーカーから応答なし — 再試行してね"],
    ["timeout: refresh the page and try again", "タイムアウト：ページを更新して再試行してね"],
    ["errore di comunicazione col service worker", "サービスワーカー通信エラー"],
    ["errore offline", "オフラインエラー"],
    ["errore salvataggio offline", "オフライン保存エラー"],
    ["errore o timeout — riprova online", "エラーまたはタイムアウト — オンラインで再試行してね"],
    ["errore controllo offline", "オフライン確認エラー"],
    ["nessuna risposta dal service worker — riprova", "サービスワーカーから応答なし — 再試行してね"],
    ["timeout: aggiorna la pagina e riprova", "タイムアウト：ページを更新して再試行してね"],

    // ── GENERIC ──
    ["Salva", "保存"],
    ["Annulla", "キャンセル"],
    ["Elimina", "削除"],
    ["Modifica", "編集"],
    ["Aggiungi", "追加"],
    ["Cerca", "検索"],
    ["Carica", "読み込み"],
    ["Scarica", "ダウンロード"],
    ["Conferma", "確認"],
    ["Sì", "はい"],
    ["No", "いいえ"],
    ["Errore", "エラー"],
    ["errore", "エラー"],
    ["salvato", "保存したよ"],
    ["eliminato", "削除したよ"],
    ["enter at least a name or a link.", "名前かリンクを入れてね。"],
    ["enter a valid link.", "有効なリンクを入れてね。"],
    ["inserisci almeno un nome o un link.", "名前かリンクを入れてね。"],
    ["inserisci un link valido.", "有効なリンクを入れてね。"],
  ];

  map.sort((a, b) => b[0].length - a[0].length);

  function translateText(t) {
    if (!t || typeof t !== "string") return t;
    let out = t;
    for (const [it, ja] of map) {
      if (out.includes(it)) out = out.split(it).join(ja);
    }
    return out;
  }

  function walk(node) {
    if (!node) return;
    if (node.nodeType === 3) {
      const next = translateText(node.nodeValue);
      if (next !== node.nodeValue) node.nodeValue = next;
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "NOSCRIPT") return;

    for (const attr of ["placeholder", "aria-label", "title", "alt"]) {
      const v = node.getAttribute?.(attr);
      if (!v) continue;
      const n = translateText(v);
      if (n !== v) node.setAttribute(attr, n);
    }

    if (tag === "OPTION" || tag === "BUTTON" || tag === "LABEL" || tag === "SPAN" || tag === "P" || tag === "H2" || tag === "H3" || tag === "EM" || tag === "SMALL" || tag === "DIV" || tag === "LI") {
      if (node.childNodes.length === 1 && node.childNodes[0].nodeType === 3) {
        walk(node.childNodes[0]);
        return;
      }
    }
    [...node.childNodes].forEach(walk);
  }

  let scheduled = false;
  function apply() {
    scheduled = false;
    walk(document.body);
  }
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(apply);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      apply();
      new MutationObserver(schedule).observe(document.body, {
        childList: true,
        subtree: true,
        characterData: true,
      });
    });
  } else {
    apply();
    new MutationObserver(schedule).observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });
  }
})();
