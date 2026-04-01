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
      <div className="h-full bg-[#F8FAFF] flex items-center justify-center px-4 overflow-hidden relative">
        {/* Subtle Background Elements */}
        <div className="absolute top-0 left-0 w-full h-[300px] bg-[radial-gradient(circle_at_top_right,_#006BFF0D_0%,_transparent_70%)] opacity-70 pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-[400px] h-[400px] bg-[radial-gradient(circle_at_bottom_left,_#1A1A2E0D_0%,_transparent_70%)] opacity-50 pointer-events-none" />

        <div className="max-w-2xl w-full relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
          >
            <Card className="border-none shadow-[0_32px_120px_rgba(0,107,255,0.08)] bg-white/90 backdrop-blur-xl overflow-hidden rounded-[40px]">
              <div className="h-2 bg-gradient-to-r from-[#006BFF] to-[#1A1A2E] w-full" />
              <CardContent className="p-12 text-center">
                <div className="relative w-20 h-20 mx-auto mb-8">
                   <div className="absolute inset-0 bg-[#006BFF]/10 rounded-full animate-ping" />
                   <div className="relative bg-white rounded-full w-full h-full shadow-lg flex items-center justify-center border-2 border-[#006BFF]/10">
                      <Sparkles className="w-8 h-8 text-[#006BFF]" />
                   </div>
                </div>

                <h1 className="text-[44px] font-black text-[#1A1A2E] mb-3 leading-none uppercase tracking-tighter">
                   Signal Crafting{dots}
                </h1>
                <p className="text-[10px] font-black text-slate-400 mb-10 max-w-md mx-auto leading-relaxed uppercase tracking-[0.3em] opacity-60">
                   Architecting your manifest: <span className="text-[#006BFF]">"{latestSubmission?.courseName || "UNNAMED SIGNAL"}"</span>
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-12">
                   <div className="p-6 bg-white border border-slate-50 rounded-[32px] shadow-sm space-y-3 group hover:border-[#006BFF]/20 transition-all">
                      <div className="p-3 bg-[#006BFF]/5 w-fit rounded-2xl mx-auto shadow-sm">
                        <Clock className="w-5 h-5 text-[#006BFF]" />
                      </div>
                      <p className="text-[10px] font-black text-slate-700 uppercase tracking-widest">Protocol Review</p>
                      <Badge className="bg-emerald-50 text-emerald-600 border border-emerald-100 uppercase tracking-widest text-[9px] font-black shadow-sm">Verified</Badge>
                   </div>
                   <div className="p-6 bg-white border border-slate-50 rounded-[32px] shadow-sm space-y-3 group border-[#006BFF]/10 shadow-[0_4px_20px_rgba(0,107,255,0.05)] transition-all">
                      <div className="p-3 bg-[#006BFF]/10 w-fit rounded-2xl mx-auto shadow-sm">
                        <Layout className="w-5 h-5 text-[#006BFF]" />
                      </div>
                      <p className="text-[10px] font-black text-[#006BFF] uppercase tracking-widest">Designing Nodes</p>
                      <Badge className="bg-blue-50 text-[#006BFF] border border-blue-100 uppercase tracking-widest text-[9px] font-black animate-pulse shadow-sm">Active</Badge>
                   </div>
                   <div className="p-6 bg-white border border-slate-50 rounded-[32px] shadow-sm space-y-3 opacity-40">
                      <div className="p-3 bg-slate-50 w-fit rounded-2xl mx-auto">
                        <CheckCircle2 className="w-5 h-5 text-slate-300" />
                      </div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Manifest Ready</p>
                      <Badge className="bg-slate-50 text-slate-300 border border-slate-100 uppercase tracking-widest text-[9px] font-black">Queued</Badge>
                   </div>
                </div>

                <div className="bg-[#1A1A2E] rounded-[48px] p-8 text-white flex flex-col md:flex-row items-center gap-8 justify-between shadow-2xl relative overflow-hidden border border-white/5">
                   <div className="absolute top-0 right-0 p-8 opacity-5">
                      <MessageSquare className="w-16 h-16" />
                   </div>
                   <div className="text-left relative z-10">
                      <h4 className="font-black text-xs uppercase tracking-[0.4em] text-[#006BFF] mb-2">Protocol Assistance</h4>
                      <p className="text-slate-400 font-bold text-xs max-w-[200px]">Our signals team will contact you for data verification.</p>
                   </div>
                   <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto relative z-10">
                      <Button 
                         onClick={() => setLocation("/tutors")}
                         className="bg-[#006BFF] text-white hover:bg-[#006BFF]/90 font-black rounded-2xl h-12 px-8 flex items-center gap-3 transition-all shadow-xl shadow-blue-500/20 text-[10px] uppercase tracking-widest w-full sm:w-auto border-none"
                      >
                         <Layout className="w-4 h-4" />
                         Command Center
                      </Button>
                      <Button 
                         variant="outline"
                         onClick={() => refetch()}
                         className="border-white/10 bg-white/5 text-white hover:bg-white/10 hover:border-white/20 rounded-2xl h-12 px-8 flex items-center gap-3 transition-all text-[10px] font-black uppercase tracking-widest w-full sm:w-auto"
                      >
                         {isFetching ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                         Resync
                      </Button>
                   </div>
                </div>

                <div className="mt-12 pt-8 border-t border-slate-50 text-slate-400 text-[10px] uppercase font-black tracking-[0.4em] ml-1">
                   Estimated Manifestation: <span className="text-[#006BFF]">24-48 CYCLES</span>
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
