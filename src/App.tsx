import { Switch, Route, useLocation } from "wouter";
import { useEffect, useRef } from "react";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import ScrollToTop from "@/components/layout/ScrollToTop";
import { logoutAndRedirect, resetSessionHeartbeat, subscribeToSession } from "@/utils/session";
import NotFound from "@/pages/not-found";
import BecomeTutorPage from "@/pages/BecomeTutorPage";
import TutorCommandCenterPage from "@/pages/tutor/TutorCommandCenterPage";
import TutorClassroomPage from "@/pages/tutor/TutorClassroomPage";
import TutorLiveMonitorPage from "@/pages/tutor/TutorLiveMonitorPage";
import TutorMessagingPage from "@/pages/tutor/TutorMessagingPage";
import TutorTaskManagementPage from "@/pages/tutor/TutorTaskManagementPage";
import TutorOnboardingPage from "@/pages/tutor/TutorOnboardingPage";
import TutorCohortMembersPage from "@/pages/tutor/TutorCohortMembersPage";
import TutorLoginPage from "@/pages/TutorLoginPage";
import CourseSubmissionWizardPage from "@/pages/CourseSubmissionWizardPage";
import TutorCourseReviewPage from "@/pages/tutor/TutorCourseReviewPage";
import CourseCreationPendingPage from "@/pages/CourseCreationPendingPage";
import WorkshopCreatePage from "@/pages/WorkshopCreatePage";
import WorkshopDetailPage from "@/pages/WorkshopDetailPage";
import ColdCallManager from "@/pages/ColdCallManager";
import AdminDashboardPage from "@/pages/AdminDashboardPage";
import CourseBuilderIDE from "@/components/content-management/CourseBuilderIDE";
import { ThemeProvider } from "./context/ThemeContext";
import ThemeToggle from "./components/layout/ThemeToggle";

function TutorRedirect() {
  const [, setLocation] = useLocation();

  useEffect(() => {
    setLocation("/tutors/command-center");
  }, [setLocation]);

  return null;
}

function Router() {
  return (
    <Switch>
      {/* Tutor Routes Only */}
      <Route path="/become-a-tutor" component={BecomeTutorPage} />
      <Route path="/tutors/login" component={TutorLoginPage} />
      <Route path="/tutors/submit-course" component={CourseSubmissionWizardPage} />
      <Route path="/tutor/review/:submissionId" component={TutorCourseReviewPage} />
      <Route path="/tutors/pending" component={CourseCreationPendingPage} />
      <Route path="/tutors/command-center/onboarding" component={TutorOnboardingPage} />
      <Route path="/tutors/command-center/members" component={TutorCohortMembersPage} />
      <Route path="/tutors/command-center" component={TutorCommandCenterPage} />
      <Route path="/tutors/classroom" component={TutorClassroomPage} />
      <Route path="/tutors/live-monitor" component={TutorLiveMonitorPage} />
      <Route path="/tutors/messaging" component={TutorMessagingPage} />
      <Route path="/tutors/task-management" component={TutorTaskManagementPage} />
      <Route path="/tutors" component={TutorRedirect} />
      <Route path="/tutor" component={TutorRedirect} />
      <Route path="/tutors/workshops/create" component={WorkshopCreatePage} />
      <Route path="/tutors/workshops/:id" component={WorkshopDetailPage} />
      <Route path="/tutors/cold-calling" component={ColdCallManager} />

      {/* Admin Routes */}
      <Route path="/admin" component={AdminDashboardPage} />
      <Route path="/admin/builder/:courseId">
        {(params) => <CourseBuilderIDE params={params} />}
      </Route>

      {/* Default route - Tutor Landing Page */}
      <Route path="/" component={BecomeTutorPage} />

      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  const hadSessionRef = useRef(false);
  const logoutTriggeredRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const isAuthCallback = () => window.location.pathname === "/auth/callback";

    const unsubscribe = subscribeToSession((session) => {
      if (session?.accessToken) {
        hadSessionRef.current = true;
        logoutTriggeredRef.current = false;
        return;
      }

      const storedAuth = window.localStorage.getItem("isAuthenticated") === "true";
      if ((hadSessionRef.current || storedAuth) && !isAuthCallback() && !logoutTriggeredRef.current) {
        logoutTriggeredRef.current = true;
        logoutAndRedirect("/");
      }
    });

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && !isAuthCallback()) {
        resetSessionHeartbeat();
      }
    };

    const handleFocus = () => {
      if (!isAuthCallback()) {
        resetSessionHeartbeat();
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      unsubscribe();
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <ScrollToTop />
          <Toaster />
          <Router />
          
          {/* Emergency Floating Theme Toggle - Bottom Right */}
          <div className="fixed bottom-8 right-8 z-[9999] hidden lg:block">
            <ThemeToggle className="scale-125 shadow-2xl border-4 border-[#006BFF]/30" />
          </div>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
