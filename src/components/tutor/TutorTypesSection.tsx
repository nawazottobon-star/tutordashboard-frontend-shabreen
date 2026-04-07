import React from 'react';
import { motion } from 'framer-motion';
import { Briefcase, Presentation, ArrowRight } from 'lucide-react';
import content from '@/content/content.json';

const TutorTypesSection: React.FC = () => {
  const accentColor = '#006BFF';
  const navyColor = '#1A1A2E';
  const bgColor = '#F8FAFF';

  return (
    <section className="py-24 px-6 md:px-12 relative overflow-hidden" style={{ backgroundColor: bgColor }}>


      <div className="max-w-7xl mx-auto text-center mb-16">
        <h2 className="text-3xl md:text-5xl font-black mb-4 text-[#1A1A2E] tracking-tighter">
          {content.sections.support.title.split('You')[0]} <span className="px-4 py-1 bg-[#006BFF] text-white rounded-lg rotate-1 inline-block">You</span> {content.sections.support.title.split('You')[1]}
        </h2>
        <p className="text-base md:text-lg text-gray-500 font-medium">
          {content.sections.support.subline}
        </p>
      </div>

      <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-0 items-stretch border-y border-[#1A1A2E]/10">
        {/* BLOCK 1: Career Expert */}
        <motion.div
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="p-8 md:p-12 flex flex-col md:border-r border-[#1A1A2E]/10 items-center md:items-start text-center md:text-left"
        >
          <div className="w-16 h-16 bg-white rounded-[1.5rem] flex items-center justify-center mb-8 shadow-sm border border-black/5">
            <Briefcase className="w-7 h-7" style={{ color: accentColor }} />
          </div>
          <span className="text-xs font-black uppercase tracking-[0.2em] text-[#006BFF] mb-4">
            {content.sections.support.types[0].badge}
          </span>
          <h3 className="text-2xl md:text-4xl font-black mb-6 text-[#1A1A2E] leading-tight tracking-tight">
            {content.sections.support.types[0].headline}
          </h3>
          <p className="text-gray-500 leading-relaxed text-base max-w-md">
            {content.sections.support.types[0].desc}
          </p>
        </motion.div>

        {/* BLOCK 2: Pro Teacher */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
          className="p-8 md:p-12 flex flex-col items-center md:items-start text-center md:text-left"
        >
          <div className="w-16 h-16 bg-white rounded-[1.5rem] flex items-center justify-center mb-8 shadow-sm border border-black/5">
            <Presentation className="w-7 h-7" style={{ color: accentColor }} />
          </div>
          <span className="text-xs font-black uppercase tracking-[0.2em] text-[#006BFF] mb-4">
            {content.sections.support.types[1].badge}
          </span>
          <h3 className="text-2xl md:text-4xl font-black mb-6 text-[#1A1A2E] leading-tight tracking-tight">
            {content.sections.support.types[1].headline}
          </h3>
          <p className="text-gray-500 leading-relaxed text-base max-w-md">
            {content.sections.support.types[1].desc}
          </p>
        </motion.div>
      </div>

      <div className="mt-16 text-center flex flex-col items-center gap-6">
        <p className="text-lg md:text-xl font-black text-[#1A1A2E] tracking-tight">
          {content.sections.support.conclusion}
        </p>
        {/* Button removed as requested */}
      </div>
    </section>
  );
};

export default TutorTypesSection;
