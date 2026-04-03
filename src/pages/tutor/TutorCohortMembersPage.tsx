import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import TutorShellLayout from "@/components/layout/TutorShellLayout";
import { useTutorDashboard } from "@/contexts/TutorDashboardContext";
import { apiRequest } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Info } from "lucide-react";

type CohortMember = {
  memberId: string;
  userId: string | null;
  email: string;
  status: string;
  batchNo: number;
  addedAt: string;
};

type CohortBatchProject = {
  projectId: string;
  batchNo: number;
  payload: any;
  createdAt: string;
  updatedAt: string;
};

const formatPayload = (payload: any, batchNo: number) => {
  if (!payload || typeof payload !== "object") {
    return { title: `Batch ${batchNo} Project`, notes: "No project details available." };
  }

  const title =
    (typeof payload.title === "string" && payload.title.trim()) ||
    (typeof payload.name === "string" && payload.name.trim()) ||
    (typeof payload.projectTitle === "string" && payload.projectTitle.trim()) ||
    `Batch ${batchNo} Project`;

  const notes =
    (typeof payload.notes === "string" && payload.notes.trim()) ||
    (typeof payload.summary === "string" && payload.summary.trim()) ||
    (typeof payload.description === "string" && payload.description.trim()) ||
    "No project notes provided.";

  return { title, notes };
};

function TutorCohortMembersContent() {
  const {
    headers,
    selectedCourseId,
    selectedCohortId,
    selectedFormat,
    courses,
  } = useTutorDashboard();
  const [, setLocation] = useLocation();
  const [search, setSearch] = useState("");
  const [selectedBatch, setSelectedBatch] = useState<number | null>(null);

  useEffect(() => {
    if (selectedFormat && selectedFormat !== "cohort") {
      setLocation("/tutors/command-center");
    }
  }, [selectedFormat, setLocation]);

  const {
    data: membersResponse,
    isLoading: membersLoading,
    isFetching: membersFetching,
  } = useQuery<{ members: CohortMember[] }>({
    queryKey: ["tutor-cohort-members", selectedCourseId, selectedCohortId],
    enabled: Boolean(selectedCourseId) && Boolean(selectedCohortId) && Boolean(headers),
    staleTime: 20_000,
    placeholderData: (previous) => previous,
    queryFn: async () => {
      const response = await apiRequest(
        "GET",
        `/api/tutors/${selectedCourseId}/cohorts/${selectedCohortId}/members`,
        undefined,
        headers ? { headers } : undefined
      );
      return response.json();
    },
  });

  const [localMembers, setLocalMembers] = useState<CohortMember[]>([]);

  useEffect(() => {
    setLocalMembers(membersResponse?.members ?? []);
  }, [membersResponse?.members]);

  const {
    data: projectsResponse,
    isLoading: projectsLoading,
    isFetching: projectsFetching,
  } = useQuery<{ projects: CohortBatchProject[] }>({
    queryKey: ["tutor-cohort-batch-projects", selectedCourseId, selectedCohortId],
    enabled: Boolean(selectedCourseId) && Boolean(selectedCohortId) && Boolean(headers),
    staleTime: 20_000,
    placeholderData: (previous) => previous,
    queryFn: async () => {
      const response = await apiRequest(
        "GET",
        `/api/tutors/${selectedCourseId}/cohorts/${selectedCohortId}/batch-projects`,
        undefined,
        headers ? { headers } : undefined
      );
      return response.json();
    },
  });

  const members = localMembers;
  const projects = projectsResponse?.projects ?? [];

  const batchOptions = useMemo(() => {
    const batches = new Set<number>();
    members.forEach((member) => batches.add(member.batchNo));
    projects.forEach((project) => batches.add(project.batchNo));
    return Array.from(batches).sort((a, b) => a - b);
  }, [members, projects]);

  useEffect(() => {
    if (batchOptions.length === 0) {
      setSelectedBatch(null);
      return;
    }
    if (!selectedBatch || !batchOptions.includes(selectedBatch)) {
      setSelectedBatch(batchOptions[0]);
    }
  }, [batchOptions, selectedBatch]);

  const filteredMembers = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return members;
    return members.filter((member) => member.email.toLowerCase().includes(query));
  }, [members, search]);

  const filteredProjects = useMemo(() => {
    if (!selectedBatch) return [];
    return projects.filter((project) => project.batchNo === selectedBatch);
  }, [projects, selectedBatch]);

  const courseTitle = courses.find((course) => course.courseId === selectedCourseId)?.title ?? "Selected course";

  const projectsByBatch = useMemo(() => {
    const map = new Map<number, CohortBatchProject[]>();
    projects.forEach((project) => {
      const batchList = map.get(project.batchNo) ?? [];
      batchList.push(project);
      map.set(project.batchNo, batchList);
    });
    return map;
  }, [projects]);

  const membersByBatch = useMemo(() => {
    const map = new Map<number, CohortMember[]>();
    filteredMembers.forEach((member) => {
      const batchList = map.get(member.batchNo) ?? [];
      batchList.push(member);
      map.set(member.batchNo, batchList);
    });
    return map;
  }, [filteredMembers]);

  const handleDragStart = (memberId: string) => (event: React.DragEvent<HTMLTableRowElement>) => {
    event.dataTransfer.setData("text/plain", memberId);
    event.dataTransfer.effectAllowed = "move";
  };

  const handleDropOnBatch = (batchNo: number) => (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const memberId = event.dataTransfer.getData("text/plain");
    if (!memberId) return;
    setLocalMembers((prev) =>
      prev.map((member) => (member.memberId === memberId ? { ...member, batchNo } : member)),
    );
  };

  const allowDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  };

  return (
    <div className="min-h-screen w-full pb-16 pt-6 text-[#1A202C]">
      <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[#006BFF]">Tutor Command Center</p>
              <h1 className="text-3xl font-black text-[#1A1A2E] tracking-tight">Cohort Members</h1>
              <p className="text-sm text-slate-500 mt-1">
                View cohort members and batch projects for <span className="font-bold text-[#1A1A2E]">{courseTitle}</span>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="outline"
                onClick={() => setLocation("/tutors/command-center")}
                className="h-10 rounded-[14px] border-slate-200 text-xs font-black uppercase tracking-widest hover:border-[#006BFF] hover:text-[#006BFF] transition-colors"
              >
                Back to Command Center
              </Button>
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by email"
                className="h-10 w-[200px] rounded-[14px] border-slate-200 bg-white text-sm focus-visible:ring-[#006BFF]/20 focus-visible:border-[#006BFF]"
            />
          </div>
        </div>

        {selectedFormat !== "cohort" ? (
          <Card className="border-slate-200 bg-white">
            <CardContent className="py-10 text-center text-slate-500">
              This page is only available for cohort programs. Switch the program selector to Cohorts.
            </CardContent>
          </Card>
        ) : !selectedCohortId ? (
          <Card className="border-slate-200 bg-white">
            <CardContent className="py-10 text-center text-slate-500">
              Select a cohort to view members and batch projects.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <p className="text-xs font-bold text-slate-400">
                {membersFetching ? (
                  <span className="text-[#006BFF] animate-pulse">Updating members...</span>
                ) : (
                  `${filteredMembers.length} active learners`
                )}
              </p>
              <span className="text-[10px] font-black uppercase tracking-widest text-[#006BFF] opacity-60">
                Drag members between batches (local only)
              </span>
            </div>

            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {batchOptions.map((batchNo) => {
                const batchMembers = membersByBatch.get(batchNo) ?? [];
                const projectForBatch = (projectsByBatch.get(batchNo) ?? [])[0];
                const formattedProject = projectForBatch ? formatPayload(projectForBatch.payload, batchNo) : null;

                return (
                  <Card key={`batch-${batchNo}`} className="border-slate-100 bg-white shadow-xl shadow-blue-500/5 rounded-[24px] overflow-hidden border-t-4 border-t-[#006BFF]">
                    <CardHeader className="flex flex-row items-start justify-between gap-4 p-6">
                      <div className="shrink-0">
                        <CardTitle className="text-xl font-black text-[#1A1A2E] leading-tight whitespace-nowrap">Batch {batchNo}</CardTitle>
                        <p className="text-[11px] font-bold text-slate-400 mt-0.5">{batchMembers.length} active learners</p>
                      </div>
                      <div className="flex-1 min-w-0 flex justify-end">
                        {formattedProject ? (
                          <div className="flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50/30 px-3 py-1.5 text-xs text-[#006BFF] max-w-full">
                            <span className="font-black uppercase tracking-widest text-[9px] truncate">
                              {formattedProject.title}
                            </span>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <button
                                  type="button"
                                  className="shrink-0 inline-flex h-5 w-5 items-center justify-center rounded-full border border-blue-200/50 text-[#006BFF] hover:bg-white transition-colors"
                                  aria-label="Project details"
                                >
                                  <Info className="h-3 w-3" />
                                </button>
                              </TooltipTrigger>
                              <TooltipContent side="top" align="start" className="max-w-xs">
                                <div className="space-y-2">
                                  <p className="text-[11px] font-semibold text-slate-700">
                                    {formattedProject.title}
                                  </p>
                                  <p className="text-[11px] text-slate-500 leading-relaxed">
                                    {formattedProject.notes}
                                  </p>
                                  <p className="text-[10px] uppercase tracking-widest text-slate-400">
                                    Updated{" "}
                                    {new Date(projectForBatch.updatedAt ?? projectForBatch.createdAt).toLocaleDateString("en-US", {
                                      month: "short",
                                      day: "numeric",
                                      year: "numeric",
                                    })}
                                  </p>
                                </div>
                              </TooltipContent>
                            </Tooltip>
                          </div>
                        ) : (
                          <Badge className="bg-slate-50 text-slate-400 border border-slate-200 text-[10px] font-black uppercase tracking-widest">
                            No project
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent className="pt-2 pb-4">
                      {membersLoading ? (
                        <p className="text-sm text-slate-400">Loading members...</p>
                      ) : batchMembers.length === 0 ? (
                        <div
                          className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center text-sm text-slate-400"
                          onDragOver={allowDrop}
                          onDrop={handleDropOnBatch(batchNo)}
                        >
                          Drop members here
                        </div>
                      ) : (
                        <div onDragOver={allowDrop} onDrop={handleDropOnBatch(batchNo)}>
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead className="text-[11px]">Email</TableHead>
                                <TableHead className="text-[11px]">Added</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {batchMembers.map((member) => (
                                <TableRow
                                  key={member.memberId}
                                  draggable
                                  onDragStart={handleDragStart(member.memberId)}
                                  className="cursor-grab active:cursor-grabbing"
                                >
                                  <TableCell className="py-2 text-[12px] text-slate-700">{member.email}</TableCell>
                                  <TableCell className="py-2 text-[11px] text-slate-400">
                                    {new Date(member.addedAt).toLocaleDateString("en-US", {
                                      month: "short",
                                      day: "numeric",
                                      year: "numeric",
                                    })}
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TutorCohortMembersPage() {
  return (
    <TutorShellLayout>
      <TutorCohortMembersContent />
    </TutorShellLayout>
  );
}
