import { SidebarInset } from "@/components/ui/sidebar";
import { OptimizeForm } from "./optimize-form";
import { DashboardHeader } from "@/components/dashboard-header";

export default function RouteOptimizationPage() {
  return (
    <SidebarInset>
      <main className="p-4 md:p-6 lg:p-8">
        <div className="max-w-6xl mx-auto">
          <DashboardHeader
            title="Route Optimization"
            description="Use GenAI to analyze traffic, locations, and current routes to suggest more efficient paths."
          />
          <OptimizeForm />
        </div>
      </main>
    </SidebarInset>
  );
}
