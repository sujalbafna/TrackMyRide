'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { FirebaseError } from 'firebase/app';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';


const formSchema = z.object({
  email: z.string().email({ message: 'Invalid email address.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
});

interface LoginPageFormProps {
    role: string;
    dashboardPath: string;
}

export function LoginPageForm({ role, dashboardPath }: LoginPageFormProps) {
  const [isLoading, setIsLoading] = useState(false);
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const handleAuthError = (error: FirebaseError) => {
    let title = 'An error occurred';
    let description = 'Please try again.';
    switch (error.code) {
      case 'auth/user-not-found':
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        title = 'Invalid Credentials';
        description = 'The email or password you entered is incorrect.';
        break;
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
  
  const handleSignIn = async (values: z.infer<typeof formSchema>) => {
    setIsLoading(true);
    try {
      if (!auth || !firestore) {
        toast({
          variant: 'destructive',
          title: 'Firebase not initialized',
          description: 'Please try again later.',
        });
        return;
      }
      const userCredential = await signInWithEmailAndPassword(auth, values.email, values.password);
      const user = userCredential.user;
      
      const userDocRef = doc(firestore, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists() && userDoc.data().userType === role) {
        router.push(dashboardPath);
      } else if (userDoc.exists()) {
        toast({
          variant: 'destructive',
          title: 'Role Mismatch',
          description: `You are not registered as a ${role}.`,
        });
        await auth.signOut();
      } else {
         toast({
          variant: 'destructive',
          title: 'User Not Found',
          description: 'Your user profile could not be found.',
        });
        await auth.signOut();
      }
    } catch (error) {
      if (error instanceof FirebaseError) {
        handleAuthError(error);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (values: z.infer<typeof formSchema>) => {
    if(role === 'admin') {
        toast({
            variant: 'destructive',
            title: 'Admin Registration Disabled',
            description: 'Admin users can only be added by another admin.',
        });
        return;
    }
    setIsLoading(true);
    try {
       if (!auth || !firestore) {
        toast({
          variant: 'destructive',
          title: 'Firebase not initialized',
          description: 'Please try again later.',
        });
        return;
      }
      const userCredential = await createUserWithEmailAndPassword(auth, values.email, values.password);
      const user = userCredential.user;

      const userDocRef = doc(firestore, 'users', user.uid);
      
      const [firstName, lastName] = user.displayName?.split(' ') || ['', ''];

      await setDoc(userDocRef, {
        id: user.uid,
        email: user.email,
        userType: role,
        firstName: firstName,
        lastName: lastName
      });
      router.push(dashboardPath);

    } catch (error) {
      if (error instanceof FirebaseError) {
        handleAuthError(error);
      }
    } finally {
      setIsLoading(false);
    }
  };
  
  return (
    <Form {...form}>
      <form className="space-y-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input placeholder="m@example.com" {...field} type="email" />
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
                <Input placeholder="******" {...field} type="password" />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="flex flex-col space-y-2 pt-2">
          <Button onClick={form.handleSubmit(handleSignIn)} type="button" disabled={isLoading} className="w-full">
            {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Sign In'}
          </Button>
          {role !== 'default' && role !== 'admin' && (
            <Button onClick={form.handleSubmit(handleSignUp)} type="button" variant="outline" disabled={isLoading} className="w-full">
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Sign Up'}
            </Button>
           )}
        </div>
      </form>
    </Form>
  );
}
