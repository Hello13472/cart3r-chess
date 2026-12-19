# CART3R CHESS — iPhone mobile website

A standalone, touch-friendly chess game designed for Safari on iPhone. It uses `chess.js` for legal move generation and game rules. It is an independent game and does not connect to or modify Chess.com.

## Features
- Responsive 8×8 touch chessboard
- Legal move highlighting and capture indicators
- Promotion choice (queen, rook, bishop, knight)
- Check, checkmate, stalemate and draw status
- Undo, new game and board flip
- Move history, PGN copy and FEN copy
- Dark/light themes
- PWA manifest and service-worker app shell

## Run locally
The chess rules library is loaded from cdnjs, so the first run needs an internet connection.

From this directory, start a local static server:

```bash
python3 -m http.server 8000
```

Open `http://localhost:8000` on the same computer. For an iPhone, the site must be hosted on an HTTPS web server reachable by the phone; `localhost` on your computer is not the iPhone.

## Publish for iPhone
1. Upload the contents of this folder to any static web host that provides HTTPS.
2. Open the HTTPS address in Safari on the iPhone.
3. Tap Share.
4. Choose **Add to Home Screen**.
5. Enable **Open as Web App** if that option is shown, then tap Add.

The app can be used in Safari without installing it. The home-screen version opens in an app-like window.

## Offline notes
The service worker caches the app shell and caches the chess.js CDN file after it has loaded successfully once. Initial installation and the first chess.js download require internet access. Offline support depends on the browser retaining the cache.

## Test checklist
- Start a new game and confirm White moves first.
- Play `e2-e4`, `e7-e5`, `g1-f3`.
- Try an illegal move and confirm it is not accepted.
- Undo a move and confirm the board returns to the previous position.
- Promote a pawn and test all four promotion choices.
- Test checkmate with `f2-f3`, `e7-e5`, `g2-g4`, `d8-h4`.
- Copy PGN and FEN.
- Flip the board and confirm legal moves still work.
- Add the site to the iPhone Home Screen and reopen it.

## Project structure
```text
cart3r_chess/
├── index.html
├── styles.css
├── app.js
├── manifest.webmanifest
├── sw.js
├── icons/
│   ├── icon-192.png
│   └── icon-512.png
└── README.md
```

## Security and privacy
No account, password, or personal data is requested. Game state stays in the current browser session and is not sent to a server by this application. The chess rules library is fetched from cdnjs. For production, self-host a reviewed copy of chess.js and pin its integrity hash to reduce reliance on a third-party CDN.

## License
Choose and include a license before public distribution.
