import { SidebarInset } from "@/components/ui/sidebar";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Clock, MapPin, Bus, User, Siren } from "lucide-react";
import { DashboardHeader } from "@/components/dashboard-header";
import { Button } from "@/components/ui/button";

export default function StudentDashboard() {
  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <DashboardHeader
            title="Student Dashboard"
            description="Welcome back! Here's the latest on your ride."
          />
          
          <div className="grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle>Your Bus Location</CardTitle>
                  <CardDescription>Live tracking for Route 5.</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[450px] bg-muted rounded-lg flex items-center justify-center">
                    <p className="text-muted-foreground">Map Placeholder</p>
                  </div>
                </CardContent>
              </Card>
            </div>
            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle>Next Stop</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4">
                    <Clock className="w-6 h-6 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Estimated Arrival</p>
                      <p className="text-lg font-bold">8:15 AM</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <MapPin className="w-6 h-6 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Your Stop</p>
                      <p className="text-lg font-bold">Oak Avenue & 3rd St</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Trip Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-4">
                    <Bus className="w-6 h-6 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Bus Number</p>
                      <p className="text-lg font-bold">B-12</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <User className="w-6 h-6 text-primary" />
                    <div>
                      <p className="text-sm text-muted-foreground">Driver</p>
                      <p className="text-lg font-bold">Mr. Smith</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardHeader>
                  <CardTitle>Safety</CardTitle>
                </CardHeader>
                <CardContent>
                    <Button variant="destructive" className="w-full">
                        <Siren className="mr-2 h-4 w-4" /> Send SOS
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
