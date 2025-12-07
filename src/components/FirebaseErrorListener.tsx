'use client';

import { useEffect, useCallback } from 'react';
import { useToast } from '@/hooks/use-toast';
import { errorEmitter } from '@/firebase/error-emitter';
import type { FirestorePermissionError } from '@/firebase/errors';
import { isLocal } from '@/lib/utils';


function createErrorToast(error: FirestorePermissionError) {
  const isDev = isLocal();

  if (isDev) {
    // In development, throw the error to show the Next.js error overlay
    // This provides the best developer experience for debugging security rules.
    throw error;
  } else {
    // In production, show a user-friendly toast notification.
    const { toast } = useToast();
    toast({
      variant: 'destructive',
      title: 'Permission Denied',
      description: 'You do not have permission to perform this action.',
    });
  }
}

export function FirebaseErrorListener() {
  const { toast } = useToast();

  const handlePermissionError = useCallback((error: FirestorePermissionError) => {
    console.error("Caught a Firestore permission error:", error); // Log for debugging
    createErrorToast(error);
  }, [toast]);


  useEffect(() => {
    errorEmitter.on('permission-error', handlePermissionError);

    return () => {
      errorEmitter.off('permission-error', handlePermissionError);
    };
  }, [handlePermissionError]);

  return null;
}
