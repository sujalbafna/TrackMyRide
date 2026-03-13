'use server';

/**
 * @fileOverview A Genkit flow for deleting a Firebase Authentication user and all their Firestore data.
 *
 * - deleteUser - Deletes a user from Firebase Auth and cleans up all related Firestore collections.
 * - DeleteUserInput - Input type for the flow.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';

// Initialize Firebase Admin SDK if not already initialized
if (!getApps().length) {
  initializeApp();
}

const DeleteUserInputSchema = z.object({
  uid: z.string().min(1, 'A user ID is required.'),
});
export type DeleteUserInput = z.infer<typeof DeleteUserInputSchema>;

export async function deleteUser(input: DeleteUserInput): Promise<{ success: boolean; message: string }> {
  return deleteUserFlow(input);
}

const deleteUserFlow = ai.defineFlow(
  {
    name: 'deleteUserFlow',
    inputSchema: DeleteUserInputSchema,
    outputSchema: z.object({
      success: z.boolean(),
      message: z.string(),
    }),
  },
  async (input) => {
    try {
      const uid = input.uid;
      const db = getFirestore();
      const batch = db.batch();

      // 1. Prepare deletion of related Firestore records
      // We clean up all collections where this user might have data
      const collectionsToClean = [
          { name: 'fees', field: 'studentId' },
          { name: 'attendance', field: 'userId' },
          { name: 'notifications', field: 'userId' },
          { name: 'sosAlerts', field: 'userId' },
      ];

      for (const coll of collectionsToClean) {
          const snapshot = await db.collection(coll.name).where(coll.field, '==', uid).get();
          snapshot.forEach(doc => batch.delete(doc.ref));
      }

      // Delete the main user profile
      batch.delete(db.collection('users').doc(uid));

      // 2. Commit Firestore deletions
      await batch.commit();

      // 3. Delete from Firebase Authentication
      await getAuth().deleteUser(uid);

      return {
        success: true,
        message: `Successfully deleted all database records and authentication for user ${uid}.`,
      };
    } catch (error: any) {
      console.error('Error during full user deletion:', error);
      
      let errorMessage = 'An unknown error occurred while deleting the user data.';
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'This user does not have an authentication account, but their database records (if any) were processed.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      return {
        success: false,
        message: `Failed to delete user: ${errorMessage}`,
      };
    }
  }
);
