# MiniGames

Small games with accounts, coins, bets and leaderboards. Plays in any browser and installs like an app on phones and computers.

Play: https://matthew-create-code.github.io/MiniGames/

## How it works
- Players **sign in** (Google), then pick a **display name**, a unique **username** and enter a **birthdate**.
- Usernames are unique and not case sensitive. If "Matthew" exists, nobody else can take "matthew".
- **Ages 9 and up only.** Under 9 gets no account. Only the age group (9-12, 13-17, 18+) is saved, never the birthdate.
- Everyone starts with **100 coins**. The bet is taken when the game starts. The winner gets both bets, a draw returns them.
- Out of coins? Claim 50 free coins.
- **Daily rewards:** the Daily button gives a prize every 24 hours (coins, gems and free bets) for 7 days, then starts again at day 1.
- **Free bets** can be used in Tic Tac Toe. You cannot lose coins on one, and a win pays the bet once.
- **Gems** are collected for now. Nothing spends them yet.
- **Every game has a leaderboard** (wins, losses, draws, net coins) plus a global Richest board.

## Games
- **Memory**: match 8 pairs. No bet. Every win rolls a prize of 1 to 100,000,000 coins. The top prize is a 0.1% Jackpot.
- **Tic Tac Toe**: against a bot (easy, medium, unbeatable), or against a friend online. One person makes a game and shares the 5-character code, the other joins with it.

## Turn on real accounts (one-time setup)
Until this is done the site runs in **demo mode**: a fake sign-in where accounts only exist in the browser they were made in.

1. Go to https://console.firebase.google.com and create a project (free Spark plan is enough).
2. **Build > Authentication > Get started > Sign-in method > Google > Enable.**
3. Authentication > **Settings > Authorized domains > Add domain**: `matthew-create-code.github.io`.
4. **Build > Firestore Database > Create database** (production mode, any region).
5. Firestore > **Rules**: paste the contents of `firestore.rules` from this repo and **Publish**. Do this again whenever `firestore.rules` changes.
6. **Project settings > General > Your apps > Web (`</>`)**: register an app and copy the `firebaseConfig` values.
7. Put them in `shared/firebase-config.js` (the file explains the format) and commit.

## Install as an app
- **Android / Chrome / Edge:** open the site and tap **Install** in the banner (or browser menu, Install app).
- **iPhone / iPad (Safari):** tap **Share**, then **Add to Home Screen**.
- **Desktop:** click the install icon in the address bar.

## Adding a new game
Include these scripts, in this order, on the page:
`shared/firebase-config.js`, `shared/rules.js`, `shared/backend-local.js`, `shared/backend-firebase.js`, `shared/account.js`, `shared/pwa.js`

Then, once `MG.ready` resolves (the player is signed in):
- `MG.me()` / `MG.coins()` read the player and balance
- `MG.stake('game-id', bet)` takes the bet when a round starts, `MG.settle('win' | 'loss' | 'draw')` ends it
- `MG.mountLeaderboard(element, 'game-id')` shows that game's leaderboard
- `MG.rooms` has create / join / watch / move for online games with a friend
- Add the new page to `ASSETS` in `sw.js` so it works offline.

## Known limits
- Coins are for fun only and are not real money. Because the game runs in the browser, a determined cheater could edit their own coins; the Firestore rules cap how much a single change can move.
- A birthdate can be typed falsely, so the age check is an honest-answer check, not verification.
- Children under 13 in the US are covered by COPPA, and Google accounts for under-13s are normally parent-managed. Check the rules that apply to you before opening this to young children.
- There is no profanity filter on usernames or display names yet.
