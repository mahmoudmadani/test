'use client';

import { useEffect, useState } from 'react';
import {
  onSnapshot,
  type DocumentData,
  type CollectionReference,
  type Query,
} from 'firebase/firestore';
import { errorEmitter } from '../error-emitter';
import { FirestorePermissionError } from '../errors';

export function useCollection(q: Query | CollectionReference | null) {
  const [data, setData] = useState<DocumentData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    if (!q) {
      setLoading(false);
      setData([]);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = onSnapshot(
      q,
      (querySnapshot) => {
        const docs: DocumentData[] = [];
        querySnapshot.forEach((doc) => {
          docs.push({ id: doc.id, ...doc.data() });
        });
        setData(docs);
        setLoading(false);
      },
      (err) => {
        // Emit a contextual error for permission issues
        const permissionError = new FirestorePermissionError({
            path: 'path' in q ? q.path : 'Unknown collection path',
            operation: 'list',
        });
        errorEmitter.emit('permission-error', permissionError);

        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [q]);

  return { data, loading, error };
}
