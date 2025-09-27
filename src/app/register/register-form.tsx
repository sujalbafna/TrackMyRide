
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { FirebaseError } from 'firebase/app';
import { doc, setDoc, writeBatch } from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { userSchema } from '@/app/(dashboards)/admin/users/user-form';
import { UserForm } from '../(dashboards)/admin/users/user-form';
import Link from 'next/link';

interface RegisterPageFormProps {
  role: string;
}

export function RegisterPageForm({ role }: RegisterPageFormProps) {
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<z.infer<typeof userSchema>>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      userType: role as 'student' | 'faculty' | 'driver' | 'admin',
      // Initialize other fields to prevent uncontrolled component warnings
      phoneNumber: '',
      address: '',
      emergencyContactName: '',
      emergencyContactNumber: '',
      rollNumber: '',
      department: '',
      year: undefined,
      busId: '',
      stopId: '',
      employeeCode: '',
      designation: '',
      licenseNumber: '',
      yearsOfExperience: undefined,
      routeId: '',
    },
  });

  const handleAuthError = (error: FirebaseError) => {
    let title = 'An error occurred';
    let description = 'Please try again.';
    switch (error.code) {
      case 'auth/email-already-in-use':
        title = 'Email Already Exists';
        description = 'An account with this email address already exists.';
        break;
      case 'auth/weak-password':
        title = 'Weak Password';
        description = 'The password must be at least 6 characters long.';
        break;
      default:
        description = error.message;
        break;
    }
    toast({ variant: 'destructive', title, description });
  };

  const handleSignUp = async (values: z.infer<typeof userSchema>) => {
    try {
      if (!auth || !firestore || !values.password) {
        throw new Error('Firebase not initialized or password missing');
      }
      
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        values.email,
        values.password
      );
      const user = userCredential.user;

      const { password, ...userData } = values;

      // Sanitize data: remove undefined/null properties
      const cleanData = Object.fromEntries(
        Object.entries(userData).filter(([, value]) => value !== undefined && value !== null)
      );

      const batch = writeBatch(firestore);

      // 1. Set the private user document
      const userDocRef = doc(firestore, 'users', user.uid);
      batch.set(userDocRef, {
        ...cleanData,
        userType: role, // Ensure role from URL is used
        id: user.uid,
      });

      // 2. Set the public user document
      const publicUserDocRef = doc(firestore, 'publicUsers', user.uid);
      batch.set(publicUserDocRef, {
        id: user.uid,
        firstName: userData.firstName,
        lastName: userData.lastName,
        userType: role,
        busId: userData.busId || '',
        stopId: userData.stopId || '',
      });

      await batch.commit();
      
      toast({ title: "Registration Successful", description: "Please sign in to continue." });
      await auth.signOut();
      router.push(`/login/${role}`);

    } catch (error) {
      if (error instanceof FirebaseError) {
        handleAuthError(error);
      } else {
         toast({ variant: 'destructive', title: 'Error', description: (error as Error).message });
      }
    }
  };

  return (
    <div className="space-y-4">
      <UserForm form={form} onSubmit={handleSignUp} buttonText="Register" />
      <div className="text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href={`/login/${role}`} className="underline text-primary">
          Login
        </Link>
      </div>
    </div>
  );
}
