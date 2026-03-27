'use client';

import { z } from 'zod';
import { RegisterForm } from '../register-form';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import Link from 'next/link';
import { BusFront, ChevronLeft } from 'lucide-react';
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { userSchema } from '@/app/admin/users/user-form';
import Image from 'next/image';
import { Button } from '@/components/ui/button';

const busesRegisterSchema = userSchema.pick({
    firstName: true,
    lastName: true,
    email: true,
    password: true,
    employeeCode: true,
    phoneNumber: true,
}).required({
    password: true,
    employeeCode: true,
    phoneNumber: true,
});

export default function BusesRegisterPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 relative">
       <div className="absolute inset-0 -z-10">
        <Image
          src="https://plus.unsplash.com/premium_photo-1661962842425-9a9097759880?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHwxfHx1bml2ZXJzaXR5JTIwY2FtcHVzJTIwZGFya3xlbnwwfHx8fDE3NTg4NzM1NTJ8MA&ixlib=rb-4.1.0&q=80&w=1080"
          alt="University Campus"
          fill
          style={{ objectFit: 'cover' }}
          className="opacity-20"
          data-ai-hint="university campus dark"
        />
        <div className="absolute inset-0 bg-background/60 backdrop-blur-sm"></div>
      </div>

      <div className="absolute top-4 left-4 right-4 md:top-8 md:left-8 md:right-8 flex items-center justify-between z-20 gap-4">
        <Link href="/" className="flex items-center gap-2 text-sm md:text-lg font-semibold text-foreground overflow-hidden">
          <Image src="https://i.postimg.cc/9QsnrBdS/cropped-circle-image.png" alt="Logo" width={32} height={32} className="shrink-0" />
          <span className="truncate">MIT Art, Design & Technology</span>
        </Link>

        <Button asChild variant="outline" size="sm" className="shrink-0">
          <Link href="/">
              <ChevronLeft className="mr-1 h-4 w-4" />
              Back
          </Link>
        </Button>
      </div>

      <Card className="w-full max-w-md bg-background/80 backdrop-blur-lg mt-16 md:mt-0">
        <CardHeader className="items-center text-center">
          <div className="p-3 bg-primary/10 rounded-full text-primary mb-2">
            <BusFront className="w-12 h-12" />
          </div>
          <CardTitle className="text-2xl capitalize">Register as Bus Terminal</CardTitle>
          <CardDescription>Request access for a bus-mounted attendance terminal.</CardDescription>
        </CardHeader>
        <CardContent>
          <RegisterForm
            role="buses"
            schema={busesRegisterSchema}
            defaultValues={{
              firstName: '',
              lastName: '',
              email: '',
              password: '',
              employeeCode: '',
              phoneNumber: '',
            }}
          >
            <FormField
              name="employeeCode"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Terminal/Operator ID</FormLabel>
                  <FormControl>
                    <Input placeholder="T-XXXX" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              name="phoneNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Operator Contact</FormLabel>
                  <FormControl>
                    <Input placeholder="10-digit number" {...field} />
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