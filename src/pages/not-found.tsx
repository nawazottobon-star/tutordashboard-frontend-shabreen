import { Card, CardContent } from "@/components/ui/card";
import { AlertCircle, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";

export default function NotFound() {
  const [, setLocation] = useLocation();

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#F8FAFF] p-4">
      <Card className="w-full max-w-lg border-none shadow-[0_32px_120px_rgba(0,107,255,0.08)] bg-white rounded-[40px] overflow-hidden">
        <div className="h-2 bg-[#006BFF] w-full" />
        <CardContent className="p-16 text-center">
          <div className="w-24 h-24 bg-blue-50 rounded-[32px] flex items-center justify-center mx-auto mb-10 shadow-sm border border-blue-100">
            <AlertCircle className="h-10 w-10 text-[#006BFF]" />
          </div>
          
          <h1 className="text-[44px] font-black text-[#1A1A2E] mb-4 leading-none uppercase tracking-tighter">Signal Lost</h1>
          <p className="text-[10px] font-black text-slate-400 mb-12 uppercase tracking-[0.3em] opacity-60">
            The node you are seeking has been decommissioned or moved to a different sector.
          </p>

          <Button 
            onClick={() => setLocation("/")}
            className="bg-[#1A1A2E] hover:bg-[#006BFF] text-white rounded-2xl px-10 h-14 flex items-center gap-3 mx-auto transition-all hover:-translate-y-1 active:scale-95 font-black text-[10px] uppercase tracking-widest shadow-xl shadow-navy-900/10"
          >
            <ChevronLeft className="w-4 h-4" />
            Return to Command Center
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
