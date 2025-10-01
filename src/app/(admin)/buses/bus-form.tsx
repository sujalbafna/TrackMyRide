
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
import { Loader2, Search } from 'lucide-react';
import { UserProfile } from '@/lib/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useState } from 'react';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { ScrollArea } from '@/components/ui/scroll-area';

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

    const [studentSearch, setStudentSearch] = useState('');
    const [facultySearch, setFacultySearch] = useState('');

    const capacity = useWatch({ control, name: 'capacity' });
    const selectedStudentIds = useWatch({ control, name: 'studentIds' }) || [];
    const selectedFacultyIds = useWatch({ control, name: 'facultyIds' }) || [];
    const totalSelected = selectedStudentIds.length + selectedFacultyIds.length;
    const availableSeats = capacity - totalSelected;

    const filteredStudents = students.filter(s => 
        `${s.firstName} ${s.lastName} ${s.email}`.toLowerCase().includes(studentSearch.toLowerCase())
    );

    const filteredFaculty = faculty.filter(f => 
        `${f.firstName} ${f.lastName} ${f.email}`.toLowerCase().includes(facultySearch.toLowerCase())
    );


  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto p-1 pr-4">
        <FormField
          control={form.control}
          name="busNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Bus Number</FormLabel>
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
                <CardContent className='p-4 pt-0 space-y-3'>
                  <div className="relative">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="Search students..." 
                      className="pl-8" 
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                    />
                  </div>
                  <FormField
                    control={control}
                    name="studentIds"
                    render={({ field }) => (
                      <FormItem>
                        <ScrollArea className="h-48 rounded-md border p-4">
                          {filteredStudents.length > 0 ? filteredStudents.map((student) => (
                            <FormField
                              key={student.id}
                              control={control}
                              name="studentIds"
                              render={({ field }) => {
                                return (
                                  <FormItem
                                    key={student.id}
                                    className="flex flex-row items-start space-x-3 space-y-0 mb-3"
                                  >
                                    <FormControl>
                                      <Checkbox
                                        checked={field.value?.includes(student.id)}
                                        onCheckedChange={(checked) => {
                                          return checked
                                            ? field.onChange([...(field.value || []), student.id])
                                            : field.onChange(
                                                field.value?.filter(
                                                  (value) => value !== student.id
                                                )
                                              )
                                        }}
                                      />
                                    </FormControl>
                                    <FormLabel className="font-normal text-sm">
                                      {student.firstName} {student.lastName} ({student.email})
                                    </FormLabel>
                                  </FormItem>
                                )
                              }}
                            />
                          )) : <p className='text-center text-sm text-muted-foreground py-4'>No students found.</p>}
                        </ScrollArea>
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
                <CardContent className='p-4 pt-0 space-y-3'>
                   <div className="relative">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input 
                      placeholder="Search faculty..." 
                      className="pl-8" 
                      value={facultySearch}
                      onChange={(e) => setFacultySearch(e.target.value)}
                    />
                  </div>
                  <FormField
                    control={control}
                    name="facultyIds"
                    render={({ field }) => (
                      <FormItem>
                        <ScrollArea className="h-48 rounded-md border p-4">
                          {filteredFaculty.length > 0 ? filteredFaculty.map((member) => (
                            <FormField
                              key={member.id}
                              control={control}
                              name="facultyIds"
                              render={({ field }) => {
                                return (
                                  <FormItem
                                    key={member.id}
                                    className="flex flex-row items-start space-x-3 space-y-0 mb-3"
                                  >
                                    <FormControl>
                                      <Checkbox
                                        checked={field.value?.includes(member.id)}
                                        onCheckedChange={(checked) => {
                                          return checked
                                            ? field.onChange([...(field.value || []), member.id])
                                            : field.onChange(
                                                field.value?.filter(
                                                  (value) => value !== member.id
                                                )
                                              )
                                        }}
                                      />
                                    </FormControl>
                                    <FormLabel className="font-normal text-sm">
                                      {member.firstName} {member.lastName} ({member.email})
                                    </FormLabel>
                                  </FormItem>
                                )
                              }}
                            />
                          )) : <p className='text-center text-sm text-muted-foreground py-4'>No faculty found.</p>}
                        </ScrollArea>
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
