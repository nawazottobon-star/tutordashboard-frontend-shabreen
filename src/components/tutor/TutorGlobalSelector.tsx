import { useEffect, useMemo } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useTutorDashboard, type DeliveryFormat } from "@/contexts/TutorDashboardContext";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Offering = {
  offeringId: string;
  title: string;
  programType: string;
  isActive: boolean;
  createdAt?: string;
};

type Cohort = {
  cohortId: string;
  name: string;
  startsAt?: string | null;
  endsAt?: string | null;
  isActive?: boolean;
};

const PROGRAM_LABELS: Record<string, string> = {
  cohort: "Cohorts",
  workshop: "Workshops",
  ondemand: "On-demand",
};

import { Home } from "lucide-react";

export default function TutorGlobalSelector() {
  const {
    headers,
    courses,
    coursesLoading,
    selectedCourseId,
    selectedFormat,
    selectedCohortId,
    handleCourseSelect,
    handleFormatSelect,
    handleCohortSelect,
  } = useTutorDashboard();
  const [location] = useLocation();

  const isOnboarding = location.startsWith("/tutors/command-center/onboarding");

  const { data: offeringsData, isLoading: offeringsLoading } = useQuery<{ offerings: Offering[] }>({
    queryKey: ["tutor-offerings", selectedCourseId],
    enabled: Boolean(selectedCourseId) && Boolean(headers),
    staleTime: 30_000,
    placeholderData: (previous) => previous,
    queryFn: async () => {
      const response = await apiRequest(
        "GET",
        `/api/tutors/${selectedCourseId}/offerings`,
        undefined,
        headers ? { headers } : undefined
      );
      return response.json();
    },
  });

  const { data: cohortsData, isLoading: cohortsLoading } = useQuery<{ cohorts: Cohort[] }>({
    queryKey: ["tutor-cohorts", selectedCourseId],
    enabled: Boolean(selectedCourseId) && Boolean(headers),
    staleTime: 30_000,
    placeholderData: (previous) => previous,
    queryFn: async () => {
      const response = await apiRequest(
        "GET",
        `/api/tutors/${selectedCourseId}/cohorts`,
        undefined,
        headers ? { headers } : undefined
      );
      return response.json();
    },
  });

  const offeringsByProgram = useMemo(() => {
    const grouped: Record<string, Offering[]> = { cohort: [], workshop: [], ondemand: [] };
    (offeringsData?.offerings ?? []).forEach((offering) => {
      const key = offering.programType;
      if (!grouped[key]) {
        grouped[key] = [];
      }
      grouped[key].push(offering);
    });
    return grouped;
  }, [offeringsData?.offerings]);

  const cohorts = useMemo(() => {
    const items = cohortsData?.cohorts ?? [];
    return [...items].sort((a, b) => {
      const dateA = a.startsAt ? new Date(a.startsAt).getTime() : 0;
      const dateB = b.startsAt ? new Date(b.startsAt).getTime() : 0;
      if (dateB !== dateA) return dateB - dateA;
      return a.name.localeCompare(b.name);
    });
  }, [cohortsData?.cohorts]);

  const availablePrograms = useMemo(() => {
    const programs: DeliveryFormat[] = [];
    if (cohorts.length > 0 || offeringsByProgram.cohort.length > 0) {
      programs.push("cohort");
    }
    if (offeringsByProgram.workshop.length > 0) {
      programs.push("workshop");
    }
    if (offeringsByProgram.ondemand.length > 0) {
      programs.push("ondemand");
    }
    return programs.filter((p): p is "cohort" | "workshop" | "ondemand" => p !== null);
  }, [cohorts.length, offeringsByProgram]);

  useEffect(() => {
    if (isOnboarding && selectedFormat !== "cohort") {
      handleFormatSelect("cohort");
    }
  }, [isOnboarding, selectedFormat, handleFormatSelect]);

  useEffect(() => {
    if (!selectedCourseId || availablePrograms.length === 0) {
      return;
    }
    if (!selectedFormat || !availablePrograms.includes(selectedFormat)) {
      handleFormatSelect(availablePrograms[0]);
    }
  }, [availablePrograms, handleFormatSelect, selectedCourseId, selectedFormat]);

  useEffect(() => {
    if (selectedFormat !== "cohort") {
      handleCohortSelect(null);
      return;
    }
    if (cohorts.length === 0) {
      handleCohortSelect(null);
      return;
    }
    if (!selectedCohortId || !cohorts.some((cohort) => cohort.cohortId === selectedCohortId)) {
      handleCohortSelect(cohorts[0].cohortId);
    }
  }, [cohorts, handleCohortSelect, selectedCohortId, selectedFormat]);

  const programDisabled = isOnboarding || !selectedCourseId || availablePrograms.length <= 1;
  const cohortDisabled = selectedFormat !== "cohort" || cohortsLoading || cohorts.length === 0;

  return (
    <div id="tour-selection-hub" className="flex items-center gap-1.5 rounded-2xl border border-slate-100 bg-white/80 px-3 py-1.5 shadow-sm flex-nowrap overflow-x-auto">
      <button
        onClick={() => handleCourseSelect(null)}
        className={`flex h-8 items-center gap-1.5 rounded-xl border border-transparent px-3 text-[10px] font-black uppercase tracking-widest transition-all ${
          !selectedCourseId
            ? "bg-blue-50 text-[#006BFF]"
            : "text-slate-400 hover:bg-slate-50 hover:text-slate-600"
        }`}
      >
        <Home className="w-3.5 h-3.5" />
        <span>Hub</span>
      </button>

      <span className="text-slate-200 shrink-0 mx-0.5">/</span>

      <Select value={selectedCourseId ?? undefined} onValueChange={handleCourseSelect}>
        <SelectTrigger className="h-8 min-w-[160px] rounded-xl border-slate-200 bg-white text-[10px] font-semibold">
          <SelectValue placeholder={coursesLoading ? "Loading courses..." : "Select course"} />
        </SelectTrigger>
        <SelectContent>
          {courses.map((course) => (
            <SelectItem key={course.courseId} value={course.courseId}>
              {course.title}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={selectedFormat ?? undefined}
        onValueChange={(value) => handleFormatSelect(value as DeliveryFormat)}
        disabled={programDisabled || offeringsLoading}
      >
        <SelectTrigger className="h-8 min-w-[130px] rounded-xl border-slate-200 bg-white text-[9px] font-black uppercase tracking-[0.2em] text-slate-600">
          <SelectValue placeholder={offeringsLoading ? "Loading..." : "Program"} />
        </SelectTrigger>
        <SelectContent>
          {availablePrograms.map((program) => (
            <SelectItem key={program} value={program} className="text-xs font-semibold">
              {PROGRAM_LABELS[program as string] || program}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      {selectedFormat === "cohort" && (
        <div id="tour-cohort-selector">
          <Select
            value={selectedCohortId ?? undefined}
            onValueChange={handleCohortSelect}
            disabled={cohortDisabled}
          >
            <SelectTrigger className="h-8 min-w-[150px] rounded-xl border-slate-200 bg-white text-[10px] font-semibold">
              <SelectValue
                placeholder={
                  cohortsLoading
                    ? "Loading cohorts..."
                    : cohorts.length === 0
                    ? "No cohorts"
                    : "Select cohort"
                }
              />
            </SelectTrigger>
            <SelectContent style={{ zIndex: 99999 }}>
              {cohorts.map((cohort) => (
                <SelectItem key={cohort.cohortId} value={cohort.cohortId}>
                  {cohort.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}
