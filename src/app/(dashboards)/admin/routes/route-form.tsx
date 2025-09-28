
'use client';
import { useFieldArray, type UseFormReturn, Controller } from 'react-hook-form';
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
import { Loader2, PlusCircle, Trash2 } from 'lucide-react';
import { Bus, UserProfile, WithId, StopPassenger } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AssignPassengersPopover } from './assign-passengers-popover';

export const routeSchema = z.object({
  name: z.string().min(1, 'Route name is required'),
  description: z.string().optional(),
  busId: z.string().optional(),
  driverId: z.string().optional(),
  stops: z
    .array(
      z.object({
        name: z.string().min(1, 'Stop name cannot be empty'),
        passengers: z.array(z.object({
          passengerId: z.string(),
          type: z.enum(['pickup', 'dropoff']),
        })).optional(),
      })
    )
    .min(1, 'At least one stop is required'),
});

export type RouteFormValues = z.infer<typeof routeSchema>;

interface RouteFormProps {
  form: UseFormReturn<RouteFormValues>;
  onSubmit: (values: RouteFormValues) => void;
  buses: WithId<Bus>[];
  drivers: WithId<UserProfile>[];
  students: WithId<UserProfile>[];
  faculty: WithId<UserProfile>[];
  buttonText?: string;
  allPassengersOnRoute: string[];
}

export function RouteForm({
  form,
  onSubmit,
  buses,
  drivers,
  students,
  faculty,
  buttonText = 'Submit',
  allPassengersOnRoute,
}: RouteFormProps) {
  const {
    formState: { isSubmitting },
    control,
  } = form;

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'stops',
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto p-1 pr-4">
        <FormField
          control={control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Route Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Morning Route A" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description (Optional)</FormLabel>
              <FormControl>
                <Textarea placeholder="Describe the route..." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={control}
            name="busId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Assign Bus</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a bus" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                    {buses.map((bus) => (
                      <SelectItem key={bus.id} value={bus.id}>
                        {bus.busNumber} (Cap: {bus.capacity})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name="driverId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Assign Driver</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a driver" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="unassigned">Unassigned</SelectItem>
                    {drivers.map((driver) => (
                      <SelectItem key={driver.id} value={driver.id}>
                        {driver.firstName} {driver.lastName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        
        <div>
          <FormLabel>Stops</FormLabel>
          <div className="space-y-3 mt-2">
            {fields.map((field, index) => {
                const assignedPassengers = form.watch(`stops.${index}.passengers`) || [];
                const assignedIds = assignedPassengers.map(p => p.passengerId);

                 // Get passenger IDs from OTHER stops
                const assignedOnOtherStops = allPassengersOnRoute.filter(pId => !assignedIds.includes(pId));
              
              return (
              <div key={field.id} className="p-3 border rounded-md bg-muted/50 space-y-3">
                 <div className="flex items-start gap-2">
                    <FormField
                    control={control}
                    name={`stops.${index}.name`}
                    render={({ field }) => (
                        <FormItem className="flex-grow">
                        <FormLabel>Stop {index + 1} Name</FormLabel>
                        <FormControl>
                            <Input placeholder={`e.g., Central Park Gate`} {...field} />
                        </FormControl>
                        <FormMessage />
                        </FormItem>
                    )}
                    />
                    <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => remove(index)}
                        disabled={fields.length <= 1}
                        className='mt-8'
                    >
                        <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                </div>

                <Controller
                  control={control}
                  name={`stops.${index}.passengers`}
                  render={({ field }) => (
                     <FormItem>
                      <FormLabel>Passengers</FormLabel>
                      <AssignPassengersPopover
                        allStudents={students}
                        allFaculty={faculty}
                        assignedPassengers={field.value || []}
                        onUpdate={(newPassengers) => field.onChange(newPassengers)}
                        disabled={!form.watch('busId') || form.watch('busId') === 'unassigned'}
                        assignedPassengersOnOtherStops={assignedOnOtherStops}
                      />
                    </FormItem>
                  )}
                />
              </div>
            )})}
          </div>
           <FormMessage>{form.formState.errors.stops?.message}</FormMessage>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="mt-2"
            onClick={() => append({ name: '', passengers: [] })}
          >
            <PlusCircle className="mr-2 h-4 w-4" />
            Add Stop
          </Button>
        </div>


        <Button type="submit" disabled={isSubmitting} className="w-full">
          {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {buttonText}
        </Button>
      </form>
    </Form>
  );
}
