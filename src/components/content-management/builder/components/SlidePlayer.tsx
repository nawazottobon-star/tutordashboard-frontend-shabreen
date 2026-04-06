import { useState } from "react";
import { Presentation, FileText as FileTextIcon, ArrowLeft, ArrowRight, Layout as LayoutIcon, ChevronRight } from "lucide-react";
import { Asset } from "../../types";
import { SwiperSlider } from "@/components/ui/SwiperSlider";

interface SlidePlayerProps {
  asset: Asset;
  viewMode?: "edit" | "preview";
}

export function SlidePlayer({ asset, viewMode = "edit" }: SlidePlayerProps) {
  // Simulation Mock Data
  const mockSlides = [
    { title: "Executive Overview", subtitle: "Q2 Performance Analysis", accent: "bg-[#B24531]" },
    { title: "Core Architecture", subtitle: "System Scalability and Flow", accent: "bg-[#1E3A47]" },
    { title: "Market Strategy", subtitle: "Engagement & Retention Model", accent: "bg-[#1E3A47]" },
    { title: "Future Roadmap", subtitle: "H2 Features & Integration", accent: "bg-[#B24531]" },
    { title: "Financial Impact", subtitle: "Revenue & Growth Projections", accent: "bg-[#1E3A47]" }
  ];

  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = mockSlides.length;

  const url = asset.url || "";
  const name = (asset.title || "").toLowerCase();

  const isPDF = url.toLowerCase().endsWith(".pdf") || name.endsWith(".pdf");
  const isPPT = url.toLowerCase().endsWith(".ppt") || url.toLowerCase().endsWith(".pptx") || name.endsWith(".ppt") || name.endsWith(".pptx");

  const isExternal = url.startsWith("http") && !url.includes("localhost");
  const isLocal = url.startsWith("blob:");

  const nextSlide = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
  const prevSlide = () => setCurrentPage(prev => Math.max(prev - 1, 1));

  return (
    <div className="w-full aspect-video bg-[#0D0D0D] relative flex flex-col overflow-hidden transition-all border border-[#1E3A47]/10 rounded-xl shadow-2xl group/slides">
      {/* 1. Header Bar */}
      <div className="h-9 bg-white border-b border-[#1E3A47]/10 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-4 h-4 bg-[#B24531] rounded-[2px] flex items-center justify-center">
            <FileTextIcon className="w-2.5 h-2.5 text-white" />
          </div>
          <span className="text-[11px] font-bold text-[#1E3A47] tracking-tight truncate max-w-[200px]">
            {asset.title}
          </span>
          {isLocal && (
            <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[8px] font-black uppercase tracking-widest border border-emerald-200">
              Live Offline Session
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isLocal ? 'bg-emerald-500 animate-pulse' : 'bg-blue-500'}`} />
          <span className="text-[9px] font-bold text-[#1E3A47]/40 uppercase tracking-widest">{isLocal ? 'Local' : 'Cloud'}</span>
        </div>
      </div>

      {/* 2. Content Area */}
      <div className="flex-1 relative flex items-center justify-center bg-[#0d0d0d] overflow-hidden">
        {!url ? (
          <div className="flex flex-col items-center justify-center gap-4 text-white/40">
            <div className="w-16 h-16 rounded-3xl bg-white/5 flex items-center justify-center animate-pulse">
              <Presentation className="w-8 h-8" />
            </div>
            <div className="text-center space-y-1">
              <p className="text-xs font-black uppercase tracking-[0.2em]">Preparing Presentation</p>
              <p className="text-[10px] font-medium opacity-50 tracking-tight">Syncing your local assets to the workspace...</p>
            </div>
          </div>
        ) : isPDF ? (
          <iframe
            src={url}
            className="w-full h-full border-none bg-[#525659]"
            title="PDF Viewer"
          />
        ) : isPPT && isExternal ? (
          <iframe
            src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`}
            className="w-full h-full border-none bg-white"
            title="Microsoft Office Online Viewer"
          />
        ) : (
          /* Swiper-Powered Premium PPTX Simulation Fallback */
          <div className="w-full h-full relative bg-[#0D0D0D]">
            <SwiperSlider
              slides={mockSlides.map(s => ({
                title: s.title,
                description: `${s.subtitle}. Optimized for Tutor Simulation environment.`,
                image: "https://images.unsplash.com/photo-1557804506-669a67965ba0?q=80&w=1974&auto=format&fit=crop"
              }))}
              autoplay={false}
            />

            {/* Simulation Overlay Hint */}
            <div className="absolute top-4 right-4 z-50 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10 opacity-0 group-hover/slides:opacity-100 transition-opacity duration-500 pointer-events-none">
              <span className="w-1.5 h-1.5 rounded-full bg-[#B24531] animate-pulse" />
              <span className="text-[9px] font-black text-white/90 uppercase tracking-widest">Live PPTX Simulation Active</span>
            </div>
          </div>
        )}
      </div>

      {/* 3. Navigation Footer */}
      {(!isPDF && !isExternal) && (
        <div className="h-10 bg-[#333333] flex items-center justify-between px-4 shrink-0 shadow-[0_-4px_10px_rgba(0,0,0,0.3)]">
          {/* Left Section: Brand Icon */}
          <div className="flex items-center">
            <div className="w-5 h-5 text-[#B24531] flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                <path d="M7 18h10V6H7v12zm0 1c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2v11c0 1.1-.9 2-2 2H7zm0-15h10v1H7V4zm0 14h10v1H7v-1z" />
              </svg>
            </div>
          </div>

          {/* Center Section: Controls */}
          <div className="flex items-center gap-8">
            <button
              onClick={prevSlide}
              disabled={currentPage === 1}
              className="text-white/40 hover:text-white disabled:opacity-10 transition-all active:scale-90"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>

            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/90 drop-shadow-sm min-w-[100px] text-center">
              SLIDE {currentPage} OF {totalPages}
            </span>

            <button
              onClick={nextSlide}
              disabled={currentPage === totalPages}
              className="text-white/40 hover:text-white disabled:opacity-10 transition-all active:scale-90"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Right Section: Tools */}
          <div className="flex items-center gap-3">
            <LayoutIcon className="w-3.5 h-3.5 text-white/40 hover:text-[#B24531] cursor-pointer transition-colors" />
            <div className="w-px h-3 bg-white/10" />
            <div className="rotate-90">
              <ChevronRight className="w-3.5 h-3.5 text-white/40 hover:text-[#B24531] cursor-pointer transition-colors" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
