
'use client';

import {
  useCollection,
  useFirestore,
  useMemoFirebase,
  useUser,
} from '@/firebase';
import { collection, query, where, doc, updateDoc } from 'firebase/firestore';
import { SidebarInset } from '@/components/ui/sidebar';
import { DashboardHeader } from '@/components/dashboard-header';
import { Loader2, Check, X, Search, Mail, MapPin, User, ShieldCheck, CreditCard } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { UserProfile, WithId } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';

export default function RequestsPage() {
  const firestore = useFirestore();
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  
  const [rejectingUser, setRejectingUser] = useState<WithId<UserProfile> | null>(null);
  const [rejectionFeedback, setRejectionReason] = useState('');
  const [isRejecting, setIsRejecting] = useState(false);

  const requestsRef = useMemoFirebase(
    () => (firestore && user?.uid && !isUserLoading ? query(collection(firestore, 'users'), where('approvalStatus', '==', 'pending')) : null),
    [firestore, user?.uid, isUserLoading]
  );
  const { data: requests, isLoading: requestsLoading } = useCollection<UserProfile>(requestsRef);

  useEffect(() => {
    if (!isUserLoading && !user) {
      router.push('/login/admin');
    }
  }, [isUserLoading, user, router]);

  const handleAction = async (userId: string, status: 'approved' | 'rejected', feedback?: string) => {
    if (!firestore) return;

    try {
        const userDocRef = doc(firestore, 'users', userId);
        if (status === 'approved') {
            await updateDoc(userDocRef, { approvalStatus: 'approved' });
            toast({ title: "Request Approved", description: "User has been granted access." });
        } else {
            await updateDoc(userDocRef, { 
                approvalStatus: 'rejected',
                rejectionReason: feedback || 'No reason provided.'
            });
            toast({ title: "Request Rejected", description: "The application was declined with feedback." });
        }
    } catch (error) {
        console.error("Error updating request:", error);
        toast({ variant: 'destructive', title: "Error", description: "Failed to process request." });
    }
  }

  const confirmRejection = async () => {
    if (!rejectingUser) return;
    setIsRejecting(true);
    await handleAction(rejectingUser.id, 'rejected', rejectionFeedback);
    setIsRejecting(false);
    setRejectingUser(null);
    setRejectionReason('');
  }

  const filteredRequests = useMemo(() => {
    if (!requests) return [];
    if (!searchQuery) return requests;
    const q = searchQuery.toLowerCase();
    return requests.filter(r => 
        `${r.firstName} ${r.lastName}`.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.rollNumber?.toLowerCase().includes(q) ||
        r.employeeCode?.toLowerCase().includes(q)
    );
  }, [requests, searchQuery]);

  const studentRequests = useMemo(() => filteredRequests.filter(r => r.userType === 'student'), [filteredRequests]);
  const facultyRequests = useMemo(() => filteredRequests.filter(r => r.userType === 'faculty'), [filteredRequests]);
  const driverRequests = useMemo(() => filteredRequests.filter(r => r.userType === 'driver'), [filteredRequests]);
  const terminalRequests = useMemo(() => filteredRequests.filter(r => r.userType === 'buses'), [filteredRequests]);

  const isLoading = requestsLoading || isUserLoading;

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  const RequestTable = ({ data, type }: { data: WithId<UserProfile>[], type: string }) => (
    <div className="rounded-md border bg-card shadow-sm overflow-hidden">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            <TableHead className="w-[200px] font-bold">Name</TableHead>
            <TableHead className="font-bold">Email</TableHead>
            <TableHead className="font-bold">{type === 'driver' || type === 'buses' ? 'ID Code' : 'College ID'}</TableHead>
            {(type === 'student' || type === 'faculty') && <TableHead className="font-bold">Department</TableHead>}
            <TableHead className="font-bold">Address</TableHead>
            <TableHead className="text-right font-bold">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.length > 0 ? (
            data.map((req) => (
              <TableRow key={req.id} className="hover:bg-muted/30 transition-colors">
                <TableCell className="font-medium">
                  <div className="flex items-center gap-2">
                    <div className="bg-primary/10 p-1.5 rounded-full text-primary">
                        <User className="w-3.5 h-3.5" />
                    </div>
                    {req.firstName} {req.lastName}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5 text-muted-foreground text-xs">
                    <Mail className="w-3 h-3" />
                    {req.email}
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5 text-xs">
                    {type === 'driver' || type === 'buses' ? (
                        <ShieldCheck className="w-3 h-3 text-muted-foreground" />
                    ) : (
                        <CreditCard className="w-3 h-3 text-muted-foreground" />
                    )}
                    {req.rollNumber || req.employeeCode || 'N/A'}
                  </div>
                </TableCell>
                {(type === 'student' || type === 'faculty') && (
                    <TableCell className="text-xs">{req.department || 'N/A'}</TableCell>
                )}
                <TableCell>
                  <div className="flex items-start gap-1.5 text-xs max-w-[200px]">
                    <MapPin className="w-3 h-3 mt-0.5 text-muted-foreground flex-shrink-0" />
                    <span className="truncate">{req.stopName || req.address || 'N/A'}</span>
                  </div>
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-2">
                    <Button 
                        size="sm"
                        variant="outline" 
                        className="h-8 text-destructive border-destructive/20 hover:bg-destructive hover:text-white"
                        onClick={() => setRejectingUser(req)}
                    >
                        <X className="w-3.5 h-3.5 mr-1" /> Reject
                    </Button>
                    <Button 
                        size="sm" 
                        className="h-8 bg-green-600 hover:bg-green-700 text-white"
                        onClick={() => handleAction(req.id, 'approved')}
                    >
                        <Check className="w-3.5 h-3.5 mr-1" /> Accept
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          ) : (
            <TableRow>
              <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                <div className="flex flex-col items-center gap-2">
                    <Search className="w-8 h-8 opacity-20" />
                    <p>No pending {type} requests found.</p>
                </div>
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>
    </div>
  );

  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <DashboardHeader
            title="Joining Requests"
            description="Manage registration applications from students, faculty, and operators."
          />

          <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-6">
            <div className="relative flex-1 w-full max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                    placeholder="Filter by name, email, or ID..." 
                    className="pl-10"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>
            <div className="flex items-center gap-4">
                <Badge variant="secondary" className="px-3 py-1">
                    Pending Total: {requests?.length || 0}
                </Badge>
            </div>
          </div>

          <Tabs defaultValue="students" className="w-full">
            <TabsList className="mb-6 w-full md:w-auto justify-start overflow-x-auto h-auto p-1 bg-muted/50 border">
              <TabsTrigger value="students" className="data-[state=active]:bg-background data-[state=active]:shadow-sm">
                Students ({studentRequests.length})
              </TabsTrigger>
              <TabsTrigger value="faculty" className="data-[state=active]:bg-background data-[state=active]:shadow-sm">
                Faculty ({facultyRequests.length})
              </TabsTrigger>
              <TabsTrigger value="drivers" className="data-[state=active]:bg-background data-[state=active]:shadow-sm">
                Drivers ({driverRequests.length})
              </TabsTrigger>
              <TabsTrigger value="buses" className="data-[state=active]:bg-background data-[state=active]:shadow-sm">
                Terminals ({terminalRequests.length})
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="students">
                <RequestTable data={studentRequests} type="student" />
            </TabsContent>
            
            <TabsContent value="faculty">
                <RequestTable data={facultyRequests} type="faculty" />
            </TabsContent>
            
            <TabsContent value="drivers">
                <RequestTable data={driverRequests} type="driver" />
            </TabsContent>

            <TabsContent value="buses">
                <RequestTable data={terminalRequests} type="buses" />
            </TabsContent>
          </Tabs>
        </div>
      </main>

      <Dialog open={!!rejectingUser} onOpenChange={(open) => !open && setRejectingUser(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Request</DialogTitle>
            <DialogDescription>
              Explain why <strong>{rejectingUser?.firstName} {rejectingUser?.lastName}</strong> is being rejected. This feedback will be shown to them.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Textarea
              placeholder="e.g., Please provide a valid college identity card. Address is outside pickup range."
              value={rejectionFeedback}
              onChange={(e) => setRejectionReason(e.target.value)}
              rows={4}
              className="resize-none"
            />
          </div>
          <DialogFooter className="sm:justify-between">
            <Button variant="ghost" onClick={() => setRejectingUser(null)}>Cancel</Button>
            <Button 
              variant="destructive" 
              onClick={confirmRejection}
              disabled={isRejecting || !rejectionFeedback.trim()}
            >
              {isRejecting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <X className="mr-2 h-4 w-4" />}
              Send & Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </SidebarInset>
  );
}
