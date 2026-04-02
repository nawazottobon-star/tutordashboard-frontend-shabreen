import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Check, ClipboardList, Loader2, X } from "lucide-react";
import TutorShellLayout from "@/components/layout/TutorShellLayout";
import { apiRequest } from "@/lib/queryClient";
import { useTutorDashboard } from "@/contexts/TutorDashboardContext";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

type Offering = {
  offeringId: string;
  title: string;
  programType: string;
  isActive: boolean;
};

type Registration = {
  registrationId: string;
  offeringId: string;
  fullName: string;
  email: string;
  phoneNumber?: string | null;
  collegeName?: string | null;
  yearOfPassing?: string | null;
  branch?: string | null;
  status: "pending" | "assessed" | "approved" | "rejected";
  createdAt: string;
  questionsSnapshot?: unknown;
  questions_snapshot?: unknown;
  answersJson?: unknown;
  answers_json?: unknown;
};

type QuestionAnswer = {
  question: string;
  answer: string;
};

type QuestionMeta = {
  id?: string;
  text?: string;
  answer?: unknown;
};

const parseMaybeJson = (raw: unknown): unknown => {
  if (typeof raw !== "string") {
    return raw;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return raw;
  }
};

const formatAnswerValue = (value: unknown): string => {
  if (value === null || value === undefined) {
    return "";
  }
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    const parts = value
      .map((item) => formatAnswerValue(item))
      .filter((item) => item.length > 0);
    return parts.join(", ");
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    const preferred =
      record.answer ?? record.response ?? record.value ?? record.text ?? record.label ?? record.option;
    if (preferred !== undefined) {
      return formatAnswerValue(preferred);
    }
    try {
      return JSON.stringify(value, null, 2);
    } catch {
      return String(value);
    }
  }
  return String(value);
};

const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  assessed: "Pending",
  approved: "Onboarded",
  rejected: "Rejected",
};

const STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-50 text-amber-700 border-amber-200",
  assessed: "bg-amber-50 text-amber-700 border-amber-200",
  approved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  rejected: "bg-rose-50 text-rose-700 border-rose-200",
};

const extractQuestionAnswers = (rawQuestions: unknown, rawAnswers: unknown): QuestionAnswer[] => {
  const questionsValue = parseMaybeJson(rawQuestions);
  const answersValue = parseMaybeJson(rawAnswers);

  const answersMap: Record<string, unknown> = (() => {
    if (!answersValue) {
      return {};
    }
    if (Array.isArray(answersValue)) {
      return answersValue.reduce<Record<string, unknown>>((acc, item, index) => {
        if (item && typeof item === "object") {
          const obj = item as Record<string, unknown>;
          const id = String(obj.questionId ?? obj.question_id ?? obj.id ?? index);
          acc[id] = obj.answer ?? obj.response ?? obj.value ?? obj.text ?? obj.label ?? obj.option ?? obj;
        } else {
          acc[String(index)] = item;
        }
        return acc;
      }, {});
    }
    if (typeof answersValue === "object") {
      return answersValue as Record<string, unknown>;
    }
    return { response: answersValue };
  })();

  const questionList: QuestionMeta[] = (() => {
    if (!questionsValue) {
      return [];
    }
    if (Array.isArray(questionsValue)) {
      return questionsValue.map((item) => ({
        id: String(item?.questionId ?? item?.question_id ?? item?.id ?? ""),
        text: String(item?.questionText ?? item?.question_text ?? item?.question ?? item?.prompt ?? ""),
        answer: item?.answer ?? item?.response ?? item?.value,
      }));
    }
    if (typeof questionsValue === "object" && questionsValue !== null) {
      const maybeQuestions = (questionsValue as { questions?: unknown[] }).questions;
      if (Array.isArray(maybeQuestions)) {
        return maybeQuestions.map((item) => ({
          id: String(item?.questionId ?? item?.question_id ?? item?.id ?? ""),
          text: String(item?.questionText ?? item?.question_text ?? item?.question ?? item?.prompt ?? ""),
          answer: item?.answer ?? item?.response ?? item?.value,
        }));
      }
    }
    return [];
  })();

  if (questionList.length > 0) {
    return questionList.map((item, index) => {
      const fallbackQuestion = item.text && item.text !== "undefined" ? item.text : `Question ${index + 1}`;
      const answerFromMap = item.id ? answersMap[item.id] : undefined;
      const resolved = answerFromMap ?? item.answer;
      const rendered = formatAnswerValue(resolved);
      return {
        question: fallbackQuestion,
        answer: rendered.length > 0 ? rendered : "—",
      };
    });
  }

  if (Object.keys(answersMap).length > 0) {
    return Object.entries(answersMap).map(([key, value]) => ({
      question: key,
      answer: formatAnswerValue(value) || "—",
    }));
  }

  if (typeof questionsValue === "string") {
    return [{ question: "Response", answer: questionsValue }];
  }

  return [];
};

function TutorOnboardingContent() {
  const {
    headers,
    isTutorOrAdmin,
    courses,
    coursesLoading,
    selectedCourseId,
    handleCourseSelect,
  } = useTutorDashboard();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [selectedOfferingId, setSelectedOfferingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");
  const [selectedReg, setSelectedReg] = useState<Registration | null>(null);

  const {
    data: registrationsData,
    isLoading: registrationsLoading,
    isFetching: registrationsFetching,
  } = useQuery<{ offerings: Offering[]; registrations: Registration[] }>({
    queryKey: ["onboarding-registrations", selectedCourseId, selectedOfferingId],
    enabled: !!selectedCourseId && isTutorOrAdmin,
    placeholderData: (previous) => previous,
    staleTime: 15000,
    queryFn: async () => {
      const params = new URLSearchParams({ programType: "cohort" });
      if (selectedOfferingId) {
        params.set("offeringId", selectedOfferingId);
      }
      const response = await apiRequest(
        "GET",
        `/api/tutors/${selectedCourseId}/registrations?${params.toString()}`,
        undefined,
        headers ? { headers } : undefined
      );
      return response.json();
    },
  });

  const offerings = registrationsData?.offerings ?? [];
  const registrations = registrationsData?.registrations ?? [];
  const normalizedRegs = registrations.map((reg) => ({
    ...reg,
    status: reg.status === "assessed" ? "pending" : reg.status,
  }));

  const filteredRegs = normalizedRegs.filter((reg) => {
    if (statusFilter === "all") return true;
    return reg.status === statusFilter;
  });

  const pendingCount = normalizedRegs.filter((reg) => reg.status === "pending").length;
  const approvedCount = normalizedRegs.filter((reg) => reg.status === "approved").length;
  const rejectedCount = normalizedRegs.filter((reg) => reg.status === "rejected").length;

  useEffect(() => {
    if (!selectedOfferingId && offerings.length > 0) {
      setSelectedOfferingId(offerings[0]?.offeringId ?? null);
      return;
    }
    if (selectedOfferingId && offerings.length > 0 && !offerings.some((o) => o.offeringId === selectedOfferingId)) {
      setSelectedOfferingId(offerings[0]?.offeringId ?? null);
    }
  }, [offerings, selectedOfferingId]);

  const statusMutation = useMutation({
    mutationFn: async ({ regId, status, offeringId }: { regId: string; status: "approved" | "rejected"; offeringId: string }) => {
      const response = await apiRequest(
        "PATCH",
        `/api/tutors/${selectedCourseId}/registrations/${regId}`,
        { status },
        headers ? { headers } : undefined
      );
      return response.json();
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["onboarding-registrations", selectedCourseId, selectedOfferingId] });
      toast({
        title: variables.status === "approved" ? "Student onboarded" : "Registration rejected",
      });
      setSelectedReg((current) => (current?.registrationId === variables.regId ? null : current));
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Action failed",
        description: "Please try again.",
      });
    },
  });

  const selectedOfferingLabel = offerings.find((o) => o.offeringId === selectedOfferingId)?.title ?? "Select cohort";

  return (
    <>
      <div className="px-6 pb-12 pt-8 md:px-10">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Command Center</p>
            <h1 className="mt-2 text-2xl font-semibold text-slate-900">Student Onboarding</h1>
            <p className="mt-1 text-sm text-slate-500">Review new registrations and approve or reject onboarding.</p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <Select value={selectedCourseId ?? undefined} onValueChange={handleCourseSelect}>
              <SelectTrigger className="w-full min-w-[200px] bg-white">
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
            <Select value={selectedOfferingId ?? undefined} onValueChange={(value) => setSelectedOfferingId(value)}>
              <SelectTrigger className="w-full min-w-[220px] bg-white">
                <SelectValue placeholder={registrationsLoading ? "Loading cohorts..." : "Select cohort"} />
              </SelectTrigger>
              <SelectContent>
                {offerings.map((offering) => (
                  <SelectItem key={offering.offeringId} value={offering.offeringId}>
                    {offering.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" onClick={() => setLocation("/tutors/command-center")}>
              Back to Command Center
            </Button>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="text-xs text-slate-500">Pending</p>
                <p className="text-xl font-semibold text-slate-900">{pendingCount}</p>
              </div>
              <Badge variant="outline" className="border-amber-200 bg-amber-50 text-amber-700">
                Needs review
              </Badge>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="text-xs text-slate-500">Onboarded</p>
                <p className="text-xl font-semibold text-slate-900">{approvedCount}</p>
              </div>
              <Badge variant="outline" className="border-emerald-200 bg-emerald-50 text-emerald-700">
                Approved
              </Badge>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="flex items-center justify-between p-4">
              <div>
                <p className="text-xs text-slate-500">Rejected</p>
                <p className="text-xl font-semibold text-slate-900">{rejectedCount}</p>
              </div>
              <Badge variant="outline" className="border-rose-200 bg-rose-50 text-rose-700">
                Rejected
              </Badge>
            </CardContent>
          </Card>
        </div>

        <Card className="mt-6">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="text-base font-semibold text-slate-900">Registrations</CardTitle>
              <p className="text-xs text-slate-500">{selectedOfferingLabel}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              {(["all", "pending", "approved", "rejected"] as const).map((status) => (
                <Button
                  key={status}
                  size="sm"
                  variant={statusFilter === status ? "default" : "outline"}
                  onClick={() => setStatusFilter(status)}
                >
                  {status === "all" ? "All" : STATUS_LABELS[status]}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent>
            {coursesLoading ? (
              <div className="py-12 text-center text-sm text-slate-500">Loading courses…</div>
            ) : !selectedCourseId ? (
              <div className="py-12 text-center text-sm text-slate-500">Select a course to view registrations.</div>
            ) : registrationsLoading ? (
              <div className="py-12 flex items-center justify-center gap-3 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading registrations…
              </div>
            ) : offerings.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">
                No cohort offerings found for this course yet.
              </div>
            ) : filteredRegs.length === 0 ? (
              <div className="py-12 text-center text-sm text-slate-500">No registrations found for this filter.</div>
            ) : (
              <>
                {registrationsFetching && (
                  <div className="mb-3 text-xs text-slate-400 flex items-center gap-2">
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Updating…
                  </div>
                )}
                <div className="hidden md:block">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Submitted</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredRegs.map((reg) => (
                        <TableRow key={reg.registrationId}>
                          <TableCell>
                            <div className="font-semibold text-slate-900">{reg.fullName}</div>
                            <div className="text-xs text-slate-500">{reg.phoneNumber || "No phone"}</div>
                          </TableCell>
                          <TableCell>{reg.email}</TableCell>
                          <TableCell className="text-xs text-slate-500">
                            {new Date(reg.createdAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={STATUS_STYLES[reg.status]}>
                              {STATUS_LABELS[reg.status]}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <Button size="sm" variant="outline" onClick={() => setSelectedReg(reg)}>
                                View Q&A
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                disabled={statusMutation.isPending || reg.status !== "pending" || !selectedOfferingId}
                                onClick={() =>
                                  statusMutation.mutate({
                                    regId: reg.registrationId,
                                    status: "rejected",
                                    offeringId: reg.offeringId || selectedOfferingId!,
                                  })
                                }
                              >
                                Reject
                              </Button>
                              <Button
                                size="sm"
                                disabled={statusMutation.isPending || reg.status !== "pending" || !selectedOfferingId}
                                onClick={() =>
                                  statusMutation.mutate({
                                    regId: reg.registrationId,
                                    status: "approved",
                                    offeringId: reg.offeringId || selectedOfferingId!,
                                  })
                                }
                              >
                                Onboard
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <div className="grid gap-4 md:hidden">
                  {filteredRegs.map((reg) => (
                    <Card key={reg.registrationId} className="border-slate-200">
                      <CardContent className="p-4 space-y-3">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="font-semibold text-slate-900">{reg.fullName}</p>
                            <p className="text-xs text-slate-500">{reg.email}</p>
                          </div>
                          <Badge variant="outline" className={STATUS_STYLES[reg.status]}>
                            {STATUS_LABELS[reg.status]}
                          </Badge>
                        </div>
                        <div className="text-xs text-slate-500">
                          Submitted{" "}
                          {new Date(reg.createdAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <Button size="sm" variant="outline" onClick={() => setSelectedReg(reg)}>
                            View Q&A
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={statusMutation.isPending || reg.status !== "pending" || !selectedOfferingId}
                            onClick={() =>
                              statusMutation.mutate({
                                regId: reg.registrationId,
                                status: "rejected",
                                offeringId: reg.offeringId || selectedOfferingId!,
                              })
                            }
                          >
                            Reject
                          </Button>
                          <Button
                            size="sm"
                            disabled={statusMutation.isPending || reg.status !== "pending" || !selectedOfferingId}
                            onClick={() =>
                              statusMutation.mutate({
                                regId: reg.registrationId,
                                status: "approved",
                                offeringId: reg.offeringId || selectedOfferingId!,
                              })
                            }
                          >
                            Onboard
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <Dialog open={!!selectedReg} onOpenChange={(open) => (!open ? setSelectedReg(null) : undefined)}>
        <DialogContent className="max-w-2xl w-full">
          <DialogHeader>
            <DialogTitle className="text-lg font-semibold">Onboarding Answers</DialogTitle>
            <p className="text-xs text-slate-500">
              {selectedReg?.fullName} · {selectedReg?.email}
            </p>
          </DialogHeader>
          <div className="mt-4 space-y-4 max-h-[60vh] overflow-y-auto pr-2">
            {(() => {
              const answers = extractQuestionAnswers(
                selectedReg?.questionsSnapshot ?? selectedReg?.questions_snapshot,
                selectedReg?.answersJson ?? selectedReg?.answers_json
              );

              if (answers.length === 0) {
                return (
                  <div className="py-10 text-center text-sm text-slate-500">
                    <ClipboardList className="mx-auto mb-3 h-8 w-8 text-slate-300" />
                    No questions snapshot found for this registration.
                  </div>
                );
              }

              return answers.map((item, index) => (
                <div key={`${item.question}-${index}`} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <p className="text-sm font-semibold text-slate-900">{item.question}</p>
                  <p className="mt-2 text-sm text-slate-600">{item.answer || "—"}</p>
                </div>
              ));
            })()}
          </div>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={() => setSelectedReg(null)}>
              Close
            </Button>
            {selectedReg?.status === "pending" && (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="outline"
                  disabled={statusMutation.isPending || !selectedOfferingId}
                  onClick={() =>
                    statusMutation.mutate({
                      regId: selectedReg.registrationId,
                      status: "rejected",
                      offeringId: selectedReg.offeringId || selectedOfferingId!,
                    })
                  }
                >
                  <X className="mr-2 h-4 w-4" />
                  Reject
                </Button>
                <Button
                  disabled={statusMutation.isPending || !selectedOfferingId}
                  onClick={() =>
                    statusMutation.mutate({
                      regId: selectedReg.registrationId,
                      status: "approved",
                      offeringId: selectedReg.offeringId || selectedOfferingId!,
                    })
                  }
                >
                  <Check className="mr-2 h-4 w-4" />
                  Onboard
                </Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function TutorOnboardingPage() {
  return (
    <TutorShellLayout>
      <TutorOnboardingContent />
    </TutorShellLayout>
  );
}
