
'use client';

import { z } from 'zod';
import { RegisterForm } from '../register-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Bus, CircleUserRound } from 'lucide-react';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';

const driverSchema = z.object({
  firstName: z.string().min(1, 'First name is required'),
  lastName: z.string().min(1, 'Last name is required'),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  employeeCode: z.string().min(1, 'Driver ID is required'),
  licenseNumber: z.string().min(1, 'License number is required'),
  yearsOfExperience: z.coerce.number().min(0, 'Experience cannot be negative'),
});

export default function DriverRegisterPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4 relative">
      <Link href="/" className="absolute top-8 left-8 flex items-center gap-2 text-lg font-semibold text-foreground">
        <Bus className="h-6 w-6 text-primary" />
        <span>Track My Ride</span>
      </Link>
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <div className="p-3 bg-primary/10 rounded-full text-primary mb-2">
            <CircleUserRound className="w-12 h-12" />
          </div>
          <CardTitle className="text-2xl capitalize">Register as Driver</CardTitle>
          <CardDescription>Create an account to manage your routes.</CardDescription>
        </CardHeader>
        <CardContent>
          <RegisterForm
            role="driver"
            schema={driverSchema}
            defaultValues={{
              firstName: '',
              lastName: '',
              email: '',
              password: '',
              employeeCode: '',
              licenseNumber: '',
              yearsOfExperience: '',
            }}
          >
            <FormField
              name="employeeCode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Driver ID / Employee Code</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., D-5678" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                name="licenseNumber"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>License Number</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g., DL12345" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                name="yearsOfExperience"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Years of Experience</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="5" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </RegisterForm>
        </CardContent>
      </Card>
    </main>
  );
}
