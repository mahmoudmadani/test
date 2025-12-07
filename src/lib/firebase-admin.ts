
import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';

// This is a separate, server-only Firebase initialization.
// It uses environment variables that are only available on the server.
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: 'aqarat-ca877.firebaseapp.com',
  projectId: 'aqarat-ca877',
  storageBucket: 'aqarat-ca877.firebasestorage.app',
  messagingSenderId: '953954255123',
  appId: '1:953954255123:web:0a6b1abd6c75acb53d1ae6'
};


let serverApp: FirebaseApp;
let firestore: Firestore;

export function initializeServerApp() {
  if (getApps().find(app => app.name === 'server-app')) {
    serverApp = getApp('server-app');
  } else {
    serverApp = initializeApp(firebaseConfig, 'server-app');
  }
  
  firestore = getFirestore(serverApp);

  return { serverApp, firestore };
}
