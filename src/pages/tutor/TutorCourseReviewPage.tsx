import { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Loader2, ArrowLeft, LayoutList, CheckCircle2, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { getAuthHeaders } from "@/utils/session";
import { buildModulesFromDraftTopics } from "@/lib/draftMappingUtils";
import StudentPlayer from "@/components/final-view/StudentPlayer";
import { AuditLogSidebar } from "@/components/content-management/AuditLogSidebar";

export default function TutorCourseReviewPage() {
  const [, params] = useRoute("/tutor/review/:submissionId");
  const [, setLocation] = useLocation();
  const submissionId = params?.submissionId;
  const { toast } = useToast();

  const [isAuditLogOpen, setIsAuditLogOpen] = useState(false);

  // We fetch using the secure tutor endpoint
  const { data, isLoading, isError, error } = useQuery<{ courseName: string; modules: any[]; assets: any[] }>({
    queryKey: ["courseDrafts", submissionId],
    queryFn: async () => {
      console.log(`[TutorReview] Fetching data for submission: ${submissionId}`);
      const res = await apiRequest("GET", `/api/course-submissions/${submissionId}/review-data`, undefined, { 
        headers: getAuthHeaders() 
      });
      
      const payload = await res.json();
      console.log("[TutorReview] Payload received:", payload);
      
      const rawTopics = Array.isArray(payload.topics) ? payload.topics : [];
      const rawAssets = Array.isArray(payload.assets) ? payload.assets : [];
      
      const { modules, assets } = buildModulesFromDraftTopics(rawTopics, rawAssets, []);
      console.log("[TutorReview] Mapped modules:", modules);

      return { courseName: payload.courseName, modules, assets };
    },
    enabled: !!submissionId
  });

  const approveMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", `/api/course-submissions/${submissionId}/approve`, undefined, {
        headers: getAuthHeaders()
      });
      if (!res.ok) throw new Error(await res.text());
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Course Approved",
        description: "Status updated successfully. Redirecting you back to the hub.",
        variant: "default",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/course-submissions/me"] });
      setLocation("/tutors/submit-course"); // Proposals Hub
    },
    onError: (err: any) => {
      toast({
        title: "Approval Failed",
        description: err.message || "Failed to approve course. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleApprove = () => {
    approveMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="h-screen bg-[#FCF9F5] flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 text-[#B24531] animate-spin mb-4" />
        <h2 className="text-[#1E3A47] font-black tracking-widest uppercase">Loading Final View</h2>
      </div>
    );
  }

  if (isError || !data || !data.courseName) {
    const errorMessage = error instanceof Error ? error.message : "We couldn't retrieve the draft data for this course.";
    return (
      <div className="h-screen bg-[#FCF9F5] flex flex-col items-center justify-center text-center p-6">
        <h2 className="text-2xl font-black text-[#1E3A47] mb-2">Submission Not Found</h2>
        <p className="text-[#4a4845] mb-6">{errorMessage}</p>
        <Button onClick={() => window.history.back()} variant="outline">
          <ArrowLeft className="w-4 h-4 mr-2" /> Go Back
        </Button>
      </div>
    );
  }

  const courseData = {
    title: data.courseName,
    modules: data.modules || [],
    assets: data.assets || [],
  };

  return (
    <div className="flex flex-col h-screen bg-[#FCF9F5] overflow-hidden">
      {/* Header */}
      <header className="h-16 shrink-0 bg-white border-b border-slate-200 flex items-center justify-between px-6 z-10 shadow-sm relative">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => window.history.back()}
            className="text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Hub
          </Button>
          <div className="h-6 w-px bg-slate-200" />
          <h1 className="font-black text-[#1A1A2E] text-lg tracking-tight">
            {courseData.title}
          </h1>
          <div className="px-3 py-1 bg-amber-100 text-amber-700 text-[10px] font-black uppercase tracking-widest rounded-full">
            Under Review
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            onClick={() => setIsAuditLogOpen(!isAuditLogOpen)}
            className="gap-2 font-bold text-slate-600 bg-white border-slate-200 hover:bg-slate-50 shadow-sm"
          >
            <LayoutList className="w-4 h-4" />
            Audit Log
            {isAuditLogOpen && <div className="w-2 h-2 rounded-full bg-[#B24531] ml-1" />}
          </Button>

          <Button 
            onClick={() => setIsAuditLogOpen(true)}
            variant="secondary"
            className="bg-red-50 text-red-600 hover:bg-red-100 font-bold border border-red-200 shadow-sm"
          >
            <MessageSquare className="w-4 h-4 mr-2" /> Request Revisions
          </Button>

          <Button 
            onClick={handleApprove}
            disabled={approveMutation.isPending}
            className="bg-green-600 hover:bg-green-700 text-white font-black shadow-md shadow-green-500/20"
          >
            {approveMutation.isPending ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <CheckCircle2 className="w-4 h-4 mr-2" />
            )}
            Accept & Approve
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 relative overflow-hidden">
        <StudentPlayer 
          courseData={courseData} 
        />
        
        {/* Render Audit Log conditionally inside the screen */}
        <AuditLogSidebar 
          isOpen={isAuditLogOpen}
          onClose={() => setIsAuditLogOpen(false)}
          courseTitle={courseData.title}
          modules={courseData.modules}
          currentPersona="Tutor"
          submissionId={submissionId!}
        />
      </div>
    </div>
  );
}
