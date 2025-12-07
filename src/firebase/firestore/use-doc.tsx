'use client';

import { useEffect, useState, useRef } from 'react';
import {
  onSnapshot,
  type DocumentData,
  type DocumentReference,
  type Unsubscribe,
  type DocumentSnapshot,
} from 'firebase/firestore';
import { errorEmitter } from '../error-emitter';
import { FirestorePermissionError } from '../errors';

interface UseDocOptions {
    onSnapshot?: (docSnap: DocumentSnapshot<DocumentData>) => void;
    onError?: (error: Error) => void;
}


export function useDoc(ref: DocumentReference | null, options?: UseDocOptions) {
  const [data, setData] = useState<DocumentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  }, [options]);

  useEffect(() => {
    if (!ref) {
      setLoading(false);
      setData(null);
      return;
    }

    setLoading(true);

    const unsubscribe: Unsubscribe = onSnapshot(
      ref,
      (docSnap) => {
        if (docSnap.exists()) {
          setData({ id: docSnap.id, ...docSnap.data() });
        } else {
          setData(null); // Document does not exist
        }
        if (optionsRef.current?.onSnapshot) {
            optionsRef.current.onSnapshot(docSnap);
        }
        setLoading(false);
      },
      (err) => {
        if (optionsRef.current?.onError) {
            optionsRef.current.onError(err);
        } else {
            // Default behavior: emit a contextual error for permission issues
            const permissionError = new FirestorePermissionError({
                path: ref.path,
                operation: 'get',
            });
            errorEmitter.emit('permission-error', permissionError);
        }
        setError(err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [ref]);

  return { data, loading, error };
}
