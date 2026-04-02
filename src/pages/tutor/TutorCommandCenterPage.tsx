import TutorShellLayout from "@/components/layout/TutorShellLayout";
import TutorDashboardPage from "@/pages/TutorDashboardPage";

export default function TutorCommandCenterPage() {
  return (
    <TutorShellLayout>
      <TutorDashboardPage view="command-center" />
    </TutorShellLayout>
  );
}
