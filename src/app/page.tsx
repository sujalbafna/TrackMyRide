import { Bus, User, UserCog, UserCheck, CircleUserRound, LogIn } from "lucide-react";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export default function Home() {
  const roles = [
    { name: "Admin", href: "/login/admin", icon: <UserCog className="w-10 h-10" />, description: "Manage buses, routes, users, and view analytics." },
    { name: "Student", href: "/login/student", icon: <User className="w-10 h-10" />, description: "Track your bus, book seats, and manage your profile." },
    { name: "Faculty", href: "/login/faculty", icon: <UserCheck className="w-10 h-10" />, description: "Mark attendance, manage bookings, and communicate." },
    { name: "Driver", href: "/login/driver", icon: <CircleUserRound className="w-10 h-10" />, description: "View your route, manage passengers, and send alerts." },
  ];

  return (
    <main className="flex flex-col items-center justify-center min-h-screen bg-background p-4">
      <div className="absolute top-8 right-8">
        <Button asChild>
          <Link href="/login">
            <LogIn className="mr-2 h-4 w-4" /> Login
          </Link>
        </Button>
      </div>
      <div className="text-center mb-12">
        <Bus className="w-24 h-24 text-primary mx-auto mb-4" />
        <h1 className="text-5xl font-bold font-headline text-foreground">
          Track My Ride
        </h1>
        <p className="text-muted-foreground mt-2 text-lg">
          Your smart school bus transportation solution.
        </p>
      </div>

      <div className="w-full max-w-4xl">
        <h2 className="text-2xl font-semibold text-center mb-6">Select Your Role to Login</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {roles.map((role) => (
            <Link href={role.href} key={role.name} className="group">
              <Card className="h-full hover:shadow-lg hover:border-primary transition-all duration-300 transform hover:-translate-y-1">
                <CardHeader className="flex flex-col items-center justify-center text-center p-6">
                  <div className="p-4 bg-primary/10 rounded-full text-primary mb-4">
                    {role.icon}
                  </div>
                  <CardTitle className="text-xl font-headline">{role.name}</CardTitle>
                  <CardDescription className="text-sm mt-2">{role.description}</CardDescription>
                </CardHeader>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
