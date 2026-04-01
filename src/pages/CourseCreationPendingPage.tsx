import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { getAuthHeaders } from "@/utils/session";
import { 
  Loader2, 
  Sparkles, 
  CheckCircle2, 
  Clock, 
  Layout, 
  MessageSquare, 
  ArrowRight,
  RefreshCw
} from "lucide-react";

export default function CourseCreationPendingPage() {
  const [, setLocation] = useLocation();
  const [dots, setDots] = useState("");

  // Animation for the "Building" text
  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => (prev.length >= 3 ? "" : prev + "."));
    }, 500);
    return () => clearInterval(interval);
  }, []);

  // Poll for status updates
  const { data: submissionsData, refetch, isFetching } = useQuery({
    queryKey: ["/api/course-submissions/me"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/course-submissions/me", undefined, { headers: getAuthHeaders() });
      return res.json();
    },
    refetchInterval: 30000, // Sync every 30 seconds
  });

  const latestSubmission = submissionsData?.submissions?.[0];

  // If status is 'draft_ready', redirect to dashboard
  useEffect(() => {
    if (latestSubmission && (latestSubmission.status === 'draft_ready' || latestSubmission.status === 'accepted')) {
      setLocation("/tutors");
    }
  }, [latestSubmission, setLocation]);

  return (
    <SiteLayout fixedHeight={true}>
      <div className="h-full bg-[#FDFCFB] flex items-center justify-center px-4 overflow-hidden relative">
        {/* Subtle Background Elements */}
        <div className="absolute top-0 left-0 w-full h-[300px] bg-[radial-gradient(circle_at_top_right,_#24485508_0%,_transparent_70%)] opacity-70 pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-[radial-gradient(circle_at_bottom_left,_#E6483308_0%,_transparent_70%)] opacity-50 pointer-events-none" />

        <div className="max-w-2xl w-full relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
          >
            <Card className="border-none shadow-[0_32px_120px_rgba(36,72,85,0.08)] bg-white/90 backdrop-blur-xl overflow-hidden rounded-[40px]">
              <div className="h-1.5 bg-gradient-to-r from-[#244855] to-[#E64833] w-full" />
              <CardContent className="p-8 text-center">
                <div className="relative w-20 h-20 mx-auto mb-6">
                   <div className="absolute inset-0 bg-[#244855]/10 rounded-full animate-ping" />
                   <div className="relative bg-white rounded-full w-full h-full shadow-lg flex items-center justify-center border-2 border-[#244855]/10">
                      <Sparkles className="w-8 h-8 text-[#244855] animate-pulse" />
                   </div>
                </div>

                <h1 className="text-[32px] font-black text-slate-900 mb-2 leading-tight font-serif italic">
                  Course Crafting in Progress{dots}
                </h1>
                <p className="text-base text-slate-500 mb-8 max-w-md mx-auto leading-relaxed">
                  We've received your proposal for <strong className="text-[#244855]">"{latestSubmission?.courseName || "your new course"}"</strong>. 
                  Our content team is now designing your curriculum.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
                   <div className="p-5 bg-white border border-slate-50 rounded-3xl shadow-sm space-y-2 group hover:border-[#244855]/20 transition-colors">
                      <div className="p-2.5 bg-[#244855]/5 w-fit rounded-xl mx-auto">
                        <Clock className="w-5 h-5 text-[#244855]" />
                      </div>
                      <p className="text-xs font-bold text-slate-700">Reviewing Idea</p>
                      <Badge className="bg-[#244855]/10 text-[#244855] border-none">Completed</Badge>
                   </div>
                   <div className="p-5 bg-white border border-slate-50 rounded-3xl shadow-sm space-y-2 group hover:border-[#E64833]/20 transition-colors">
                      <div className="p-2.5 bg-[#E64833]/5 w-fit rounded-xl mx-auto">
                        <Layout className="w-5 h-5 text-[#E64833]" />
                      </div>
                      <p className="text-xs font-bold text-slate-700">Designing Modules</p>
                      <Badge className="bg-[#E64833]/10 text-[#E64833] border-none animate-pulse">In Progress</Badge>
                   </div>
                   <div className="p-5 bg-white border border-slate-50 rounded-3xl shadow-sm space-y-2 opacity-60">
                      <div className="p-2.5 bg-slate-50 w-fit rounded-xl mx-auto">
                        <CheckCircle2 className="w-5 h-5 text-slate-400" />
                      </div>
                      <p className="text-xs font-bold text-slate-400">Draft Ready</p>
                      <Badge className="bg-slate-100 text-slate-400 border-none">Pending</Badge>
                   </div>
                </div>

                <div className="bg-[#244855] rounded-[32px] p-6 text-white flex flex-col md:flex-row items-center gap-6 justify-between shadow-2xl shadow-[#244855]/10">
                   <div className="text-left">
                      <h4 className="font-bold text-base mb-1 flex items-center gap-2">
                        <MessageSquare className="w-4 h-4 text-[#E64833]" /> Questions?
                      </h4>
                      <p className="text-slate-400 text-xs">Our team will reach out via email for clarification.</p>
                   </div>
                   <div className="flex flex-col sm:flex-row items-center gap-3 w-full sm:w-auto">
                      <Button 
                        onClick={() => setLocation("/tutors")}
                        className="bg-white text-slate-900 hover:bg-slate-50 font-bold rounded-2xl h-10 px-6 flex items-center gap-2 transition-all shadow-xl border-none text-xs w-full sm:w-auto"
                      >
                         <Layout className="w-3.5 h-3.5" />
                         Dashboard
                      </Button>
                      <Button 
                        variant="outline"
                        onClick={() => refetch()}
                        className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:border-white/40 rounded-2xl h-10 px-6 flex items-center gap-2 transition-all text-xs w-full sm:w-auto"
                      >
                         {isFetching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                         Refresh
                      </Button>
                   </div>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-50 text-slate-400 text-[10px] uppercase font-black tracking-widest">
                   Estimated turnaround: <span className="text-[#244855]">24-48 hours</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </SiteLayout>
  );
}

function Badge({ children, variant, className }: any) {
  return (
    <div className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${className}`}>
      {children}
    </div>
  );
}
