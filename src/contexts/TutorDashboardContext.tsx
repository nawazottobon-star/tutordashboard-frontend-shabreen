import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { clearStoredSession, readStoredSession, resetSessionHeartbeat } from "@/utils/session";

export type DeliveryFormat = "cohort" | "workshop" | "ondemand" | null;

export type TutorCourse = {
  courseId: string;
  slug: string;
  title: string;
  description?: string;
  role?: string;
};

type TutorDashboardContextValue = {
  session: ReturnType<typeof readStoredSession>;
  headers: Headers | undefined;
  isTutorOrAdmin: boolean;
  selectedCourseId: string | null;
  selectedFormat: DeliveryFormat;
  selectedCohortId: string | null;
  courses: TutorCourse[];
  coursesLoading: boolean;
  coursesFetched: boolean;
  coursesError: unknown;
  handleCourseSelect: (courseId: string | null) => void;
  handleFormatSelect: (format: DeliveryFormat) => void;
  handleCohortSelect: (cohortId: string | null) => void;
  handleLogout: () => void;
};

const TutorDashboardContext = createContext<TutorDashboardContextValue | null>(null);

export function TutorDashboardProvider({ children }: { children: ReactNode }) {
  const session = readStoredSession();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const didAutoSelectRef = useRef(false);

  const [selectedFormat, setSelectedFormat] = useState<DeliveryFormat>(() => {
    if (typeof window === "undefined") {
      return null;
    }
    return (sessionStorage.getItem("last_selected_format") as DeliveryFormat) || null;
  });

  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(() => {
    if (typeof window === "undefined") {
      return null;
    }
    return sessionStorage.getItem("last_selected_course") || null;
  });

  const [selectedCohortId, setSelectedCohortId] = useState<string | null>(() => {
    if (typeof window === "undefined") {
      return null;
    }
    return sessionStorage.getItem("last_selected_cohort_id");
  });

  useEffect(() => {
    if (!session) {
      return;
    }
    resetSessionHeartbeat();
  }, [session]);

  const headers = useMemo(() => {
    if (!session?.accessToken) return undefined;
    const h = new Headers();
    h.set("Authorization", `Bearer ${session.accessToken}`);
    return h;
  }, [session?.accessToken]);

  const isTutorOrAdmin = session?.role === "tutor" || session?.role === "admin";

  const {
    data: coursesResponse,
    isLoading: coursesLoading,
    isFetched: coursesFetched,
    error: coursesError,
  } = useQuery<{ courses: TutorCourse[] }>({
    queryKey: ["tutor-courses"],
    enabled: isTutorOrAdmin,
    queryFn: async () => {
      const response = await apiRequest(
        "GET",
        "/api/tutors/me/courses",
        undefined,
        headers ? { headers } : undefined
      );
      return response.json();
    },
  });

  const courses = coursesResponse?.courses ?? [];

  const handleFormatSelect = useCallback((format: DeliveryFormat) => {
    setSelectedFormat(format);
    if (typeof window === "undefined") {
      return;
    }
    if (format) {
      sessionStorage.setItem("last_selected_format", format);
    } else {
      sessionStorage.removeItem("last_selected_format");
    }
  }, []);

  const handleCourseSelect = useCallback((courseId: string | null) => {
    setSelectedCourseId(courseId);
    if (typeof window === "undefined") {
      return;
    }
    if (courseId) {
      sessionStorage.setItem("last_selected_course", courseId);
    } else {
      sessionStorage.removeItem("last_selected_course");
      handleFormatSelect(null);
    }
  }, [handleFormatSelect]);

  const handleCohortSelect = useCallback((cohortId: string | null) => {
    setSelectedCohortId(cohortId);
    if (typeof window === "undefined") {
      return;
    }
    if (cohortId) {
      sessionStorage.setItem("last_selected_cohort_id", cohortId);
    } else {
      sessionStorage.removeItem("last_selected_cohort_id");
    }
  }, []);

  useEffect(() => {
    if (didAutoSelectRef.current) {
      return;
    }
    if (!coursesFetched || courses.length === 0) {
      return;
    }

    if (!selectedCourseId) {
      const defaultCourseId = courses[0]?.courseId;
      if (defaultCourseId) {
        setSelectedCourseId(defaultCourseId);
        if (typeof window !== "undefined") {
          sessionStorage.setItem("last_selected_course", defaultCourseId);
        }
      }
    }

    if (!selectedFormat) {
      setSelectedFormat("cohort");
      if (typeof window !== "undefined") {
        sessionStorage.setItem("last_selected_format", "cohort");
      }
    }

    didAutoSelectRef.current = true;
  }, [courses, coursesFetched, selectedCourseId, selectedFormat]);

  const handleLogout = useCallback(() => {
    if (typeof window !== "undefined") {
      sessionStorage.removeItem("last_selected_course");
      sessionStorage.removeItem("last_selected_format");
      sessionStorage.removeItem("last_selected_cohort_id");
    }
    clearStoredSession();
    toast({ title: "Signed out" });
    setLocation("/become-a-tutor");
  }, [setLocation, toast]);

  const value: TutorDashboardContextValue = {
    session,
    headers,
    isTutorOrAdmin,
    selectedCourseId,
    selectedFormat,
    selectedCohortId,
    courses,
    coursesLoading,
    coursesFetched,
    coursesError,
    handleCourseSelect,
    handleFormatSelect,
    handleCohortSelect,
    handleLogout,
  };

  return <TutorDashboardContext.Provider value={value}>{children}</TutorDashboardContext.Provider>;
}

export function useTutorDashboard() {
  const context = useContext(TutorDashboardContext);
  if (!context) {
    throw new Error("useTutorDashboard must be used within TutorDashboardProvider.");
  }
  return context;
}
