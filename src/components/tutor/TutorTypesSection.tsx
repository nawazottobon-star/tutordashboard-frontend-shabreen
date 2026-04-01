import React from 'react';
import { motion } from 'framer-motion';
import { Briefcase, Presentation, ArrowRight } from 'lucide-react';

const TutorTypesSection: React.FC = () => {
  const accentColor = '#006BFF';
  const navyColor = '#1A1A2E';
  const bgColor = '#F8FAFF';

  return (
    <section className="py-20 px-6 md:px-12 relative overflow-hidden" style={{ backgroundColor: bgColor }}>


      <div className="max-w-7xl mx-auto text-center mb-20">
        <h2 className="text-4xl md:text-5xl font-black mb-4 text-[#1A1A2E]">
          We Built This For You
        </h2>
        <p className="text-lg text-gray-600 font-medium">
          No matter where you're starting from
        </p>
      </div>

      <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-0 items-stretch border-y border-[#1A1A2E]/10">
        {/* BLOCK 1: Career Expert */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="p-8 md:p-16 flex flex-col md:border-r border-[#1A1A2E]/10 items-center md:items-start text-center md:text-left"
        >
          <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mb-8 shadow-sm">
            <Briefcase className="w-6 h-6" style={{ color: accentColor }} />
          </div>
          <span className="text-[11px] font-black uppercase tracking-[0.2em] text-[#006BFF] mb-4">
            Already crushing it in your field?
          </span>
          <h3 className="text-3xl md:text-4xl font-black mb-6 text-[#1A1A2E] leading-tight">
            Turn your expertise <br className="hidden md:block" /> into a course.
          </h3>
          <p className="text-gray-600 leading-relaxed text-base max-w-sm">
            You've built a career. You know your subject inside out. Now it's time to teach it online — without the technical headache of building a platform from scratch.
          </p>
        </motion.div>

        {/* BLOCK 2: Pro Teacher */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="p-8 md:p-16 flex flex-col items-center md:items-start text-center md:text-left"
        >
          <div className="w-14 h-14 bg-white rounded-2xl flex items-center justify-center mb-8 shadow-sm">
            <Presentation className="w-6 h-6" style={{ color: accentColor }} />
          </div>
          <span className="text-[11px] font-black uppercase tracking-[0.2em] text-[#006BFF] mb-4">
            Been teaching in person for years?
          </span>
          <h3 className="text-3xl md:text-4xl font-black mb-6 text-[#1A1A2E] leading-tight">
            Take your teaching <br className="hidden md:block" /> digital.
          </h3>
          <p className="text-gray-600 leading-relaxed text-base max-w-sm">
            You've been at the board, in the room, face to face. Ottolearn gives you a professional online space to do what you already do best — just on a bigger stage.
          </p>
        </motion.div>
      </div>

      <div className="mt-20 text-center flex flex-col items-center gap-8">
        <p className="text-lg font-bold text-[#1A1A2E]">
          Whichever path you're on — Ottolearn is built for you.
        </p>
        <button
          className="px-10 py-5 bg-[#006BFF] text-white rounded-2xl font-black uppercase tracking-widest text-xs transition-all hover:bg-[#0052CC] shadow-xl shadow-[#006BFF]/30 flex items-center gap-2 group"
        >
          See How It Works
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </button>
      </div>
    </section>
  );
};

export default TutorTypesSection;
