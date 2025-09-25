import { SidebarInset } from "@/components/ui/sidebar";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PlayCircle, Users, Siren, Milestone } from "lucide-react";
import { DashboardHeader } from "@/components/dashboard-header";

export default function DriverDashboard() {
  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <DashboardHeader
            title="Driver Dashboard"
            description="Your route and passenger information for today."
          />

          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Your Route for Today</CardTitle>
                  <CardDescription>Route 5 - Morning Shift</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[450px] bg-muted rounded-lg flex items-center justify-center">
                    <p className="text-muted-foreground">Route Map Placeholder</p>
                  </div>
                </CardContent>
              </Card>
            </div>
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Route Status</CardTitle>
                  <CardDescription>Update your current status.</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-2">
                  <Button variant="outline"><PlayCircle className="mr-2" /> Start Route</Button>
                  <Button variant="outline"><Milestone className="mr-2" /> In-Transit</Button>
                  <Button variant="outline">Arrived</Button>
                  <Button variant="destructive">Cancel Route</Button>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Passengers</CardTitle>
                  <CardDescription>Total passengers for this trip.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center gap-4">
                    <Users className="w-8 h-8 text-primary" />
                    <p className="text-3xl font-bold">28 / 40</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Safety</CardTitle>
                </CardHeader>
                <CardContent>
                  <Button variant="destructive" className="w-full">
                    <Siren className="mr-2" /> Send Emergency Alert
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </SidebarInset>
  );
}
