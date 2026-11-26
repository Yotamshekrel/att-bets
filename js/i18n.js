// Hebrew / English strings + language switching (RTL aware).

const LANG_KEY = 'attbets.lang';

const STRINGS = {
  he: {
    appName: 'AT&T Bets',
    tagline: 'מה המנכ״ל הולך להגיד? 🎤',
    loginSub: 'מהמרים, מנחשים, מתפללים. 100 מטבעות לכל אחד — בואו נראה מי באמת מכיר את ההנהלה.',
    loginGoogle: 'כניסה עם Google',
    loginNote: 'זה משחק. המטבעות שווים בדיוק כמו הסטוק אופציות שלכם 😅',
    onboardTitle: 'רגע לפני שמתחילים',
    onboardSub: 'בחרו כינוי ותמונה — ככה כולם יידעו מי צדק',
    nickname: 'כינוי',
    nicknamePh: 'למשל: הנביא מקומה 4',
    changePhoto: 'החלפת תמונה',
    useGoogle: 'תמונה מגוגל',
    letsGo: 'קדימה, תנו לי 100 מטבעות! 🪙',
    save: 'שמירה',
    cancel: 'ביטול',
    tabBets: 'הימורים',
    tabBoard: 'טבלה',
    tabMine: 'שלי',
    tabAdmin: 'ניהול',
    newPrediction: 'ניחוש חדש',
    newPredTitle: 'מה לדעתך יקרה בשיחה?',
    newPredPh: 'למשל: יכריזו על מיזוג עם…',
    quickIdeas: 'רעיונות מהירים',
    publish: 'פרסום ניחוש 🚀',
    yes: 'יקרה',
    no: 'לא יקרה',
    yesShort: 'כן',
    noShort: 'לא',
    pool: 'בקופה',
    betOn: 'מהמרים על',
    amount: 'כמה מטבעות?',
    allIn: 'ALL IN 🔥',
    potential: 'אם צדקת תקבל/י',
    placeBet: 'שים/י את ההימור',
    firstTakesAll: 'ראשון/ה לוקח/ת הכל',
    by: 'מאת',
    empty: 'עוד אין ניחושים. תהיו הראשונים לפתוח את הקופה!',
    emptyMine: 'עוד לא הימרת על כלום. מה, פוחד/ת? 🐔',
    statusOpen: 'ההימורים פתוחים',
    statusLocked: '🔒 ההימורים נסגרו — השיחה בעיצומה',
    statusDone: '🏁 התוצאות פורסמו!',
    callIn: 'השיחה מתחילה בעוד',
    callSoon: 'השיחה מתחילה ממש עכשיו!',
    happened: 'קרה ✅',
    notHappened: 'לא קרה ❌',
    voided: 'בוטל ↩️',
    youWon: 'זכית',
    youLost: 'הפסדת',
    pending: 'ממתין',
    wallet: 'מטבעות',
    rank: 'מקום',
    live: 'LIVE',
    feedBet: '{name} שם/ה {amount} על {side}',
    toastBet: 'ההימור נקלט! בהצלחה 🍀',
    toastPred: 'הניחוש פורסם 🎉',
    toastSaved: 'נשמר ✔',
    errGeneric: 'משהו השתבש, נסו שוב',
    errNoCoins: 'אין מספיק מטבעות',
    errClosed: 'ההימורים סגורים כרגע',
    errName: 'כינוי צריך להיות 2–24 תווים',
    errText: 'הניחוש צריך להיות 3–140 תווים',
    errLogin: 'ההתחברות נכשלה. אם חלון לא נפתח — אשרו חלונות קופצים',
    signOut: 'התנתקות',
    editProfile: 'עריכת פרופיל',
    adminTitle: 'לוח בקרה',
    adminCall: 'מועד השיחה',
    adminPhase: 'מצב ההימורים',
    phaseOpen: 'פתוח',
    phaseLocked: 'נעול',
    phaseDone: 'סיום',
    adminResolve: 'מה קרה בפועל?',
    adminVoid: 'ביטול והחזר',
    adminDelete: 'מחיקה',
    adminEdit: 'עריכה',
    adminEditPrompt: 'הנוסח החדש של הניחוש:',
    adminClaim: 'אני המנהל/ת — תפסו לי את הכיסא',
    adminClaimed: 'את/ה המנהל/ת עכשיו 👑',
    confirmResolve: 'לסגור את "{text}" כ-{outcome}? אי אפשר לבטל.',
    confirmDelete: 'למחוק? אם יש הימורים, כולם יקבלו החזר.',
    resolved: 'סוגר וחולק ✔',
    soundOn: 'סאונד',
    howTitle: 'איך זה עובד?',
    how: 'כל אחד מפרסם ניחוש. כולם יכולים לשים מטבעות על "יקרה" או "לא יקרה". אחרי השיחה, הקופה של הצד המפסיד מתחלקת בין הצודקים לפי גובה ההימור. ככל שהצד שלך פחות פופולרי — הזכייה גדולה יותר.',
  },
  en: {
    appName: 'AT&T Bets',
    tagline: "What's the CEO gonna say? 🎤",
    loginSub: 'Guess, bet, pray. Everyone gets 100 coins — let’s see who really knows leadership.',
    loginGoogle: 'Sign in with Google',
    loginNote: 'It’s a game. The coins are worth exactly as much as your stock options 😅',
    onboardTitle: 'One sec before we start',
    onboardSub: 'Pick a nickname and a photo so everyone knows who called it',
    nickname: 'Nickname',
    nicknamePh: 'e.g. The Oracle of Floor 4',
    changePhoto: 'Change photo',
    useGoogle: 'Google photo',
    letsGo: 'Give me my 100 coins! 🪙',
    save: 'Save',
    cancel: 'Cancel',
    confirm: 'Confirm',
    confirm: 'Confirm',
    tabBets: 'Bets',
    tabBoard: 'Board',
    tabMine: 'Mine',
    tabAdmin: 'Admin',
    newPrediction: 'New guess',
    newPredTitle: 'What do you think will happen?',
    newPredPh: 'e.g. They’ll announce a merger with…',
    quickIdeas: 'Quick ideas',
    publish: 'Publish guess 🚀',
    yes: 'Will happen',
    no: "Won't happen",
    yesShort: 'YES',
    noShort: 'NO',
    pool: 'in pot',
    betOn: 'Betting on',
    amount: 'How many coins?',
    allIn: 'ALL IN 🔥',
    potential: 'If you’re right you get',
    placeBet: 'Place bet',
    firstTakesAll: 'First one takes all',
    by: 'by',
    empty: 'No guesses yet. Be the first to open the pot!',
    emptyMine: 'You haven’t bet on anything yet. Scared? 🐔',
    statusOpen: 'Betting is open',
    statusLocked: '🔒 Betting closed — call in progress',
    statusDone: '🏁 Results are in!',
    callIn: 'Call starts in',
    callSoon: 'Call is starting right now!',
    happened: 'Happened ✅',
    notHappened: "Didn't happen ❌",
    voided: 'Voided ↩️',
    youWon: 'Won',
    youLost: 'Lost',
    pending: 'Pending',
    wallet: 'coins',
    rank: 'Rank',
    live: 'LIVE',
    feedBet: '{name} put {amount} on {side}',
    toastBet: 'Bet placed! Good luck 🍀',
    toastPred: 'Guess published 🎉',
    toastSaved: 'Saved ✔',
    errGeneric: 'Something went wrong, try again',
    errNoCoins: 'Not enough coins',
    errClosed: 'Betting is closed right now',
    errName: 'Nickname must be 2–24 characters',
    errText: 'Guess must be 3–140 characters',
    errLogin: 'Sign-in failed. If no window opened, allow pop-ups',
    signOut: 'Sign out',
    editProfile: 'Edit profile',
    adminTitle: 'Control room',
    adminCall: 'Call time',
    adminPhase: 'Betting state',
    phaseOpen: 'Open',
    phaseLocked: 'Locked',
    phaseDone: 'Done',
    adminResolve: 'What actually happened?',
    adminVoid: 'Void & refund',
    adminDelete: 'Delete',
    adminEdit: 'Edit',
    adminEditPrompt: 'New wording for this guess:',
    adminClaim: "I'm the admin — claim the seat",
    adminClaimed: "You're the admin now 👑",
    confirmResolve: 'Close "{text}" as {outcome}? This can’t be undone.',
    confirmDelete: 'Delete? If there are bets, everyone gets refunded.',
    resolved: 'Settled & paid ✔',
    soundOn: 'Sound',
    howTitle: 'How does it work?',
    how: 'Anyone posts a guess. Everyone can put coins on “will happen” or “won’t happen”. After the call, the losing side’s pot is split among the winners by stake. The less popular your side, the bigger the win.',
  },
};

const readStoredLang = () => {
  try {
    return localStorage.getItem(LANG_KEY);
  } catch {
    return null;
  }
};

let current = readStoredLang() === 'en' ? 'en' : 'he';

export const getLang = () => current;

/** Translate a key, replacing {placeholders} with vars. */
export function t(key, vars = {}) {
  const template = STRINGS[current][key] ?? STRINGS.he[key] ?? key;
  return Object.entries(vars).reduce((s, [k, v]) => s.replaceAll(`{${k}}`, String(v)), template);
}

export function applyLang() {
  document.documentElement.lang = current;
  document.documentElement.dir = current === 'he' ? 'rtl' : 'ltr';
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => {
    el.placeholder = t(el.dataset.i18nPh);
  });
}

export function setLang(lang) {
  current = lang === 'en' ? 'en' : 'he';
  try {
    localStorage.setItem(LANG_KEY, current);
  } catch {
    // Storage blocked (private mode) — language still applies for this visit.
  }
  applyLang();
}

export const QUICK_IDEAS = {
  he: [
    '😬 יכריזו על גל פיטורים',
    '🤝 מיזוג או רכישה של חברה',
    '🔀 מבנה ארגוני חדש',
    '👋 המנכ״ל מודיע שהוא עוזב',
    '💰 בונוס לכל העובדים',
    '🏢 חזרה למשרד 5 ימים בשבוע',
    '🤖 אסטרטגיית AI חדשה',
    '🚪 סגירה או העברה של אתר',
    '😴 סתם עדכון רבעוני משעמם',
  ],
  en: [
    '😬 They announce layoffs',
    '🤝 A merger or acquisition',
    '🔀 A new org structure',
    '👋 The CEO announces they’re leaving',
    '💰 A bonus for all employees',
    '🏢 Back to office 5 days a week',
    '🤖 A brand-new AI strategy',
    '🚪 A site is closing or moving',
    '😴 Just a boring quarterly update',
  ],
};
