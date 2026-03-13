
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
  FormDescription,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Loader2, ShieldCheck, Mail, Phone, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { requestOtps, verifyOtps } from '@/ai/flows/otp-verification';
import { Card, CardContent } from '@/components/ui/card';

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

  // 'details' -> 'verification' -> 'success'
  const [step, setStep] = useState<'details' | 'verification'>('details');
  const [isVerifying, setIsVerifying] = useState(false);
  
  const [emailOtp, setEmailOtp] = useState('');
  const [mobileOtp, setMobileOtp] = useState('');

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const { formState: { isSubmitting }, watch } = form;
  const formValues = watch();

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

  const onNextStep = async () => {
    const isValid = await form.trigger();
    if (!isValid) return;

    setIsVerifying(true);
    try {
      const response = await requestOtps({
        email: formValues.email,
        phoneNumber: formValues.phoneNumber || '9999999999', // Phone required for OTP
      });

      if (response.success) {
        toast({
          title: 'OTPs Sent',
          description: 'Check your email and mobile for the 6-digit codes.',
        });
        
        // DEV ONLY: Log codes to console for easy testing
        console.log("PROTOTYPE DEBUG: Email OTP:", response.debugEmailOtp);
        console.log("PROTOTYPE DEBUG: Mobile OTP:", response.debugMobileOtp);
        
        setStep('verification');
      } else {
        toast({ variant: 'destructive', title: 'Request Failed', description: response.message });
      }
    } catch (error) {
      console.error(error);
      toast({ variant: 'destructive', title: 'Error', description: 'Failed to initiate verification.' });
    } finally {
      setIsVerifying(false);
    }
  };

  const handleVerifyAndSignUp = async () => {
    if (emailOtp.length !== 6 || mobileOtp.length !== 6) {
      toast({ variant: 'destructive', title: 'Invalid OTP', description: 'Please enter both 6-digit codes.' });
      return;
    }

    setIsVerifying(true);
    try {
      // 1. Verify OTPs
      const verifyResponse = await verifyOtps({
        email: formValues.email,
        phoneNumber: formValues.phoneNumber || '',
        emailOtp,
        mobileOtp,
      });

      if (!verifyResponse.success) {
        toast({ variant: 'destructive', title: 'Verification Failed', description: verifyResponse.message });
        setIsVerifying(false);
        return;
      }

      // 2. Create User
      if (!auth || !firestore || !formValues.password) {
        throw new Error('Firebase not initialized or password missing');
      }
      
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        formValues.email,
        formValues.password
      );
      const user = userCredential.user;

      const { password, ...userData } = formValues;

      const userDocRef = doc(firestore, 'users', user.uid);
      await setDoc(userDocRef, {
        ...userData,
        id: user.uid,
        userType: role,
        approvalStatus: role === 'admin' ? 'approved' : 'pending',
        isVerified: true,
      });

      toast({ 
        title: role === 'admin' ? "Registration Successful" : "Request Submitted", 
        description: role === 'admin' 
          ? "Please sign in to continue." 
          : "Your joining request has been sent to the administrator for approval. You will be able to login once approved." 
      });
      
      await auth.signOut(); 
      router.push(`/login/${role}`);

    } catch (error) {
      if (error instanceof FirebaseError) {
        handleAuthError(error);
      } else {
         toast({ variant: 'destructive', title: 'Error', description: (error as Error).message });
      }
    } finally {
      setIsVerifying(false);
    }
  };

  if (step === 'verification') {
    return (
      <div className="space-y-6">
        <div className="text-center">
          <ShieldCheck className="w-12 h-12 text-primary mx-auto mb-2" />
          <h3 className="text-lg font-bold">Two-Step Verification</h3>
          <p className="text-sm text-muted-foreground">We've sent 6-digit codes to verify your contact information.</p>
        </div>

        <Card className='border-primary/20 bg-primary/5'>
          <CardContent className='pt-6 space-y-4'>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-muted-foreground flex items-center gap-2">
                <Mail className="w-3 h-3"/> Email OTP (sent to {formValues.email})
              </label>
              <Input 
                value={emailOtp} 
                onChange={(e) => setEmailOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="XXXXXX"
                className="text-center text-xl tracking-[0.5rem] font-mono h-12"
                maxLength={6}
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold uppercase text-muted-foreground flex items-center gap-2">
                <Phone className="w-3 h-3"/> Mobile OTP (sent to {formValues.phoneNumber})
              </label>
              <Input 
                value={mobileOtp} 
                onChange={(e) => setMobileOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="XXXXXX"
                className="text-center text-xl tracking-[0.5rem] font-mono h-12"
                maxLength={6}
              />
            </div>
          </CardContent>
        </Card>

        <div className="space-y-3">
          <Button 
            className="w-full h-12 text-lg" 
            onClick={handleVerifyAndSignUp}
            disabled={isVerifying || emailOtp.length < 6 || mobileOtp.length < 6}
          >
            {isVerifying ? <Loader2 className="animate-spin mr-2"/> : <ShieldCheck className="mr-2"/>}
            Verify & Register
          </Button>
          <Button variant="ghost" className="w-full" onClick={() => setStep('details')} disabled={isVerifying}>
            Back to details
          </Button>
        </div>
        
        <p className="text-[10px] text-center text-muted-foreground">
          Note: This is a prototype. Codes are logged to the browser console for testing.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onNextStep)} className="space-y-4">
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
                  <FormDescription className='text-[10px]'>Requires OTP verification in the next step.</FormDescription>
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

            <Button type="submit" disabled={isVerifying || isSubmitting} className="w-full h-12">
              {isVerifying ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ChevronRight className='mr-2'/>}
              Continue to Verification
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
