import React from 'react';
import { cn } from "@/lib/utils";

export interface SlideData {
  image?: string;
  title: string;
  description: string;
}

interface SlideCardProps {
  slide: SlideData;
  className?: string;
}

export function SlideCard({ slide, className }: SlideCardProps) {
  const placeholderImage = "https://images.unsplash.com/photo-1497215728101-856f4ea42174?q=80&w=2070&auto=format&fit=crop";

  return (
    <div className={cn(
      "w-full h-full flex flex-col items-center justify-center bg-white rounded-2xl overflow-hidden relative group/card transition-all duration-700",
      className
    )}>
      {/* Background Image / Placeholder */}
      <div className="absolute inset-0 z-0">
        <img 
          src={slide.image || placeholderImage} 
          alt={slide.title}
          className="w-full h-full object-cover opacity-10 group-hover/card:opacity-20 transition-opacity duration-700 group-hover/card:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-white via-white/80 to-transparent" />
      </div>

      {/* Content */}
      <div className="relative z-10 p-12 flex flex-col items-center text-center space-y-6 max-w-2xl translate-y-4 group-hover/card:translate-y-0 transition-transform duration-700">
        <div className="w-24 h-24 rounded-3xl bg-[#B24531]/5 flex items-center justify-center border border-[#B24531]/10 shadow-[0_10px_30px_rgba(178,69,49,0.05)] transition-all duration-700 group-hover/card:rotate-3 group-hover/card:scale-110">
           <svg viewBox="0 0 24 24" className="w-10 h-10 text-[#B24531] fill-current opacity-80">
              <path d="M7 18h10V6H7v12zm0 1c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2v11c0 1.1-.9 2-2 2H7zm0-15h10v1H7V4zm0 14h10v1H7v-1z"/>
           </svg>
        </div>

        <div className="space-y-4">
           <h2 className="text-4xl font-black tracking-tight text-[#1E3A47] uppercase tracking-tighter leading-none transition-colors duration-700 group-hover/card:text-[#B24531]">
              {slide.title}
           </h2>
           <div className="w-24 h-1 bg-[#B24531] mx-auto rounded-full group-hover/card:w-48 transition-all duration-700" />
           <p className="text-base font-bold text-[#1E3A47]/60 uppercase tracking-widest max-w-md leading-relaxed">
             {slide.description}
           </p>
        </div>

        <div className="pt-8 opacity-0 group-hover/card:opacity-100 translate-y-4 group-hover/card:translate-y-0 transition-all duration-700 delay-100">
           <div className="flex gap-4">
              <div className="px-6 py-3 rounded-full bg-[#1E3A47] text-white text-[10px] font-black uppercase tracking-widest cursor-pointer hover:bg-[#B24531] transition-colors shadow-lg active:scale-95">
                 View Breakdown
              </div>
           </div>
        </div>
      </div>

      {/* Decorative Slide Indicator */}
      <div className="absolute bottom-8 right-8 text-[80px] font-black text-[#1E3A47]/5 select-none transition-all duration-700 group-hover/card:text-[#B24531]/10">
        #SLIDE
      </div>
    </div>
  );
}
