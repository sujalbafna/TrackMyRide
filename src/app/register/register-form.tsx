
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { useToast } from '@/hooks/use-toast';
import { FirebaseError } from 'firebase/app';
import { doc, setDoc } from 'firebase/firestore';
import { createUserWithEmailAndPassword } from 'firebase/auth';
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
import { Loader2, UserPlus } from 'lucide-react';
import Link from 'next/link';

interface RegisterFormProps {
  role: 'student' | 'faculty' | 'driver' | 'admin' | 'buses';
  schema: z.AnyZodObject;
  defaultValues: Record<string, any>;
  children?: React.ReactNode;
}

export function RegisterForm({ role, schema, defaultValues, children }: RegisterFormProps) {
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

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

  const onSubmit = async (formValues: z.infer<typeof schema>) => {
    if (!auth || !firestore) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Firebase not initialized correctly.',
      });
      return;
    }

    setIsLoading(true);
    try {
      // 1. Create User in Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        formValues.email,
        formValues.password
      );
      const user = userCredential.user;

      // 2. Prepare Data for Firestore
      const { password, ...userData } = formValues;

      // 3. Save to Firestore
      const userDocRef = doc(firestore, 'users', user.uid);
      await setDoc(userDocRef, {
        ...userData,
        id: user.uid,
        userType: role,
        approvalStatus: role === 'admin' ? 'approved' : 'pending',
        createdAt: new Date(),
      });

      toast({ 
        title: role === 'admin' ? "Registration Successful" : "Request Submitted", 
        description: role === 'admin' 
          ? "You can now sign in to your dashboard." 
          : "Your joining request has been sent to the administrator. You will be able to login once approved." 
      });
      
      // Sign out immediately so they have to log in via the approval check logic
      await auth.signOut(); 
      router.push(`/login/${role}`);

    } catch (error) {
      console.error('Registration error:', error);
      if (error instanceof FirebaseError) {
        handleAuthError(error);
      } else {
         toast({ variant: 'destructive', title: 'Error', description: (error as Error).message });
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
           <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First Name</FormLabel>
                    <FormControl>
                      <Input placeholder="Sujal" {...field} />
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
                      <Input placeholder="Bafna" {...field} />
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
                  <FormLabel>Email Address</FormLabel>
                  <FormControl>
                    <Input placeholder="abc@gmail.com" type="email" {...field} />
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

            <Button type="submit" disabled={isLoading || isSubmitting} className="w-full h-12 text-lg">
              {isLoading || isSubmitting ? (
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
              ) : (
                <UserPlus className="mr-2 h-5 w-5" />
              )}
              {role === 'admin' ? 'Create Admin Account' : 'Submit Joining Request'}
            </Button>
        </form>
      </Form>
      <div className="text-center text-sm text-muted-foreground pt-2">
        Already have an account?{' '}
        <Link href={`/login/${role}`} className="underline text-primary font-semibold hover:text-primary/80">
          Login
        </Link>
      </div>
    </div>
  );
}
