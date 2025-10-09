
'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { collection, doc, query, setDoc, where } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';

import { useCollection, useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { Route, Stop, UserProfile } from '@/lib/types';
import { useToast } from '@/hooks/use-toast';
import { DashboardHeader } from '@/components/dashboard-header';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { SidebarInset } from '@/components/ui/sidebar';
import { useRouter } from 'next/navigation';

const stopSelectionSchema = z.object({
  stopId: z.string().min(1, 'Please select a stop.'),
});

export default function Page() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const router = useRouter();
  const { toast } = useToast();

  const userProfileRef = useMemoFirebase(
    () => (user && !isUserLoading ? doc(firestore, 'users', user.uid) : null),
    [user, isUserLoading, firestore]
  );
  const { data: userProfile, isLoading: isProfileLoading } =
    useDoc<UserProfile>(userProfileRef);

  const { data: route, isLoading: routeLoading } = useDoc<Route>(useMemoFirebase(() => (userProfile?.routeId ? doc(firestore, 'routes', userProfile.routeId) : null), [userProfile?.routeId, firestore]));

  const { data: stops, isLoading: stopsLoading } = useCollection<Stop>(
    useMemoFirebase(
      () =>
        userProfile?.routeId && !isUserLoading && firestore
          ? query(
              collection(firestore, 'stops'),
              where('routeId', '==', userProfile.routeId)
            )
          : null,
      [userProfile?.routeId, firestore, isUserLoading]
    )
  );

  const form = useForm<z.infer<typeof stopSelectionSchema>>({
    resolver: zodResolver(stopSelectionSchema),
  });
  
  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login/student');
    }
  }, [isUserLoading, user, router]);

  useEffect(() => {
    if (userProfile) {
      form.reset({
        stopId: userProfile.stopId || '',
      });
    }
  }, [userProfile, form]);

  async function onSubmit(values: z.infer<typeof stopSelectionSchema>) {
    if (!firestore || !user) return;

    try {
      const userDocRef = doc(firestore, 'users', user.uid);
      await setDoc(userDocRef, values, { merge: true });

      toast({
        title: 'Stop Updated',
        description: 'Your default pickup/drop-off stop has been saved.',
      });
    } catch (error) {
      console.error('Error updating stop:', error);
      toast({
        variant: 'destructive',
        title: 'Update Failed',
        description: 'Could not save your selected stop. Please try again.',
      });
    }
  }
  
  const isLoading = isUserLoading || isProfileLoading || stopsLoading || routeLoading;

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <DashboardHeader
          title="Stop Management"
          description="Select or change your default pickup and drop-off stop."
        />
        {!userProfile || !route ? (
          <div className="text-center text-muted-foreground py-16">
             You have not been assigned a route yet. Please contact an administrator.
          </div>
        ) : (
          <Card className="max-w-2xl mx-auto">
            <CardHeader>
              <CardTitle>My Pickup / Drop-off Stop</CardTitle>
              <CardDescription>
                This will be your default stop for all bookings. You can change it at any time.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                  <FormField
                    control={form.control}
                    name="stopId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Available Stops on "{route.name}"</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select your stop" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {stops?.map((stop) => (
                              <SelectItem key={stop.id} value={stop.id}>
                                {stop.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" disabled={form.formState.isSubmitting}>
                    {form.formState.isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Changes
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>
        )}
      </main>
    </SidebarInset>
  );
}

    