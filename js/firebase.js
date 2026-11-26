// Firebase bootstrap. The web config is public by design; access is enforced by firestore.rules.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import {
  getAuth, GoogleAuthProvider, connectAuthEmulator,
} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, connectFirestoreEmulator } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyBBUgvzSBOwUXH3u8aaXbPE5MWJs-n3hvo',
  authDomain: 'att-bets-9302.firebaseapp.com',
  projectId: 'att-bets-9302',
  storageBucket: 'att-bets-9302.firebasestorage.app',
  messagingSenderId: '1007527662061',
  appId: '1:1007527662061:web:17019938410a321b5ed7e4',
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
// Local testing only: http://localhost:5173/?emu talks to the Firebase emulators (fake Google login).
const useEmulators = location.hostname === 'localhost' && new URLSearchParams(location.search).has('emu');
if (useEmulators) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}

export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
