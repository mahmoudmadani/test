'use client';

import { useEffect, useState, useCallback } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { useAuth, useFirestore } from '..';
import { UserProfile } from '@/types';

export function useUser() {
  const [user, setUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [claimsLoading, setClaimsLoading] = useState(true);
  const auth = useAuth();
  const firestore = useFirestore();

  const refreshUserToken = useCallback(async (currentUser: User) => {
    try {
      await currentUser.getIdToken(); // Use cached token to avoid quota issues
      return true;
    } catch (error) {
      console.error('Error refreshing user token:', error);
      return false;
    } finally {
      setClaimsLoading(false);
    }
  }, []);

  // 1. Listen for Auth Changes
  useEffect(() => {
    if (!auth) {
      setLoading(false);
      setClaimsLoading(false);
      return;
    }

    const unsubscribeAuth = onAuthStateChanged(auth, (authUser) => {
      setUser(authUser);

      if (authUser) {
        setClaimsLoading(true);
        refreshUserToken(authUser);
      } else {
        setUserProfile(null);
        setLoading(false);
        setClaimsLoading(false);
      }
    });

    return () => unsubscribeAuth();
  }, [auth, refreshUserToken]);

  // 2. Listen for User Profile Changes (Only when user is logged in)
  useEffect(() => {
    if (!firestore || !user) {
      return;
    }

    // We only set loading to true if we don't have a profile yet to avoid flickering
    if (!userProfile) setLoading(true);

    const userDocRef = doc(firestore, 'users', user.uid);

    const unsubscribeProfile = onSnapshot(userDocRef, (docSnap) => {
      if (docSnap.exists()) {
        setUserProfile(docSnap.data() as UserProfile);
      } else {
        setUserProfile(null);
      }
      setLoading(false);
    }, (error) => {
      console.error("Error listening to user profile:", error);
      // Don't clear profile on error, just stop loading
      setLoading(false);
    });

    return () => unsubscribeProfile();
  }, [firestore, user]);

  const finalLoadingState = loading || claimsLoading;

  return {
    user,
    userProfile,
    loading: finalLoadingState,
    profileLoading: loading, // Original loading for profile data
    claimsLoading, // Specific loading for token/claims
    emailVerified: !!user?.emailVerified
  };
}
