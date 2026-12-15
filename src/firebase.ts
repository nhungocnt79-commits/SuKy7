import { getApp, getApps, initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyCh4EQIjhzoNmc1NS0s6yZ_oek_OWqKrnI',
  authDomain: 'suky7-alp.firebaseapp.com',
  projectId: 'suky7-alp',
  storageBucket: 'suky7-alp.firebasestorage.app',
  messagingSenderId: '903968681895',
  appId: '1:903968681895:web:27fa86433fbc9e9ec21082',
};

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
