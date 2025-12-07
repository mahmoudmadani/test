'use client';
import { createContext, useContext, ReactNode } from 'react';
import type { FirebaseApp } from 'firebase/app';
import type { Auth } from 'firebase/auth';
import type { Firestore } from 'firebase/firestore';
import type { Database } from 'firebase/database';
import { FirebaseErrorListener } from '@/components/FirebaseErrorListener';

interface FirebaseContextType {
  firebaseApp: FirebaseApp | null;
  auth: Auth | null;
  firestore: Firestore | null;
  database: Database | null;
}

const FirebaseContext = createContext<FirebaseContextType>({
  firebaseApp: null,
  auth: null,
  firestore: null,
  database: null,
});

export const FirebaseProvider = ({
  children,
  firebaseApp,
  auth,
  firestore,
  database,
}: {
  children: ReactNode;
  firebaseApp: FirebaseApp;
  auth: Auth;
  firestore: Firestore;
  database: Database;
}) => {
  return (
    <FirebaseContext.Provider value={{ firebaseApp, auth, firestore, database }}>
      <FirebaseErrorListener />
      {children}
    </FirebaseContext.Provider>
  );
};

export const useFirebase = () => {
    const context = useContext(FirebaseContext);
    if (context === undefined) {
        throw new Error('useFirebase must be used within a FirebaseProvider');
    }
    return context;
};

export const useFirebaseApp = () => {
  const context = useContext(FirebaseContext);
  if (!context) throw new Error("useFirebaseApp must be used within a FirebaseProvider");
  return context.firebaseApp;
};

export const useAuth = () => {
  const context = useContext(FirebaseContext);
  if (!context) throw new Error("useAuth must be used within a FirebaseProvider");
  return context.auth;
};

export const useFirestore = () => {
  const context = useContext(FirebaseContext);
  if (!context) throw new Error("useFirestore must be used within a FirebaseProvider");
  return context.firestore;
};

export const useDatabase = () => {
    const context = useContext(FirebaseContext);
    if (!context) throw new Error("useDatabase must be used within a FirebaseProvider");
    return context.database;
}
