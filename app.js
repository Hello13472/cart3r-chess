import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";

(() => {
  "use strict";
  const game = new Chess();
  const $ = (id) => document.getElementById(id);
  const boardEl = $("board");
  const statusEl = $("status");
  const turnBadge = $("turnBadge");
  const movesEl = $("moves");
  const fenEl = $("fen");
  const undoBtn = $("undoBtn");
  let selected = null;
  let legalTargets = [];
  let flipped = false;
  let lastMove = null;

  const glyphs = {
    wk:"♔", wq:"♕", wr:"♖", wb:"♗", wn:"♘", wp:"♙",
    bk:"♚", bq:"♛", br:"♜", bb:"♝", bn:"♞", bp:"♟"
  };
  const files = "abcdefgh";
  const ranks = "87654321";

  function squareName(file, rank) { return files[file] + ranks[rank]; }

  function renderBoard() {
    boardEl.innerHTML = "";
    const fileOrder = flipped ? [...files].reverse() : [...files];
    const rankOrder = flipped ? [...ranks].reverse() : [...ranks];

    for (let ri = 0; ri < 8; ri++) {
      for (let fi = 0; fi < 8; fi++) {
        const file = files.indexOf(fileOrder[fi]);
        const rank = ranks.indexOf(rankOrder[ri]);
        const square = squareName(file, rank);
        const piece = game.get(square);
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "square " + ((file + rank) % 2 === 0 ? "light" : "dark");
        btn.setAttribute("role", "gridcell");
        btn.setAttribute("aria-label", `${square}${piece ? ", " + colorName(piece.color) + " " + pieceName(piece.type) : ""}`);
        btn.dataset.square = square;

        if (selected === square) btn.classList.add("selected");
        if (lastMove && (lastMove.from === square || lastMove.to === square)) btn.classList.add("last");
        if (legalTargets.includes(square)) {
          btn.classList.add(piece ? "capture" : "legal");
        }

        if (fi === 0) {
          const coord = document.createElement("span");
          coord.className = "coord";
          coord.textContent = rankOrder[ri];
          btn.append(coord);
        }
        if (ri === 7) {
          const coord = document.createElement("span");
          coord.className = "coord";
          coord.style.left = "auto";
          coord.style.right = "3px";
          coord.style.top = "auto";
          coord.style.bottom = "2px";
          coord.textContent = fileOrder[fi];
          btn.append(coord);
        }
        if (piece) {
          const span = document.createElement("span");
          span.className = "piece";
          span.textContent = glyphs[piece.color + piece.type];
          btn.append(span);
        }
        btn.addEventListener("click", () => onSquare(square));
        boardEl.append(btn);
      }
    }
    updateInfo();
  }

  function colorName(c) { return c === "w" ? "White" : "Black"; }
  function pieceName(t) {
    return ({k:"king",q:"queen",r:"rook",b:"bishop",n:"knight",p:"pawn"})[t];
  }

  function onSquare(square) {
    if (game.isGameOver()) return;
    const piece = game.get(square);

    if (selected && legalTargets.includes(square)) {
      attemptMove(selected, square);
      return;
    }
    if (piece && piece.color === game.turn()) {
      selected = square;
      legalTargets = game.moves({ square, verbose: true }).map(m => m.to);
    } else {
      selected = null;
      legalTargets = [];
    }
    renderBoard();
  }

  async function attemptMove(from, to) {
    const moving = game.get(from);
    const promotion = moving && moving.type === "p" &&
      ((moving.color === "w" && to[1] === "8") || (moving.color === "b" && to[1] === "1"));

    let moveOptions = { from, to };
    if (promotion) {
      const choice = await choosePromotion();
      if (!choice) return;
      moveOptions.promotion = choice;
    }

    try {
      const move = game.move(moveOptions);
      if (move) lastMove = { from: move.from, to: move.to };
    } catch (error) {
      console.warn("Move rejected:", error);
    }
    selected = null;
    legalTargets = [];
    renderBoard();
  }

  function choosePromotion() {
    return new Promise(resolve => {
      const dialog = $("promotionDialog");
      let settled = false;
      const finish = value => {
        if (settled) return;
        settled = true;
        dialog.removeEventListener("close", onClose);
        resolve(value);
      };
      const onClose = () => finish(dialog.returnValue === "cancel" ? null : dialog.returnValue);
      dialog.addEventListener("close", onClose, { once: true });
      dialog.showModal();
    });
  }

  function updateInfo() {
    const turn = game.turn();
    let status = `${colorName(turn)} to move`;
    if (game.isCheckmate()) status = `Checkmate — ${colorName(turn === "w" ? "b" : "w")} wins`;
    else if (game.isStalemate()) status = "Draw — stalemate";
    else if (game.isThreefoldRepetition()) status = "Draw available — threefold repetition";
    else if (game.isInsufficientMaterial()) status = "Draw — insufficient material";
    else if (game.isDraw()) status = "Draw";
    else if (game.isCheck()) status += " · Check";
    statusEl.textContent = status;
    turnBadge.textContent = turn === "w" ? "WHITE" : "BLACK";
    undoBtn.disabled = game.history().length === 0;

    const history = game.history({ verbose: true });
    if (!history.length) {
      movesEl.textContent = "No moves yet.";
    } else {
      movesEl.innerHTML = "";
      for (let i = 0; i < history.length; i += 2) {
        const number = document.createElement("span");
        number.className = "move-number";
        number.textContent = `${Math.floor(i / 2) + 1}.`;
        const white = document.createElement("span");
        white.className = "move-san";
        white.textContent = history[i].san;
        movesEl.append(number, white);
        if (history[i + 1]) {
          const black = document.createElement("span");
          black.className = "move-san";
          black.textContent = history[i + 1].san;
          movesEl.append(black);
        }
      }
    }
    fenEl.textContent = game.fen();
    renderCaptured();
  }

  function renderCaptured() {
    const counts = { w: [], b: [] };
    const initial = {p:8,n:2,b:2,r:2,q:1};
    const current = { w:{p:0,n:0,b:0,r:0,q:0}, b:{p:0,n:0,b:0,r:0,q:0} };
    for (const row of game.board()) for (const p of row) if (p && p.type !== "k") current[p.color][p.type]++;
    const order = ["q","r","b","n","p"];
    for (const color of ["w","b"]) {
      for (const type of order) {
        const lost = initial[type] - current[color][type];
        for (let i = 0; i < lost; i++) counts[color].push(glyphs[color + type]);
      }
    }
    $("whiteCaptured").textContent = counts.b.join("");
    $("blackCaptured").textContent = counts.w.join("");
  }

  $("undoBtn").addEventListener("click", () => {
    const move = game.undo();
    if (move) {
      lastMove = game.history({ verbose: true }).slice(-1)[0] || null;
      if (lastMove) lastMove = { from:lastMove.from, to:lastMove.to };
      selected = null; legalTargets = []; renderBoard();
    }
  });
  $("newBtn").addEventListener("click", async () => {
    const dialog = $("newGameDialog");
    dialog.showModal();
    await new Promise(resolve => dialog.addEventListener("close", resolve, { once:true }));
    if (dialog.returnValue === "confirm") {
      game.reset(); selected = null; legalTargets = []; lastMove = null; renderBoard();
    }
  });
  $("flipBtn").addEventListener("click", () => { flipped = !flipped; renderBoard(); });
  $("themeBtn").addEventListener("click", () => document.body.classList.toggle("light"));
  $("copyPgnBtn").addEventListener("click", () => copyText(game.pgn(), "PGN copied"));
  $("copyFenBtn").addEventListener("click", () => copyText(game.fen(), "FEN copied"));

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      statusEl.textContent = label;
    } catch {
      statusEl.textContent = "Clipboard unavailable in this browser.";
    }
  }

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
    window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(console.warn));
  }

  renderBoard();
})();
