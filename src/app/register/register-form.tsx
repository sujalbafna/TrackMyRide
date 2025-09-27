
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { FirebaseError } from 'firebase/app';
import { doc, writeBatch } from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { UserProfile } from '@/lib/types';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2 } from 'lucide-react';
import Link from 'next/link';

interface RegisterFormProps {
  role: 'student' | 'faculty' | 'driver' | 'admin';
  schema: z.AnyZodObject;
  defaultValues: Record<string, any>;
  children?: React.ReactNode;
}

export function RegisterForm({ role, schema, defaultValues, children }: RegisterFormProps) {
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const { formState: { isSubmitting } } = form;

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

  const handleSignUp = async (values: z.infer<typeof schema>) => {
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

      const userProfileData: Omit<UserProfile, 'id'> = {
        ...userData,
        id: user.uid,
        userType: role,
      };

      const batch = writeBatch(firestore);
      
      const userDocRef = doc(firestore, 'users', user.uid);
      batch.set(userDocRef, userProfileData);

      const publicUserDocRef = doc(firestore, 'publicUsers', user.uid);
      batch.set(publicUserDocRef, {
        id: user.uid,
        firstName: userData.firstName,
        lastName: userData.lastName,
        userType: role,
        busId: '',
        stopId: '',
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
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSignUp)} className="space-y-4">
           <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First Name</FormLabel>
                    <FormControl>
                      <Input placeholder="John" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Doe" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email</FormLabel>
                  <FormControl>
                    <Input placeholder="john.doe@example.com" type="email" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input placeholder="••••••" type="password" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            {children}

            <Button type="submit" disabled={isSubmitting} className="w-full">
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Register
            </Button>
        </form>
      </Form>
      <div className="text-center text-sm text-muted-foreground">
        Already have an account?{' '}
        <Link href={`/login/${role}`} className="underline text-primary">
          Login
        </Link>
      </div>
    </div>
  );
}
