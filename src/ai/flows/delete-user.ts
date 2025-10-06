'use server';

/**
 * @fileOverview A Genkit flow for deleting a Firebase Authentication user.
 *
 * - deleteUser - Deletes a user from Firebase Auth without touching Firestore data.
 * - DeleteUserInput - Input type for the flow.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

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
      await getAuth().deleteUser(input.uid);
      return {
        success: true,
        message: `Successfully deleted authentication account for user ${input.uid}.`,
      };
    } catch (error: any) {
      console.error('Error deleting user from Firebase Auth:', error);
      
      let errorMessage = 'An unknown error occurred while deleting the user.';
      if (error.code === 'auth/user-not-found') {
        errorMessage = 'This user does not have an authentication account or it has already been deleted.';
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      // We still return success:false instead of throwing, so the client can handle it gracefully.
      return {
        success: false,
        message: `Failed to delete user: ${errorMessage}`,
      };
    }
  }
);
