import React from 'react';
import { motion } from 'framer-motion';
import { Check, MessageCircle } from 'lucide-react';

const PricingSection: React.FC = () => {
  const accentColor = '#C94B2C';
  const navyColor = '#1A1A2E';
  const bgColor = '#FAF3E8';

  const commissionPoints = [
    'No monthly fee',
    'Pay only when you earn',
    'Zero risk to start',
    'Ideal for new tutors',
  ];

  const subscriptionPoints = [
    'Fixed monthly or annual fee',
    'Keep up to 100% revenue',
    'Full platform access',
    'Priority support',
  ];

  return (
    <section className="py-16 px-6 md:px-12 relative overflow-hidden" style={{ backgroundColor: bgColor }}>


      <div className="max-w-7xl mx-auto text-center mb-12">
        <h2 className="text-3xl md:text-4xl font-black mb-3 text-[#1E3A47]">
          <span className="relative inline-block after:content-[''] after:absolute after:-bottom-0.5 after:left-0 after:w-full after:h-[3px] after:bg-[#C94B2C] after:rounded-[2px]">How You Earn</span>
        </h2>
        <p className="text-base text-gray-600 font-medium">
          Simple, transparent pricing for every tutor
        </p>
      </div>

      <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-6 items-stretch">
        {/* CARD 1: Commission Based */}
        <motion.div
          whileHover={{ y: -4 }}
          transition={{ duration: 0.3 }}
          className="bg-white rounded-[2rem] p-6 md:p-8 shadow-xl shadow-black/5 border border-black/5 flex flex-col"
        >
          <div className="mb-6">
            <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-gray-100 text-gray-500 mb-3 inline-block">
              Flexible
            </span>
            <h3 className="text-2xl font-black mb-1 text-[#1E3A47]">Commission Based</h3>
            <p className="text-[#C94B2C] font-bold text-[13px] mb-3">Start for free, pay as you grow</p>
            <p className="text-gray-500 text-[13px] leading-relaxed">
              No upfront cost. We take a small commission per enrollment. Perfect if you want zero risk and no monthly commitment.
            </p>
          </div>

          <div className="space-y-3 mb-8 flex-grow">
            {commissionPoints.map((point, index) => (
              <div key={index} className="flex items-start gap-3">
                <div className="mt-1 w-4 h-4 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5 text-emerald-500" />
                </div>
                <span className="text-[13px] font-medium text-[#1E3A47]/80"> {point}</span>
              </div>
            ))}
          </div>

          <button
            className="w-full py-3 rounded-xl border-2 border-[#C94B2C] text-[#C94B2C] font-black uppercase tracking-widest text-[10px] transition-all hover:bg-[#C94B2C] hover:text-white"
          >
            Start Free →
          </button>
        </motion.div>

        {/* CARD 2: Subscription Based */}
        <motion.div
          whileHover={{ y: -4 }}
          transition={{ duration: 0.3 }}
          className="bg-white rounded-[2rem] p-6 md:p-8 shadow-2xl shadow-[#C94B2C]/5 border-t-4 flex flex-col scale-105 z-10"
          style={{ borderTopColor: accentColor }}
        >
          <div className="mb-6">
            <span className="px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest bg-[#C94B2C] text-white mb-3 inline-block shadow-md shadow-[#C94B2C]/20">
              Most Popular
            </span>
            <h3 className="text-2xl font-black mb-1 text-[#1E3A47]">Subscription Based</h3>
            <p className="text-[#C94B2C] font-bold text-[13px] mb-3">Full control, maximum earnings</p>
            <p className="text-gray-500 text-[13px] leading-relaxed">
              Pay a fixed monthly or annual fee and unlock the full platform. Keep more of what you earn with complete access to all tools.
            </p>
          </div>

          <div className="space-y-3 mb-8 flex-grow">
            {subscriptionPoints.map((point, index) => (
              <div key={index} className="flex items-start gap-3">
                <div className="mt-1 w-4 h-4 rounded-full bg-emerald-50 flex items-center justify-center shrink-0">
                  <Check className="w-2.5 h-2.5 text-emerald-500" />
                </div>
                <span className="text-[13px] font-medium text-[#1E3A47]/80"> {point}</span>
              </div>
            ))}
          </div>

          <button
            className="w-full py-3 rounded-xl bg-[#C94B2C] text-white font-black uppercase tracking-widest text-[10px] transition-all hover:bg-[#A63D24] shadow-lg shadow-[#C94B2C]/20"
          >
            Get Started →
          </button>
        </motion.div>
      </div>

      <div className="mt-12 text-center space-y-3">
        <p className="text-[12px] text-gray-500 font-medium">
          Not sure which plan fits you? Our team will help you decide.
        </p>
        <a
          href="https://wa.me/91XXXXXXXXXX"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-[#C94B2C] font-black uppercase tracking-widest text-[10px] hover:underline transition-all"
        >
          <MessageCircle className="w-3.5 h-3.5 fill-[#C94B2C] text-white" />
          Chat with us
        </a>
      </div>
    </section>
  );
};

export default PricingSection;
