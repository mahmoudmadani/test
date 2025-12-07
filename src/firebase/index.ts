'use client';

import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import { getFirestore, type Firestore } from 'firebase/firestore';
import { getAuth, type Auth } from 'firebase/auth';
import { getDatabase, type Database } from 'firebase/database';
import { firebaseConfig } from './config';
import { FirebaseProvider, useFirebase, useFirebaseApp, useAuth, useFirestore, useDatabase } from './provider';
import { FirebaseClientProvider } from './client-provider';
import { useUser } from './auth/use-user';
import { useCollection } from './firestore/use-collection';
import { useDoc } from './firestore/use-doc';
import { useMemoFirebase } from './use-memo-firebase';

let firebaseApp: FirebaseApp;

// Check if Firebase has already been initialized
if (getApps().length === 0) {
  firebaseApp = initializeApp(firebaseConfig);
} else {
  firebaseApp = getApp();
}

const auth: Auth = getAuth(firebaseApp);
const firestore: Firestore = getFirestore(firebaseApp);
const database: Database = getDatabase(firebaseApp);

// No-op function for the old initialization logic
const initializeFirebase = () => {
  return { firebaseApp, auth, firestore };
};


export {
  initializeFirebase,
  firebaseApp,
  auth,
  firestore,
  database,
  FirebaseProvider,
  FirebaseClientProvider,
  useFirebase,
  useFirebaseApp,
  useAuth,
  useFirestore,
  useDatabase,
  useUser,
  useCollection,
  useDoc,
  useMemoFirebase,
};
