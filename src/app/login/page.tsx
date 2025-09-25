
import { Bus, User, UserCog, UserCheck, CircleUserRound } from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function LoginPage() {
  const roles = [
    { name: "Admin", href: "/login/admin", icon: <UserCog className="w-10 h-10" /> },
    { name: "Student", href: "/login/student", icon: <User className="w-10 h-10" /> },
    { name: "Faculty", href: "/login/faculty", icon: <UserCheck className="w-10 h-10" /> },
    { name: "Driver", href: "/login/driver", icon: <CircleUserRound className="w-10 h-10" /> },
  ];

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-background p-4 relative">
       <Link href="/" className="absolute top-8 left-8 flex items-center gap-2 text-lg font-semibold text-foreground">
          <Bus className="h-6 w-6 text-primary" />
          <span>Track My Ride</span>
        </Link>
      <Card className="w-full max-w-2xl">
        <CardHeader className="items-center text-center">
          <CardTitle className="text-2xl">Please Select a Role</CardTitle>
          <CardDescription>
            To continue, please select your role from the options below.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {roles.map((role) => (
                <Link href={role.href} key={role.name} className="group">
                  <Card className="h-full hover:shadow-lg hover:border-primary transition-all duration-300 transform hover:-translate-y-1">
                    <CardHeader className="flex flex-col items-center justify-center text-center p-4">
                      <div className="p-3 bg-primary/10 rounded-full text-primary mb-3">
                        {role.icon}
                      </div>
                      <CardTitle className="text-lg font-headline">{role.name}</CardTitle>
                    </CardHeader>
                  </Card>
                </Link>
              ))}
            </div>
        </CardContent>
      </Card>
    </main>
  );
}
