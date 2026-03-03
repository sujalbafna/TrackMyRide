
import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Generates a deterministic 4-digit code based on a user ID and current date.
 * This code rotates daily.
 */
export function generateDailyCode(uid: string) {
  const date = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
  const str = uid + date;
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash) + str.charCodeAt(i);
    hash |= 0; // Convert to 32bit integer
  }
  // Ensure it's a 4 digit number between 1000 and 9999
  return (Math.abs(hash) % 9000 + 1000).toString();
}
