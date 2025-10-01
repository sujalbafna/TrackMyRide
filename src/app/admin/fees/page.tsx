'use client';

import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  useUser,
} from '@/firebase';
import { collection, query, where, orderBy } from 'firebase/firestore';
import { SidebarInset } from '@/components/ui/sidebar';
import { DashboardHeader } from '@/components/dashboard-header';
import { Loader2 } from 'lucide-react';
import { UserProfile, Fee, WithId } from '@/lib/types';
import { useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { AssignFeeDialog } from './assign-fee-dialog';
import { columns } from './columns';
import { FeeTable } from './fee-table';

export default function FeeManagementPage() {
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const router = useRouter();

  const { data: users, isLoading: usersLoading } = useCollection<UserProfile>(
    useMemoFirebase(() => (firestore ? collection(firestore, 'users') : null), [firestore])
  );

  const { data: fees, isLoading: feesLoading } = useCollection<WithId<Fee>>(
    useMemoFirebase(() => (firestore ? query(collection(firestore, 'fees'), orderBy('createdAt', 'desc')) : null), [firestore])
  );

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login/admin');
    }
  }, [isUserLoading, user, router]);

  const students = useMemo(() => users?.filter(u => u.userType === 'student') || [], [users]);

  const feesWithStudentData = useMemo(() => {
    if (!fees || !students) return [];
    return fees.map(fee => {
      const student = students.find(s => s.id === fee.studentId);
      return {
        ...fee,
        studentName: student ? `${student.firstName} ${student.lastName}` : 'Unknown Student',
        studentEmail: student?.email || 'N/A',
      }
    })
  }, [fees, students]);

  const isLoading = usersLoading || feesLoading || isUserLoading;

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between mb-6 gap-4">
            <DashboardHeader
              title="Fee Management"
              description="Assign and track student fees and payments."
            />
            <AssignFeeDialog students={students || []} />
          </div>

          {isLoading ? (
            <div className="flex justify-center items-center h-96">
              <Loader2 className="h-12 w-12 animate-spin text-primary" />
            </div>
          ) : (
            <FeeTable columns={columns} data={feesWithStudentData || []} />
          )}
        </div>
      </main>
    </SidebarInset>
  );
}
