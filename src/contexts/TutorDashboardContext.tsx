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

const normalizeFormatValue = (value: string | null): DeliveryFormat => {
  if (value === "cohort" || value === "workshop" || value === "ondemand") {
    return value;
  }
  return null;
};

const readStoredValue = (key: string) => {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem(key) ?? window.sessionStorage.getItem(key);
};

const readFromUrl = () => {
  if (typeof window === "undefined") {
    return { courseId: null, format: null, cohortId: null };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    courseId: params.get("courseId"),
    format: normalizeFormatValue(params.get("program")),
    cohortId: params.get("cohortId"),
  };
};

export function TutorDashboardProvider({ children }: { children: ReactNode }) {
  const session = readStoredSession();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const didAutoSelectRef = useRef(false);

  const urlSelection = readFromUrl();

  const [selectedFormat, setSelectedFormat] = useState<DeliveryFormat>(() => {
    if (typeof window === "undefined") {
      return null;
    }
    return urlSelection.format ?? normalizeFormatValue(readStoredValue("last_selected_format"));
  });

  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(() => {
    if (typeof window === "undefined") {
      return null;
    }
    return urlSelection.courseId ?? readStoredValue("last_selected_course");
  });

  const [selectedCohortId, setSelectedCohortId] = useState<string | null>(() => {
    if (typeof window === "undefined") {
      return null;
    }
    return urlSelection.cohortId ?? readStoredValue("last_selected_cohort_id");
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

  const updateUrlParams = useCallback((updates: Record<string, string | null>) => {
    if (typeof window === "undefined") {
      return;
    }
    const url = new URL(window.location.href);
    Object.entries(updates).forEach(([key, value]) => {
      if (value) {
        url.searchParams.set(key, value);
      } else {
        url.searchParams.delete(key);
      }
    });
    window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
  }, []);

  useEffect(() => {
    updateUrlParams({
      courseId: selectedCourseId,
      program: selectedFormat ?? null,
      cohortId: selectedCohortId,
    });
  }, [selectedCourseId, selectedCohortId, selectedFormat, updateUrlParams]);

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
      window.localStorage.setItem("last_selected_format", format);
    } else {
      window.localStorage.removeItem("last_selected_format");
    }
    updateUrlParams({ program: format ?? null });
    if (format !== "cohort") {
      updateUrlParams({ cohortId: null });
    }
  }, [updateUrlParams]);

  const handleCourseSelect = useCallback((courseId: string | null) => {
    setSelectedCourseId(courseId);
    if (typeof window === "undefined") {
      return;
    }
    if (courseId) {
      window.localStorage.setItem("last_selected_course", courseId);
    } else {
      window.localStorage.removeItem("last_selected_course");
      handleFormatSelect(null);
      updateUrlParams({ cohortId: null });
    }
    updateUrlParams({ courseId });
  }, [handleFormatSelect, updateUrlParams]);

  const handleCohortSelect = useCallback((cohortId: string | null) => {
    setSelectedCohortId(cohortId);
    if (typeof window === "undefined") {
      return;
    }
    if (cohortId) {
      window.localStorage.setItem("last_selected_cohort_id", cohortId);
    } else {
      window.localStorage.removeItem("last_selected_cohort_id");
    }
    updateUrlParams({ cohortId });
  }, [updateUrlParams]);

  useEffect(() => {
    if (didAutoSelectRef.current) {
      return;
    }
    if (!coursesFetched || courses.length === 0) {
      return;
    }

    if (!selectedCourseId || !courses.some((course) => course.courseId === selectedCourseId)) {
      const defaultCourseId = courses[0]?.courseId;
      if (defaultCourseId) {
        handleCourseSelect(defaultCourseId);
      }
    }

    if (!selectedFormat) {
      handleFormatSelect("cohort");
    }

    didAutoSelectRef.current = true;
  }, [courses, coursesFetched, handleCourseSelect, handleFormatSelect, selectedCourseId, selectedFormat]);

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    const syncFromExternal = () => {
      const params = new URLSearchParams(window.location.search);
      const courseId = params.get("courseId") ?? readStoredValue("last_selected_course");
      const format = normalizeFormatValue(params.get("program") ?? readStoredValue("last_selected_format"));
      const cohortId = params.get("cohortId") ?? readStoredValue("last_selected_cohort_id");

      if (courseId !== selectedCourseId) {
        setSelectedCourseId(courseId);
      }
      if (format !== selectedFormat) {
        setSelectedFormat(format);
      }
      if (cohortId !== selectedCohortId) {
        setSelectedCohortId(cohortId);
      }
    };

    window.addEventListener("popstate", syncFromExternal);
    window.addEventListener("storage", syncFromExternal);
    return () => {
      window.removeEventListener("popstate", syncFromExternal);
      window.removeEventListener("storage", syncFromExternal);
    };
  }, [selectedCohortId, selectedCourseId, selectedFormat]);

  const handleLogout = useCallback(() => {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("last_selected_course");
      window.localStorage.removeItem("last_selected_format");
      window.localStorage.removeItem("last_selected_cohort_id");
      updateUrlParams({ courseId: null, program: null, cohortId: null });
    }
    clearStoredSession();
    toast({ title: "Signed out" });
    setLocation("/become-a-tutor");
  }, [setLocation, toast, updateUrlParams]);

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
