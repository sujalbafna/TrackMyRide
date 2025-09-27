
'use client';

import { z } from 'zod';
import { RegisterForm } from '../register-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { Bus, UserCheck } from 'lucide-react';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { userSchema } from '@/app/(dashboards)/admin/users/user-form';


const facultyRegisterSchema = userSchema.pick({
    firstName: true,
    lastName: true,
    email: true,
    password: true,
    employeeCode: true,
    department: true,
    designation: true,
}).required({
    password: true,
    employeeCode: true,
    department: true,
    designation: true,
});

export default function FacultyRegisterPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4 relative">
      <Link href="/" className="absolute top-8 left-8 flex items-center gap-2 text-lg font-semibold text-foreground">
        <Bus className="h-6 w-6 text-primary" />
        <span>Track My Ride</span>
      </Link>
      <Card className="w-full max-w-md">
        <CardHeader className="items-center text-center">
          <div className="p-3 bg-primary/10 rounded-full text-primary mb-2">
            <UserCheck className="w-12 h-12" />
          </div>
          <CardTitle className="text-2xl capitalize">Register as Faculty</CardTitle>
          <CardDescription>Create an account to manage bus attendance.</CardDescription>
        </CardHeader>
        <CardContent>
          <RegisterForm
            role="faculty"
            schema={facultyRegisterSchema}
            defaultValues={{
              firstName: '',
              lastName: '',
              email: '',
              password: '',
              employeeCode: '',
              department: '',
              designation: '',
            }}
          >
            <FormField
              name="employeeCode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Faculty ID</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., F-1234" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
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
              name="designation"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Designation</FormLabel>
                  <FormControl>
                    <Input placeholder="e.g., HOD, Professor" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </RegisterForm>
        </CardContent>
      </Card>
    </main>
  );
}
