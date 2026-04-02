import TutorShellLayout from "@/components/layout/TutorShellLayout";
import TutorDashboardPage from "@/pages/TutorDashboardPage";

export default function TutorLiveMonitorPage() {
  return (
    <TutorShellLayout>
      <TutorDashboardPage view="live-monitor" />
    </TutorShellLayout>
  );
}
