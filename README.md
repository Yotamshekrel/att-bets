# AT&T Bets 🪙

A just-for-fun prediction game for the all-hands call: what's the CEO going to say?
Sign in with Google, pick a nickname + photo, get 100 coins and bet YES/NO on anyone's predictions.
After the call the admin marks what happened, and the losing side's coins are split among the winners in proportion to their stakes.

- Static site (GitHub Pages) + Firebase (Google Auth + Firestore, live updates)
- Hebrew / English toggle, mobile-first
- Coin integrity enforced server-side in `firestore.rules`

## Admin
Open the site with `?admin`, sign in, tap your avatar → **claim the seat** (only works once).
The 👑 tab then lets you set the call time, lock betting, and resolve predictions.

## Dev
```bash
npm install
npm test             # payout math
npm run test:rules   # security rules in the emulator (needs Java)
firebase emulators:start --only auth,firestore   # then open http://localhost:5173/?emu
npm run serve
```
