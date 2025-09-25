'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore } from '@/firebase';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { FirebaseError } from 'firebase/app';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
} from 'firebase/auth';
import { userSchema } from '@/app/(dashboards)/admin/users/user-form';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { UserForm } from '../(dashboards)/admin/users/user-form';

const loginSchema = z.object({
  email: z.string().email({ message: 'Invalid email address.' }),
  password: z.string().min(6, { message: 'Password must be at least 6 characters.' }),
});

interface LoginPageFormProps {
  role: string;
  dashboardPath: string;
}

function SignUpDialog({
  role,
  handleSignUp,
}: {
  role: string;
  handleSignUp: (values: z.infer<typeof userSchema>) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const form = useForm<z.infer<typeof userSchema>>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      password: '',
      userType: role as 'student' | 'faculty' | 'driver' | 'admin',
      phoneNumber: '',
      address: '',
      emergencyContactName: '',
      emergencyContactNumber: '',
      // Student specific
      rollNumber: '',
      department: '',
      busId: '',
      stopId: '',
      // Faculty specific
      employeeCode: '',
      designation: '',
      // Driver specific
      licenseNumber: '',
      routeId: '',
    },
  });

  const onSubmit = async (values: z.infer<typeof userSchema>) => {
    try {
      await handleSignUp(values);
      setOpen(false);
      form.reset();
    } catch (error) {
      // Don't close dialog on failure
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="w-full"
        >
          Register
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Register as {role.charAt(0).toUpperCase() + role.slice(1)}</DialogTitle>
        </DialogHeader>
        <UserForm form={form} onSubmit={onSubmit} buttonText="Register" />
      </DialogContent>
    </Dialog>
  );
}

export function LoginPageForm({ role, dashboardPath }: LoginPageFormProps) {
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [isSigningUp, setIsSigningUp] = useState(false);
  const auth = useAuth();
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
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

  const handleSignIn = async (values: z.infer<typeof loginSchema>) => {
    setIsSigningIn(true);
    try {
      if (!auth || !firestore) {
        throw new Error('Firebase not initialized');
      }
      const userCredential = await signInWithEmailAndPassword(
        auth,
        values.email,
        values.password
      );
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
      } else {
        toast({ variant: 'destructive', title: 'Error', description: (error as Error).message });
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignUp = async (values: z.infer<typeof userSchema>) => {
    setIsSigningUp(true);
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

      // Determine user type: hardcode for admin, otherwise use role from context
      const userType = values.email === 'ganesh@gmail.com' ? 'admin' : role;
      
      const userDocRef = doc(firestore, 'users', user.uid);
      await setDoc(userDocRef, {
        ...userData,
        id: user.uid,
        userType: userType,
      });
      
      toast({ title: "Registration Successful", description: "You can now sign in." });
      // Don't auto-login, let them sign in manually
      await auth.signOut();

    } catch (error) {
      if (error instanceof FirebaseError) {
        handleAuthError(error);
      } else {
         toast({ variant: 'destructive', title: 'Error', description: (error as Error).message });
      }
      // Re-throw to prevent dialog from closing on error
      throw error;
    } finally {
      setIsSigningUp(false);
    }
  };

  return (
    <div className="space-y-4">
       <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSignIn)} className="space-y-4">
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
          <Button type="submit" disabled={isSigningIn || isSigningUp} className="w-full">
            {isSigningIn && <Loader2 className="h-4 w-4 animate-spin" />}
            Sign In
          </Button>
        </form>
      </Form>
      
      {role !== 'admin' && (
        <>
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">Or</span>
            </div>
          </div>
          <SignUpDialog role={role} handleSignUp={handleSignUp} />
        </>
      )}

    </div>
  );
}
