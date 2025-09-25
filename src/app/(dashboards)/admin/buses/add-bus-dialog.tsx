'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { BusForm, busSchema } from './bus-form';
import { useFirestore } from '@/firebase';
import { collection, addDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { UserProfile } from '@/lib/types';


interface AddBusDialogProps {
  drivers: UserProfile[];
}

export function AddBusDialog({ drivers }: AddBusDialogProps) {
  const [open, setOpen] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof busSchema>>({
    resolver: zodResolver(busSchema),
    defaultValues: {
      licensePlate: '',
      capacity: 40,
      driverId: undefined,
    },
  });

  const onSubmit = async (values: z.infer<typeof busSchema>) => {
    try {
      if (!firestore) {
        throw new Error('Firestore not available');
      }
      
      const busesCollectionRef = collection(firestore, 'buses');
      await addDoc(busesCollectionRef, values);

      toast({
        title: 'Success',
        description: 'Bus has been added successfully.',
      });
      setOpen(false);
      form.reset();
    } catch (error) {
      console.error('Error adding bus:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Failed to add bus. Please try again.',
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Add Bus
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Bus</DialogTitle>
        </DialogHeader>
        <BusForm form={form} onSubmit={onSubmit} drivers={drivers} buttonText="Add Bus" />
      </DialogContent>
    </Dialog>
  );
}
