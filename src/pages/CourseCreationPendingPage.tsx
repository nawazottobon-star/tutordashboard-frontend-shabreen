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
      <div className="h-full bg-slate-50 flex items-center justify-center px-6 overflow-hidden relative">
        {/* Subtle Background Elements */}
        <div className="absolute top-0 right-0 w-full h-[400px] bg-[radial-gradient(circle_at_top_right,_#3b82f610_0%,_transparent_70%)] opacity-70" />

        <div className="max-w-[480px] w-full relative z-10">
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            <Card className="border border-slate-200 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.08)] bg-white overflow-hidden rounded-[24px]">
              <div className="h-1.5 bg-blue-600 w-full" />
              <CardContent className="p-8 text-center">
                <div className="relative w-16 h-16 mx-auto mb-6">
                   <div className="absolute inset-0 bg-blue-100 rounded-full animate-ping opacity-40 shadow-xl shadow-blue-500/20" />
                   <div className="relative bg-white rounded-2xl w-full h-full shadow-md flex items-center justify-center border border-blue-100">
                      <Sparkles className="w-7 h-7 text-blue-600" />
                   </div>
                </div>

                <h1 className="text-2xl font-bold text-slate-900 mb-2 tracking-tight">
                   Blueprint Signal Crafting{dots}
                </h1>
                <p className="text-sm font-medium text-slate-500 mb-8 max-w-[320px] mx-auto leading-relaxed">
                   Architecting manifest: <span className="text-blue-600 font-semibold italic text-xs">"{latestSubmission?.courseName || "UNNAMED SIGNAL"}"</span>
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-8">
                   <div className="p-4 bg-slate-50/50 border border-slate-100 rounded-[20px] space-y-2 hover:bg-slate-50 transition-all flex flex-col items-center">
                      <div className="p-2 bg-white w-fit rounded-xl border border-slate-100 shadow-sm">
                        <Clock className="w-4 h-4 text-emerald-500" />
                      </div>
                      <p className="text-[10px] font-bold text-slate-900 uppercase tracking-widest leading-none">Review</p>
                      <span className="text-[9px] font-bold text-emerald-600 uppercase tracking-wider bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">Verified</span>
                   </div>
                   
                   <div className="p-4 bg-white border border-blue-100 rounded-[20px] shadow-sm space-y-2 flex flex-col items-center">
                      <div className="p-2 bg-blue-50 w-fit rounded-xl border border-blue-100 shadow-sm">
                        <Layout className="w-4 h-4 text-blue-600" />
                      </div>
                      <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest leading-none">Nodes</p>
                      <span className="text-[9px] font-bold text-blue-600 uppercase tracking-wider animate-pulse bg-blue-50 px-2 py-0.5 rounded-full border border-blue-100 shadow-inner">Active</span>
                   </div>

                   <div className="p-4 bg-slate-50/30 border border-transparent rounded-[20px] space-y-2 opacity-50 flex flex-col items-center">
                      <div className="p-2 bg-slate-100 w-fit rounded-xl border border-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-slate-400" />
                      </div>
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest leading-none">Ready</p>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50 px-2 py-0.5 rounded-full border border-slate-100">Queued</span>
                   </div>
                </div>

                <div className="bg-slate-900 rounded-[20px] p-6 text-white flex flex-col items-center gap-4 shadow-xl relative overflow-hidden border border-white/5">
                   <div className="absolute top-0 right-0 p-4 opacity-5">
                      <MessageSquare className="w-12 h-12" />
                   </div>
                   <div className="text-center relative z-10 w-full space-y-1">
                      <h4 className="font-bold text-[10px] uppercase tracking-[0.2em] text-blue-400">Protocol Support</h4>
                      <p className="text-slate-400 font-medium text-xs">Our signals team will contact you for data verification shortly.</p>
                   </div>
                   <div className="flex flex-col sm:flex-row items-center gap-3 w-full relative z-10">
                      <Button 
                         onClick={() => setLocation("/tutors")}
                         className="bg-blue-600 text-white hover:bg-blue-700 font-bold rounded-xl h-10 px-6 flex items-center justify-center gap-2 transition-all shadow-md shadow-blue-500/10 text-[10px] uppercase tracking-wider w-full flex-1"
                      >
                         <Layout className="w-3.5 h-3.5" />
                         Dashboard
                      </Button>
                      <Button 
                         variant="ghost"
                         onClick={() => refetch()}
                         className="bg-white/5 text-white hover:bg-white/10 hover:text-white rounded-xl h-10 px-6 flex items-center justify-center gap-2 transition-all text-[10px] font-bold uppercase tracking-wider w-full flex-1 border border-white/10"
                      >
                         {isFetching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                         Resync
                      </Button>
                   </div>
                </div>

                <div className="mt-8 pt-6 border-t border-slate-100 text-slate-400 text-[10px] uppercase font-bold tracking-[0.2em]">
                   Estimated Sync: <span className="text-blue-600 font-black">24-48 CYCLES</span>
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
    <div className={`px-4 py-1.5 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all ${className}`}>
      {children}
    </div>
  );
}
