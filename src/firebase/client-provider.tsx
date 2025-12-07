'use client';

import { firebaseApp, auth, firestore, database, FirebaseProvider } from '.';
import type { ReactNode } from 'react';

// This provider passes the already-initialized Firebase services
// to the context provider. No state or effects are needed here.
export const FirebaseClientProvider = ({ children }: { children: ReactNode }) => {
  return (
    <FirebaseProvider
      firebaseApp={firebaseApp}
      firestore={firestore}
      auth={auth}
      database={database}
    >
      {children}
    </FirebaseProvider>
  );
};
