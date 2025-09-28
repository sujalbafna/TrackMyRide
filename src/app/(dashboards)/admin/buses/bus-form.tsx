
'use client';
import { Controller, UseFormReturn } from 'react-hook-form';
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

export const busSchema = z.object({
  busNumber: z.string().min(1, 'Bus number is required'),
  capacity: z.coerce.number().min(1, 'Capacity must be at least 1'),
  driverId: z.string().optional(),
  passengerIds: z.array(z.string()).optional(),
});

interface BusFormProps {
  form: UseFormReturn<z.infer<typeof busSchema>>;
  onSubmit: (values: z.infer<typeof busSchema>) => void;
  drivers: UserProfile[];
  passengers: UserProfile[];
  buttonText?: string;
}

export function BusForm({
  form,
  onSubmit,
  drivers,
  passengers,
  buttonText = 'Submit',
}: BusFormProps) {
  const {
    formState: { isSubmitting },
  } = form;
  
  const passengerOptions = useMemo<ComboboxOption[]>(() => 
    passengers.map(p => ({
        value: p.id,
        label: `${p.firstName} ${p.lastName} (${p.email})`
    })), [passengers]);


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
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
         <FormField
            control={form.control}
            name="passengerIds"
            render={({ field }) => (
                <FormItem>
                    <FormLabel>Assign Passengers</FormLabel>
                    <MultiSelectCombobox
                        options={passengerOptions}
                        selected={field.value || []}
                        onChange={field.onChange}
                        placeholder="Select students or faculty..."
                    />
                    <FormMessage />
                </FormItem>
            )}
            />
        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {buttonText}
        </Button>
      </form>
    </Form>
  );
}
