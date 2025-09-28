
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
import { UserProfile, WithId } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';

interface AssignPassengersPopoverProps {
  allStudents: WithId<UserProfile>[];
  allFaculty: WithId<UserProfile>[];
  assignedPassengerIds: string[];
  onUpdate: (newPassengerIds: string[]) => void;
  disabled: boolean;
  assignedPassengersOnOtherStops: string[];
}

export function AssignPassengersPopover({
  allStudents,
  allFaculty,
  assignedPassengerIds,
  onUpdate,
  disabled,
  assignedPassengersOnOtherStops,
}: AssignPassengersPopoverProps) {
  const [open, setOpen] = useState(false);

  const allUsers = [...allStudents, ...allFaculty];

  const handleSelect = (userId: string) => {
    const newIds = assignedPassengerIds.includes(userId)
      ? assignedPassengerIds.filter((id) => id !== userId)
      : [...assignedPassengerIds, userId];
    onUpdate(newIds);
  };
  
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
                const isSelected = assignedPassengerIds.includes(student.id);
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
                    <div className='flex items-center w-full'>
                      <Checkbox
                        checked={isSelected}
                        disabled={isDisabled}
                        className="mr-2"
                        aria-labelledby={`user-${student.id}`}
                      />
                      <div id={`user-${student.id}`}>
                          <p>{student.firstName} {student.lastName}</p>
                           {isDisabled && <p className='text-xs text-destructive'>Assigned to another stop</p>}
                      </div>
                    </div>
                  </CommandItem>
                );
              })}
            </CommandGroup>
            
            <CommandGroup heading="Faculty">
              {allFaculty.map((faculty) => {
                const isSelected = assignedPassengerIds.includes(faculty.id);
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
                    <div className='flex items-center w-full'>
                      <Checkbox
                        checked={isSelected}
                        disabled={isDisabled}
                        className="mr-2"
                        aria-labelledby={`user-${faculty.id}`}
                      />
                       <div id={`user-${faculty.id}`}>
                          <p>{faculty.firstName} {faculty.lastName}</p>
                           {isDisabled && <p className='text-xs text-destructive'>Assigned to another stop</p>}
                      </div>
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
