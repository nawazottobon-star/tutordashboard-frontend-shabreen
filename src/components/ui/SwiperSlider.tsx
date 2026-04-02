import React, { useRef } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination, Autoplay, Keyboard } from 'swiper/modules';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from "@/lib/utils";
import { SlideCard, SlideData } from './SlideCard';

// Import Swiper styles
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';

interface SliderProps {
  slides: SlideData[];
  autoplay?: boolean;
  loop?: boolean;
  className?: string;
}

export function SwiperSlider({ 
  slides, 
  autoplay = true, 
  loop = true, 
  className 
}: SliderProps) {
  const swiperRef = useRef<any>(null);

  if (!slides || slides.length === 0) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-50 rounded-2xl border border-slate-100">
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-slate-200" />
          <div className="h-4 w-32 bg-slate-200 rounded-full" />
        </div>
      </div>
    );
  }

  return (
    <div className={cn("relative w-full h-full group/slider overflow-hidden", className)}>
      <Swiper
        modules={[Navigation, Pagination, Autoplay, Keyboard]}
        spaceBetween={0}
        slidesPerView={1}
        loop={loop}
        speed={1000}
        keyboard={{ enabled: true }}
        autoplay={autoplay ? {
          delay: 5000,
          disableOnInteraction: false,
          pauseOnMouseEnter: true,
        } : false}
        pagination={{
            clickable: true,
            bulletClass: 'swiper-pagination-bullet !bg-white/40 !w-1.5 !h-1.5 !transition-all !duration-500',
            bulletActiveClass: 'swiper-pagination-bullet-active !bg-[#B24531] !w-6 !rounded-full',
        }}
        navigation={{
          nextEl: '.swiper-button-next-custom',
          prevEl: '.swiper-button-prev-custom',
        }}
        className="w-full h-full"
        onBeforeInit={(swiper) => {
          swiperRef.current = swiper;
        }}
      >
        {slides.map((slide, index) => (
          <SwiperSlide key={index}>
            <SlideCard slide={slide} />
          </SwiperSlide>
        ))}
      </Swiper>

      {/* Custom Navigation */}
      <button className="swiper-button-prev-custom absolute left-6 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white opacity-0 group-hover/slider:opacity-100 transition-all duration-500 hover:bg-[#B24531] hover:scale-110 active:scale-90">
        <ChevronLeft className="w-6 h-6" />
      </button>
      <button className="swiper-button-next-custom absolute right-6 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white opacity-0 group-hover/slider:opacity-100 transition-all duration-500 hover:bg-[#B24531] hover:scale-110 active:scale-90">
        <ChevronRight className="w-6 h-6" />
      </button>

      {/* Global Style Override for Pagination overlap */}
      <style>{`
        .swiper-pagination {
          bottom: 2rem !important;
        }
      `}</style>
    </div>
  );
}
