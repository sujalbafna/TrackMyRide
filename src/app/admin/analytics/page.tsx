
import { SidebarInset } from "@/components/ui/sidebar";
import { DashboardHeader } from "@/components/dashboard-header";
import { OptimizerTool } from "./optimizer-tool";

export default function Page() {
  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <DashboardHeader
            title="Route Optimization"
            description="Use AI to analyze traffic, student locations, and current routes to suggest more efficient paths."
          />
          <OptimizerTool />
        </div>
      </main>
    </SidebarInset>
  );
}
