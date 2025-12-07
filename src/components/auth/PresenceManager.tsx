// src/components/auth/PresenceManager.tsx
'use client';
import { useEffect, useRef } from 'react';
import { useUser, useDatabase } from '@/firebase';
import { ref, onValue, onDisconnect, set, serverTimestamp } from 'firebase/database';

export function PresenceManager() {
    const { user, userProfile } = useUser();
    const database = useDatabase();
    const isOnlineForDatabase = useRef(false);

    useEffect(() => {
        if (!user || !userProfile || !database) {
            return;
        }

        // Create a reference for this user's online status
        const userStatusDatabaseRef = ref(database, '/status/' + user.uid);

        // We'll create a reference to the special '.info/connected' path in Realtime Database.
        // This is a special location that is `true` when the client is connected and `false` when it is not.
        const connectedRef = ref(database, '.info/connected');

        const unsubscribe = onValue(connectedRef, (snap) => {
            // This is the core of the presence system.
            // If we're not connected, we don't do anything.
            if (snap.val() === false) {
                isOnlineForDatabase.current = false;
                return;
            };

            // If we are connected, we want to set up an `onDisconnect` hook.
            // This tells the Realtime Database server to update a value when the client disconnects.
            onDisconnect(userStatusDatabaseRef).set({
                state: 'offline',
                last_changed: serverTimestamp(),
                name: `${userProfile.firstName} ${userProfile.lastName}`,
                role: userProfile.role
            }).then(() => {
                // Now that our `onDisconnect` hook is all set up, we can safely set our own online status.
                set(userStatusDatabaseRef, {
                    state: 'online',
                    last_changed: serverTimestamp(),
                    name: `${userProfile.firstName} ${userProfile.lastName}`,
                    role: userProfile.role
                }).catch((err) => {
                    console.warn("Presence set error (likely permission denied):", err);
                });
                isOnlineForDatabase.current = true;
            }).catch((err) => {
                console.warn("Presence onDisconnect error (likely permission denied):", err);
            });
        });

        return () => {
            unsubscribe();
            // If the component unmounts, it's a good idea to set the user's status to offline.
            if (isOnlineForDatabase.current) {
                set(userStatusDatabaseRef, {
                    state: 'offline',
                    last_changed: serverTimestamp(),
                    name: `${userProfile.firstName} ${userProfile.lastName}`,
                    role: userProfile.role
                }).catch((err) => {
                    console.warn("Presence cleanup error:", err);
                });
            }
        };
    }, [user, userProfile, database]);

    return null; // This component does not render anything.
}
