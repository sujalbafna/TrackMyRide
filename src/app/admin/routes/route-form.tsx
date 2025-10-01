'use client';
import { useFieldArray, type UseFormReturn, Controller, useFormContext } from 'react-hook-form';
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
import { Loader2, PlusCircle, Search, Trash2 } from 'lucide-react';
import { Bus, UserProfile, WithId, StopPassenger } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';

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

const PassengerSelection = ({ control, stopIndex, allPassengers, assignedPassengers, allPassengersOnOtherStops, type }: {
    control: any,
    stopIndex: number,
    allPassengers: WithId<UserProfile>[],
    assignedPassengers: StopPassenger[],
    allPassengersOnOtherStops: string[],
    type: 'Students' | 'Faculty'
}) => {
    const [search, setSearch] = useState('');

    const filteredPassengers = allPassengers.filter(p => 
        `${p.firstName} ${p.lastName} ${p.email}`.toLowerCase().includes(search.toLowerCase())
    );
    const form = useFormContext();

    const handleSelect = (passengerId: string) => {
        const isCurrentlySelected = assignedPassengers.some(p => p.passengerId === passengerId);
        let newPassengers: StopPassenger[];
        if (isCurrentlySelected) {
            newPassengers = assignedPassengers.filter(p => p.passengerId !== passengerId);
        } else {
            newPassengers = [...assignedPassengers, { passengerId, type: 'pickup' }];
        }
        form.setValue(`stops.${stopIndex}.passengers`, newPassengers);
    };

    const handleTypeChange = (passengerId: string, type: 'pickup' | 'dropoff') => {
        const newPassengers = assignedPassengers.map(p => 
            p.passengerId === passengerId ? { ...p, type } : p
        );
        form.setValue(`stops.${stopIndex}.passengers`, newPassengers);
    };


    return (
        <Card>
            <CardHeader className='p-4'>
                <CardTitle className='text-base'>{type}</CardTitle>
            </CardHeader>
            <CardContent className='p-4 pt-0 space-y-3'>
                <div className="relative">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input 
                        placeholder={`Search ${type.toLowerCase()}...`} 
                        className="pl-8" 
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <Controller
                    control={control}
                    name={`stops.${stopIndex}.passengers`}
                    render={({ field }) => (
                        <FormItem>
                            <ScrollArea className="h-48 rounded-md border p-4">
                                {filteredPassengers.length > 0 ? filteredPassengers.map((passenger) => {
                                    const selection = field.value?.find((p: StopPassenger) => p.passengerId === passenger.id);
                                    const isSelected = !!selection;
                                    const isDisabled = !isSelected && allPassengersOnOtherStops.includes(passenger.id);

                                    return (
                                        <div key={passenger.id} className={cn('flex items-center w-full gap-2 mb-3', isDisabled && 'opacity-50 cursor-not-allowed')}>
                                            <Checkbox
                                                id={`passenger-${stopIndex}-${passenger.id}`}
                                                checked={isSelected}
                                                disabled={isDisabled}
                                                onCheckedChange={() => {
                                                    if (!isDisabled) {
                                                        handleSelect(passenger.id)
                                                    }
                                                }}
                                            />
                                            <div className="flex-grow">
                                                <label htmlFor={`passenger-${stopIndex}-${passenger.id}`} className="font-normal text-sm w-full cursor-pointer">
                                                    <p>{passenger.firstName} {passenger.lastName}</p>
                                                    {isDisabled && <p className='text-xs text-destructive'>Assigned to another stop</p>}
                                                </label>
                                            </div>
                                            {isSelected && (
                                                <Select
                                                    value={selection.type}
                                                    onValueChange={(value: 'pickup' | 'dropoff') => handleTypeChange(passenger.id, value)}
                                                >
                                                    <SelectTrigger className='w-[100px] h-7 text-xs'>
                                                        <SelectValue/>
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value='pickup'>Pickup</SelectItem>
                                                        <SelectItem value='dropoff'>Drop-off</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            )}
                                        </div>
                                    )
                                }) : <p className='text-center text-sm text-muted-foreground py-4'>No {type.toLowerCase()} found.</p>}
                            </ScrollArea>
                        </FormItem>
                    )}
                />
            </CardContent>
        </Card>
    );
};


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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

                <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <PassengerSelection
                        control={control}
                        stopIndex={index}
                        allPassengers={students}
                        assignedPassengers={assignedPassengers}
                        allPassengersOnOtherStops={assignedOnOtherStops}
                        type="Students"
                    />
                    <PassengerSelection
                        control={control}
                        stopIndex={index}
                        allPassengers={faculty}
                        assignedPassengers={assignedPassengers}
                        allPassengersOnOtherStops={assignedOnOtherStops}
                        type="Faculty"
                    />
                </div>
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
