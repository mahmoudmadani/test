
'use server';

import * as functions from 'firebase-functions/v1';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { initializeApp, getApps } from 'firebase-admin/app';

// Initialize Firebase Admin SDK if not already initialized
if (getApps().length === 0) {
  initializeApp();
}

const db = getFirestore();

/**
 * A Cloud Function that triggers whenever a new rating is created.
 * It automatically calculates and updates the average rating and rating count
 * on the corresponding property document.
 */
export const onRatingCreated = functions.firestore
  .document('properties/{governorate}/listings/{propertyId}/ratings/{ratingId}')
  .onCreate(async (snapshot: any, context: any) => {
    const { governorate, propertyId } = context.params;
    const ratingData = snapshot.data();
    const newRating = ratingData.rating as number;

    if (typeof newRating !== 'number' || newRating < 1 || newRating > 5) {
      console.log(`Invalid rating value: ${newRating}. Aborting update.`);
      return null;
    }

    const propertyRef = db.collection('properties').doc(governorate).collection('listings').doc(propertyId);

    try {
      await db.runTransaction(async (transaction: any) => {
        const propertyDoc = await transaction.get(propertyRef);
        if (!propertyDoc.exists) {
          throw new Error(`Property ${propertyId} not found in ${governorate}.`);
        }

        const propertyData = propertyDoc.data()!;

        // Use current values or default to 0 if they don't exist
        const currentRatingCount = (propertyData.ratingCount || 0) as number;
        const currentAverageRating = (propertyData.averageRating || 0) as number;

        // Calculate the new average
        const newRatingCount = currentRatingCount + 1;
        const newAverageRating =
          ((currentAverageRating * currentRatingCount) + newRating) / newRatingCount;

        // Update the property document
        transaction.update(propertyRef, {
          ratingCount: newRatingCount,
          averageRating: newAverageRating,
        });
      });

      console.log(`Successfully updated rating for property ${propertyId}. New average: ${'...'} `);
    } catch (error) {
      console.error(`Failed to update rating for property ${propertyId}:`, error);
      // We don't re-throw the error, just log it. The rating is already saved.
    }
    return null;
  });
