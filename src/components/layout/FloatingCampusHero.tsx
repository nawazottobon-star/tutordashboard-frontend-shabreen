import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, ArrowRight, BookOpen, Star, Activity, Zap } from 'lucide-react';
import dashboardBlue1 from '../../assets/dashboard-blue-1.png';
import dashboardBlue2 from '../../assets/dashboard-blue-2.png';
import ottolearnLogo from '../../assets/ottolearn-logo.png';

interface FloatingCampusHeroProps {
  onApply: () => void;
  onLogin: () => void;
}

const DASHBOARD_VIEWS = [dashboardBlue1, dashboardBlue2];

const FloatingCampusHero: React.FC<FloatingCampusHeroProps> = ({ onApply, onLogin }) => {
  const [activeView, setActiveView] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveView((prev) => (prev + 1) % DASHBOARD_VIEWS.length);
    }, 3000);
    return () => clearInterval(timer);
  }, []);

  return (
    <section className="relative w-full min-h-screen overflow-hidden flex flex-col bg-[#F8FAFF]">
      {/* Background Subtle UI Patterns Removed for Clarity */}

      {/* Integrated Navbar */}
      <nav className="relative z-20 w-full bg-white/50 backdrop-blur-md border-b border-[#006BFF]/10">
        <div className="max-w-[1300px] mx-auto flex items-center justify-between px-8 py-4">
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div className="w-10 h-10 flex items-center justify-center rounded-xl bg-white shadow-sm border border-slate-100 p-1.5 overflow-hidden">
              <img src={ottolearnLogo} alt="Ottolearn Logo" className="w-full h-full object-contain" />
            </div>
            <span className="text-2xl font-bold tracking-tighter text-slate-900" style={{ fontFamily: "'Inter', sans-serif" }}>
              ottolearn
            </span>
          </div>

          <div className="hidden lg:flex items-center gap-12">
            {[
              { name: 'Intelligence Gap', id: 'gap' },
              { name: 'Offerings', id: 'ecosystem' },
              { name: 'Journey', id: 'process' },
              { name: 'Earnings', id: 'earning' },
              { name: 'Impact', id: 'apply' }
            ].map((item) => (
              <a 
                key={item.name} 
                href={`#${item.id}`} 
                onClick={(e) => {
                  e.preventDefault();
                  const element = document.getElementById(item.id);
                  if (element) {
                    const navbarHeight = 84; // px
                    const elementPosition = element.getBoundingClientRect().top + window.pageYOffset;
                    window.scrollTo({
                      top: elementPosition - navbarHeight,
                      behavior: 'smooth'
                    });
                  }
                }}
                className="text-sm font-bold text-slate-600 hover:text-[#006BFF] transition-colors"
              >
                {item.name}
              </a>
            ))}
          </div>

          <div className="flex items-center gap-4">
            <button onClick={onLogin} className="text-sm font-bold text-slate-600 px-4 py-2 hover:bg-slate-100 rounded-lg transition-all">
              Login
            </button>
            <button 
              onClick={onApply}
              className="bg-[#006BFF] text-white px-6 py-2.5 rounded-xl text-sm font-bold hover:shadow-lg hover:shadow-[#006BFF]/25 transition-all transition-transform active:scale-95"
            >
              Join Now
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Content */}
      <div className="relative z-10 flex-1 flex flex-col lg:flex-row items-center max-w-[1300px] mx-auto px-8 py-6 lg:py-12 gap-12">
        <div className="flex-1 text-center lg:text-left space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#006BFF]/10 text-[#006BFF] rounded-full text-xs font-bold uppercase tracking-widest"
          >
            <Zap className="w-3 h-3 fill-current" />
            Professional Tutor Expansion
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-4xl md:text-6xl font-bold text-slate-900 leading-[1.1] tracking-tight"
            style={{ fontFamily: "'Noto Serif', serif" }}
          >
            Scale your teaching business with <span className="text-[#006BFF]">absolute ease.</span>
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="text-base md:text-lg text-slate-600 max-w-2xl leading-relaxed font-medium"
          >
            Everything you need to inspire your students and manage your classes, all in one beautiful, professional dashboard built for your success.
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.6 }}
            className="flex flex-col sm:flex-row items-center gap-6 pt-4"
          >
            <button 
              onClick={onApply}
              className="w-full sm:w-auto bg-[#006BFF] text-white px-12 py-5 rounded-2xl text-base font-bold shadow-xl shadow-[#006BFF]/30 hover:scale-[1.02] transition-transform flex items-center justify-center gap-3"
            >
              Apply as Tutor
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button 
              onClick={() => window.open('https://calendly.com', '_blank')}
              className="w-full sm:w-auto liquid-glass bg-white border border-slate-200 text-[#006BFF] px-10 py-5 rounded-2xl text-base font-bold flex items-center justify-center gap-3 hover:bg-slate-50 transition-all shadow-sm"
            >
              <Play className="w-5 h-5 fill-current" />
              Watch Demo
            </button>
          </motion.div>

          {/* Social Proof */}
          <motion.div 
             initial={{ opacity: 0 }}
             animate={{ opacity: 1 }}
             transition={{ duration: 1, delay: 1 }}
             className="flex items-center gap-8 pt-8 border-t border-slate-100"
          >
            <div className="flex -space-x-4">
              {[1, 2, 3, 4].map(i => (
                <div key={i} className="w-10 h-10 rounded-full border-2 border-white bg-blue-100 flex items-center justify-center text-[10px] font-bold text-[#006BFF]">T{i}</div>
              ))}
            </div>
            <div className="text-sm font-semibold text-slate-500">
              <span className="text-slate-900 block">2,500+ Tutors Joined</span>
              Global teaching community
            </div>
          </motion.div>
        </div>

        {/* High-Fidelity Hero Visual */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.9, x: 20 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          transition={{ duration: 1, delay: 0.4 }}
          className="flex-1 relative hidden lg:block max-w-xl"
        >
          <div className="relative group h-[440px]">
            {/* Main Dashboard Visual Container (Stacked Cards with Bottom Entrance) */}
            <div className="relative z-10 transition-transform group-hover:scale-[1.01] h-full flex items-center justify-center">
              <AnimatePresence mode="popLayout">
                <motion.img 
                  key={`back-${(activeView + 1) % DASHBOARD_VIEWS.length}`}
                  src={DASHBOARD_VIEWS[(activeView + 1) % DASHBOARD_VIEWS.length]} 
                  animate={{ y: -25, scale: 0.92, opacity: 0.8, rotateX: -5 }}
                  className="absolute inset-0 w-full h-full rounded-[2rem] object-cover opacity-80 z-10 p-1 pointer-events-none"
                />

                <motion.img 
                  key={`front-${activeView}`}
                  src={DASHBOARD_VIEWS[activeView]} 
                  initial={{ y: 150, opacity: 0, scale: 1 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={{ y: -40, opacity: 0, scale: 0.95 }}
                  transition={{ 
                    duration: 1.1, 
                    ease: [0.16, 1, 0.3, 1],
                    opacity: { duration: 0.4 }
                  }}
                  className="absolute inset-0 w-full h-full rounded-[2rem] object-cover shadow-[0_32px_64px_-16px_rgba(0,107,255,0.15)] bg-white p-1 z-20"
                />
              </AnimatePresence>
              <div className="absolute inset-0 bg-gradient-to-tr from-[#006BFF]/5 to-transparent pointer-events-none z-30 rounded-[2rem]" />
            </div>

            {/* Decorative Ambient Glow Removed */}

            {/* Live Monitor Badge Removed */}
          </div>

          {/* Decorative shapes removed */}
        </motion.div>
      </div>
    </section>
  );
};

export default FloatingCampusHero;
