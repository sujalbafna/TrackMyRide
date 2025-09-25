import { SidebarInset } from "@/components/ui/sidebar";
import { DashboardHeader } from "@/components/dashboard-header";
import { PlaceholderContent } from "@/components/placeholder-content";

export default function Page() {
  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <DashboardHeader
            title="Bus Attendance Management"
            description="Mark attendance of students manually in-app."
          />
          <PlaceholderContent />
        </div>
      </main>
    </SidebarInset>
  );
}
