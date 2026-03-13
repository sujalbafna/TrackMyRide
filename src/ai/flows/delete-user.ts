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
      try {
        await getAuth().deleteUser(uid);
      } catch (authError: any) {
        // If the user is already gone from Auth, we consider this a partial success
        // because the Firestore "ghost" record was successfully removed.
        if (authError.code === 'auth/user-not-found') {
          return {
            success: true,
            message: 'Database records removed. (Authentication account was already missing).',
          };
        }
        throw authError; // Re-throw if it's a different error
      }

      return {
        success: true,
        message: `Successfully deleted all records and authentication for user ${uid}.`,
      };
    } catch (error: any) {
      console.error('Error during full user deletion:', error);
      return {
        success: false,
        message: `Failed to delete user: ${error.message || 'Unknown error'}`,
      };
    }
  }
);
