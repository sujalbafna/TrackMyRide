
import { User, UserCog, UserCheck, CircleUserRound } from "lucide-react";
import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import Image from 'next/image';

export default function LoginPage() {
  const roles = [
    { name: "Admin", href: "/login/admin", icon: <UserCog className="w-10 h-10" /> },
    { name: "Student", href: "/login/student", icon: <User className="w-10 h-10" /> },
    { name: "Faculty", href: "/login/faculty", icon: <UserCheck className="w-10 h-10" /> },
    { name: "Driver", href: "/login/driver", icon: <CircleUserRound className="w-10 h-10" /> },
  ];

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 relative">
       <div className="absolute inset-0 -z-10">
        <Image
          src="https://plus.unsplash.com/premium_photo-1661962842425-9a9097759880?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3NDE5ODJ8MHwxfHNlYXJjaHwxfHx1bml2ZXJzaXR5JTIwY2FtcHVzJTIwZGFya3xlbnwwfHx8fDE3NTg4NzM1NTJ8MA&ixlib=rb-4.1.0&q=80&w=1080"
          alt="University Campus"
          fill
          style={{ objectFit: 'cover' }}
          className="opacity-20"
          data-ai-hint="university campus dark"
        />
        <div className="absolute inset-0 bg-background/60 backdrop-blur-sm"></div>
      </div>
      
       <Link href="/" className="absolute top-8 left-8 flex items-center gap-2 text-lg font-semibold text-foreground">
        <Image src="/logo.png" alt="Logo" width={32} height={32} />
        <span>MIT Art, Design & Technology</span>
      </Link>

      <Card className="w-full max-w-2xl bg-background/80 backdrop-blur-lg">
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
                  <Card className="h-full hover:shadow-lg hover:border-primary transition-all duration-300 transform hover:-translate-y-1 bg-background/50">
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
