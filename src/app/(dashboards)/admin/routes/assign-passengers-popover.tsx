
'use client';

import { useState } from 'react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { ChevronsUpDown, UserPlus } from 'lucide-react';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { StopPassenger, UserProfile, WithId } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface AssignPassengersPopoverProps {
  allStudents: WithId<UserProfile>[];
  allFaculty: WithId<UserProfile>[];
  assignedPassengers: StopPassenger[];
  onUpdate: (newPassengers: StopPassenger[]) => void;
  disabled: boolean;
  assignedPassengersOnOtherStops: string[];
}

export function AssignPassengersPopover({
  allStudents,
  allFaculty,
  assignedPassengers,
  onUpdate,
  disabled,
  assignedPassengersOnOtherStops,
}: AssignPassengersPopoverProps) {
  const [open, setOpen] = useState(false);

  const allUsers = [...allStudents, ...allFaculty];
  const assignedPassengerIds = assignedPassengers.map(p => p.passengerId);

  const handleSelect = (userId: string) => {
    const isCurrentlySelected = assignedPassengerIds.includes(userId);
    let newPassengers: StopPassenger[];

    if (isCurrentlySelected) {
      newPassengers = assignedPassengers.filter((p) => p.passengerId !== userId);
    } else {
      newPassengers = [...assignedPassengers, { passengerId: userId, type: 'pickup' }];
    }
    onUpdate(newPassengers);
  };
  
  const handleTypeChange = (userId: string, type: 'pickup' | 'dropoff') => {
      const newPassengers = assignedPassengers.map(p => 
        p.passengerId === userId ? { ...p, type } : p
      );
      onUpdate(newPassengers);
  }

  const getPassengerName = (userId: string) => {
    const user = allUsers.find(u => u.id === userId);
    return user ? `${user.firstName} ${user.lastName}` : 'Unknown';
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
          disabled={disabled}
        >
          <div className='flex items-center truncate'>
            <UserPlus className="mr-2 h-4 w-4 shrink-0" />
            {assignedPassengerIds.length > 0 ? (
                <div className='flex flex-wrap gap-1'>
                    {assignedPassengerIds.slice(0, 2).map(id => (
                        <Badge variant="secondary" key={id}>{getPassengerName(id)}</Badge>
                    ))}
                    {assignedPassengerIds.length > 2 && <Badge>+{assignedPassengerIds.length - 2} more</Badge>}
                </div>
            ) : "Assign Passengers"}
          </div>

          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[300px] p-0">
        <Command>
          <CommandInput placeholder="Search users..." />
          <CommandList>
            <CommandEmpty>No users found.</CommandEmpty>
            <CommandGroup heading="Students">
              {allStudents.map((student) => {
                const selection = assignedPassengers.find(p => p.passengerId === student.id);
                const isSelected = !!selection;
                const isDisabled = !isSelected && assignedPassengersOnOtherStops.includes(student.id);

                return (
                  <CommandItem
                    key={student.id}
                    value={`${student.firstName} ${student.lastName} ${student.email}`}
                    onSelect={() => {
                        if (!isDisabled) {
                            handleSelect(student.id)
                        }
                    }}
                    className={cn('cursor-pointer', isDisabled && 'opacity-50 cursor-not-allowed')}
                  >
                    <div className='flex items-center w-full gap-2'>
                      <Checkbox
                        checked={isSelected}
                        disabled={isDisabled}
                        className="mr-2"
                        aria-labelledby={`user-${student.id}`}
                        onClick={(e) => e.stopPropagation()}
                        onCheckedChange={() => {
                            if (!isDisabled) {
                                handleSelect(student.id)
                            }
                        }}
                      />
                      <div id={`user-${student.id}`} className="flex-grow">
                          <p>{student.firstName} {student.lastName}</p>
                           {isDisabled && <p className='text-xs text-destructive'>Assigned to another stop</p>}
                      </div>
                      {isSelected && (
                          <Select
                            value={selection.type}
                            onValueChange={(value: 'pickup' | 'dropoff') => handleTypeChange(student.id, value)}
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
                  </CommandItem>
                );
              })}
            </CommandGroup>
            
            <CommandGroup heading="Faculty">
              {allFaculty.map((faculty) => {
                const selection = assignedPassengers.find(p => p.passengerId === faculty.id);
                const isSelected = !!selection;
                const isDisabled = !isSelected && assignedPassengersOnOtherStops.includes(faculty.id);

                return (
                  <CommandItem
                    key={faculty.id}
                    value={`${faculty.firstName} ${faculty.lastName} ${faculty.email}`}
                    onSelect={() => {
                        if (!isDisabled) {
                            handleSelect(faculty.id)
                        }
                    }}
                    className={cn('cursor-pointer', isDisabled && 'opacity-50 cursor-not-allowed')}
                  >
                     <div className='flex items-center w-full gap-2'>
                      <Checkbox
                        checked={isSelected}
                        disabled={isDisabled}
                        className="mr-2"
                        aria-labelledby={`user-${faculty.id}`}
                        onClick={(e) => e.stopPropagation()}
                        onCheckedChange={() => {
                            if (!isDisabled) {
                                handleSelect(faculty.id)
                            }
                        }}
                      />
                       <div id={`user-${faculty.id}`} className="flex-grow">
                          <p>{faculty.firstName} {faculty.lastName}</p>
                           {isDisabled && <p className='text-xs text-destructive'>Assigned to another stop</p>}
                      </div>
                       {isSelected && (
                          <Select
                            value={selection.type}
                            onValueChange={(value: 'pickup' | 'dropoff') => handleTypeChange(faculty.id, value)}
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
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
