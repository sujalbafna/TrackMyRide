
'use client';
import { Controller, UseFormReturn, useWatch } from 'react-hook-form';
import { z } from 'zod';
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
import { UserProfile } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { MultiSelectCombobox, ComboboxOption } from '@/components/ui/multi-select-combobox';
import { useMemo } from 'react';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const busSchema = z.object({
  busNumber: z.string().min(1, 'Bus number is required'),
  capacity: z.coerce.number().min(1, 'Capacity must be at least 1'),
  driverId: z.string().optional(),
  studentIds: z.array(z.string()).optional(),
  facultyIds: z.array(z.string()).optional(),
}).transform((data) => ({
    ...data,
    passengerIds: [...(data.studentIds || []), ...(data.facultyIds || [])],
}));

export type BusFormValues = z.infer<typeof busSchema>;


interface BusFormProps {
  form: UseFormReturn<z.infer<typeof busSchema>>;
  onSubmit: (values: z.infer<typeof busSchema>) => void;
  drivers: UserProfile[];
  students: UserProfile[];
  faculty: UserProfile[];
  buttonText?: string;
}

export function BusForm({
  form,
  onSubmit,
  drivers,
  students,
  faculty,
  buttonText = 'Submit',
}: BusFormProps) {
  const {
    formState: { isSubmitting },
    control,
  } = form;
  
  const studentOptions = useMemo<ComboboxOption[]>(() => 
    students.map(p => ({
        value: p.id,
        label: `${p.firstName} ${p.lastName} (${p.email})`
    })), [students]);

  const facultyOptions = useMemo<ComboboxOption[]>(() =>
    faculty.map(p => ({
        value: p.id,
        label: `${p.firstName} ${p.lastName} (${p.email})`
    })), [faculty]);

    const capacity = useWatch({ control, name: 'capacity' });
    const selectedStudentIds = useWatch({ control, name: 'studentIds' }) || [];
    const selectedFacultyIds = useWatch({ control, name: 'facultyIds' }) || [];
    const totalSelected = selectedStudentIds.length + selectedFacultyIds.length;
    const availableSeats = capacity - totalSelected;


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto p-1 pr-4">
        <FormField
          control={form.control}
          name="busNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Bus Number / License Plate</FormLabel>
              <FormControl>
                <Input placeholder="e.g., KA01AB1234" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="capacity"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Capacity</FormLabel>
              <FormControl>
                <Input type="number" placeholder="50" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="driverId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Assign Driver (Optional)</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                        <SelectTrigger>
                            <SelectValue placeholder="Select a driver" />
                        </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                        <SelectItem value="unassigned">Unassign Driver</SelectItem>
                        {drivers.map(driver => (
                            <SelectItem key={driver.id} value={driver.id}>
                                {driver.firstName} {driver.lastName} ({driver.employeeCode || 'No ID'})
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        
        <Separator />

        <div className="space-y-4">
            <h3 className="text-lg font-medium">Assign Passengers</h3>
            <Card>
                <CardHeader className='p-4'>
                    <CardTitle className='text-base'>Students</CardTitle>
                </CardHeader>
                <CardContent className='p-4 pt-0'>
                    <FormField
                        control={form.control}
                        name="studentIds"
                        render={({ field }) => (
                            <FormItem>
                                <MultiSelectCombobox
                                    options={studentOptions}
                                    selected={field.value || []}
                                    onChange={field.onChange}
                                    placeholder="Select students..."
                                />
                                <FormMessage />
                            </FormItem>
                        )}
                        />
                </CardContent>
            </Card>

            <Card>
                <CardHeader className='p-4'>
                    <CardTitle className='text-base'>Faculty</CardTitle>
                </CardHeader>
                <CardContent className='p-4 pt-0'>
                    <FormField
                        control={form.control}
                        name="facultyIds"
                        render={({ field }) => (
                            <FormItem>
                                <MultiSelectCombobox
                                    options={facultyOptions}
                                    selected={field.value || []}
                                    onChange={field.onChange}
                                    placeholder="Select faculty..."
                                />
                                <FormMessage />
                            </FormItem>
                        )}
                        />
                </CardContent>
            </Card>
        </div>
        
        <div className="text-sm font-medium text-muted-foreground p-2 text-center rounded-md border">
            Available Seats: <span className='font-bold text-lg text-primary'>{availableSeats < 0 ? 0 : availableSeats}</span> / {capacity}
        </div>

        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {buttonText}
        </Button>
      </form>
    </Form>
  );
}
