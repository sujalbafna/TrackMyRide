
'use client';

import { z } from 'zod';
import { RegisterForm } from '../register-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Bus, User } from 'lucide-react';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { userSchema } from '@/app/(dashboards)/admin/users/user-form';

const studentRegisterSchema = userSchema.pick({
    firstName: true,
    lastName: true,
    email: true,
    password: true,
    rollNumber: true,
    department: true,
    year: true,
}).required({
    password: true,
    rollNumber: true,
    department: true,
    year: true,
});

export default function StudentRegisterPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4 relative">
      <Link href="/" className="absolute top-8 left-8 flex items-center gap-2 text-lg font-semibold text-foreground">
        <Bus className="h-6 w-6 text-primary" />
        <span>Track My Ride</span>
      </Link>
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <div className="p-3 bg-primary/10 rounded-full text-primary mb-2">
            <User className="w-12 h-12" />
          </div>
          <CardTitle className="text-2xl capitalize">Register as Student</CardTitle>
          <CardDescription>Create an account to track your bus and book seats.</CardDescription>
        </CardHeader>
        <CardContent>
          <RegisterForm
            role="student"
            schema={studentRegisterSchema}
            defaultValues={{
              firstName: '',
              lastName: '',
              email: '',
              password: '',
              rollNumber: '',
              department: '',
              year: undefined,
            }}
          >
            <FormField
              name="rollNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Roll Number / Student ID</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., 21CS123" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                name="department"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Department</FormLabel>
                    <FormControl>
                      <Input placeholder="Computer Science" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                name="year"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Year</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="3" {...field} />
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
