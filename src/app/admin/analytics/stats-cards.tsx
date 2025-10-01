
'use client';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Bus, CreditCard, Milestone, UserProfile, Users, WithId, Fee, Route } from "lucide-react";
import { useMemo } from "react";

interface StatsCardsProps {
    students: UserProfile[];
    buses: WithId<Bus>[];
    routes: WithId<Route>[];
    fees: WithId<Fee>[];
}

export function StatsCards({ students, buses, routes, fees }: StatsCardsProps) {

    const pendingFees = useMemo(() => {
        return fees.filter(fee => fee.status === 'pending' || fee.status === 'overdue').length;
    }, [fees]);

    return (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Students</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{students.length}</div>
                    <p className="text-xs text-muted-foreground">{students.length} students registered</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Buses</CardTitle>
                    <Bus className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{buses.length}</div>
                    <p className="text-xs text-muted-foreground">{buses.length} buses in the fleet</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Active Routes</CardTitle>
                    <Milestone className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{routes.length}</div>
                    <p className="text-xs text-muted-foreground">{routes.length} routes configured</p>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Pending Fees</CardTitle>
                    <CreditCard className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{pendingFees}</div>
                    <p className="text-xs text-muted-foreground">Outstanding fee payments</p>
                </CardContent>
            </Card>
        </div>
    );
}

    