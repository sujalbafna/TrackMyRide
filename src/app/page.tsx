
import { User, UserCog, UserCheck, CircleUserRound } from "lucide-react";
import Link from "next/link";
import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import Image from "next/image";

export default function Home() {
  const roles = [
    { name: "Admin", href: "/login/admin", icon: <UserCog className="w-10 h-10" />, description: "Manage buses, routes, users, and view analytics." },
    { name: "Student", href: "/login/student", icon: <User className="w-10 h-10" />, description: "Track your bus, view route info, and manage your profile." },
    { name: "Faculty", href: "/login/faculty", icon: <UserCheck className="w-10 h-10" />, description: "Mark attendance, communicate with passengers, and view route details." },
    { name: "Driver", href: "/login/driver", icon: <CircleUserRound className="w-10 h-10" />, description: "View your route, manage status, and send emergency alerts." },
  ];

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center bg-background p-4">
      <div className="absolute inset-0 -z-10">
        <Image
          src="https://images.unsplash.com/photo-1562774053-701939374585?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHwxfHx1bml2ZXJzaXR5JTIwY2FtcHVzfGVufDB8fHx8MTc1ODg3MzA4MHww&ixlib=rb-4.1.0&q=80&w=1080"
          alt="University Campus"
          fill
          style={{ objectFit: 'cover' }}
          className="opacity-20"
          data-ai-hint="university campus"
        />
        <div className="absolute inset-0 bg-background/60 backdrop-blur-sm"></div>
      </div>
      <div className="text-center mb-12">
        <Image src="/logo.png" alt="Logo" width={96} height={96} className="mx-auto mb-4" />
        <h1 className="text-5xl font-bold font-headline text-foreground">
          MIT Art, Design & Technology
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
              <Card className="h-full bg-background/80 backdrop-blur-lg hover:shadow-xl hover:border-primary transition-all duration-300 transform hover:-translate-y-1">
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
