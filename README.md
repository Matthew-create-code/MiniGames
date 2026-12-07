# MiniGames

A collection of small browser games with a shared coin economy and leaderboards.

## How it works
- Everyone starts with **100 coins**.
- Before each game you **place a bet**. Win and you gain the bet, lose and you pay it, draw and it is refunded.
- Broke (0 coins)? Claim 50 rescue coins to keep playing.
- **Every game has a leaderboard** (per-game wins, losses, draws, net coins) plus a global Richest board.

## Games
- **Tic Tac Toe** (`games/tictactoe`): vs Bot (easy, medium, unbeatable) or vs a friend on the same device.

## Adding a new game
Include `shared/style.css` and `shared/wallet.js`, then use:
- `MG.get(name)` / `MG.coins(name)` to read a balance
- `MG.settle('game-id', name, 'win' | 'loss' | 'draw', bet)` when a round ends
- `MG.mountLeaderboard(element, 'game-id')` to show that game's leaderboard

## Play
Open `index.html`, or enable GitHub Pages (Settings, Pages, branch `main`) to play online.

Note: coins and leaderboards are saved in each browser (localStorage), so they are per device.
