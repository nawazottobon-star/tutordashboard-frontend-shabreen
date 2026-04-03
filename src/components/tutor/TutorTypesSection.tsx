import React from 'react';
import { motion } from 'framer-motion';
import { Briefcase, Presentation, ArrowRight } from 'lucide-react';
import content from '@/content/content.json';

const TutorTypesSection: React.FC = () => {
  const accentColor = '#006BFF';
  const navyColor = '#1A1A2E';
  const bgColor = '#F8FAFF';

  return (
    <section className="py-12 px-6 md:px-12 relative overflow-hidden" style={{ backgroundColor: bgColor }}>


      <div className="max-w-7xl mx-auto text-center mb-10">
        <h2 className="text-3xl md:text-4xl font-black mb-3 text-[#1A1A2E]">
          {content.sections.support.title.split('You')[0]} <span className="highlight-premium">You</span> {content.sections.support.title.split('You')[1]}
        </h2>
        <p className="text-base text-gray-600 font-medium">
          {content.sections.support.subline}
        </p>
      </div>

      <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-0 items-stretch border-y border-[#1A1A2E]/10">
        {/* BLOCK 1: Career Expert */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="p-6 md:p-10 flex flex-col md:border-r border-[#1A1A2E]/10 items-center md:items-start text-center md:text-left"
        >
          <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-sm">
            <Briefcase className="w-5 h-5" style={{ color: accentColor }} />
          </div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#006BFF] mb-3">
            {content.sections.support.types[0].badge}
          </span>
          <h3 className="text-2xl md:text-3xl font-black mb-4 text-[#1A1A2E] leading-tight">
            {content.sections.support.types[0].headline}
          </h3>
          <p className="text-gray-600 leading-relaxed text-sm max-w-sm">
            {content.sections.support.types[0].desc}
          </p>
        </motion.div>

        {/* BLOCK 2: Pro Teacher */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="p-6 md:p-10 flex flex-col items-center md:items-start text-center md:text-left"
        >
          <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center mb-6 shadow-sm">
            <Presentation className="w-5 h-5" style={{ color: accentColor }} />
          </div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#006BFF] mb-3">
            {content.sections.support.types[1].badge}
          </span>
          <h3 className="text-2xl md:text-3xl font-black mb-4 text-[#1A1A2E] leading-tight">
            {content.sections.support.types[1].headline}
          </h3>
          <p className="text-gray-600 leading-relaxed text-sm max-w-sm">
            {content.sections.support.types[1].desc}
          </p>
        </motion.div>
      </div>

      <div className="mt-10 text-center flex flex-col items-center gap-6">
        <p className="text-base font-bold text-[#1A1A2E]">
          {content.sections.support.conclusion}
        </p>
        <button
          className="px-8 py-4 bg-[#006BFF] text-white rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all hover:bg-[#0052CC] shadow-xl shadow-[#006BFF]/30 flex items-center gap-2 group"
        >
          {content.sections.support.cta}
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </button>
      </div>
    </section>
  );
};

export default TutorTypesSection;
