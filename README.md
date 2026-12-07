# MiniGames

A collection of small games with a shared coin economy and leaderboards. Plays in any browser and installs like an app on phones and computers.

## How it works
- Everyone starts with **100 coins**.
- Before each game you **place a bet**. Win and you gain the bet, lose and you pay it, draw and it is refunded.
- Broke (0 coins)? Claim 50 rescue coins to keep playing.
- **Every game has a leaderboard** (per-game wins, losses, draws, net coins) plus a global Richest board.

## Games
- **Tic Tac Toe** (`games/tictactoe`): vs Bot (easy, medium, unbeatable) or vs a friend on the same device.

## Play in the browser
Turn on GitHub Pages (Settings, Pages, branch `main`, folder `/`) and open `https://<your-username>.github.io/MiniGames/`.

## Install as an app
- **Android / Chrome / Edge:** open the site and tap **Install** in the banner (or browser menu, Install app).
- **iPhone / iPad (Safari):** tap **Share**, then **Add to Home Screen**.
- **Desktop:** click the install icon in the address bar.

Once installed it opens full screen and works offline.

## Adding a new game
Include `shared/style.css` and `shared/wallet.js` (this also makes the page installable), then use:
- `MG.get(name)` / `MG.coins(name)` to read a balance
- `MG.settle('game-id', name, 'win' | 'loss' | 'draw', bet)` when a round ends
- `MG.mountLeaderboard(element, 'game-id')` to show that game's leaderboard
- Add the new page to `ASSETS` in `sw.js` so it works offline.

Note: coins and leaderboards are saved in each browser (localStorage), so they are per device.
