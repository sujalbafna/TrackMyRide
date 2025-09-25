import { SidebarInset } from "@/components/ui/sidebar";
import { DashboardHeader } from "@/components/dashboard-header";
import { PlaceholderContent } from "@/components/placeholder-content";

export default function Page() {
  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <DashboardHeader
            title="Seat Booking & Management"
            description="Reserve or cancel your seat for a trip on a daily or weekly schedule."
          />
          <PlaceholderContent />
        </div>
      </main>
    </SidebarInset>
  );
}
