import TutorShellLayout from "@/components/layout/TutorShellLayout";
import TutorDashboardPage from "@/pages/TutorDashboardPage";

export default function TutorClassroomPage() {
  return (
    <TutorShellLayout>
      <TutorDashboardPage view="classroom" />
    </TutorShellLayout>
  );
}
