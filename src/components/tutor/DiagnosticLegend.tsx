import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, Sparkles, Info, ShieldCheck, Zap, ChevronDown, ChevronUp } from 'lucide-react';

const METHODOLOGY_GUIDE = [
  {
    status: 'Content Friction',
    icon: '❌',
    color: 'text-rose-600',
    triggers: ['Quiz failure (+30 pts)', 'Repetitive fail (+55 pts)', 'Fail -> AI help (+15 pts)'],
    description: 'System detects a cognitive wall. We prioritize topics where the student is repeatedly failed without progress.'
  },
  {
    status: 'Attention Drift',
    icon: '😴',
    color: 'text-amber-600',
    triggers: ['High Idle Ratio (>40%)', 'Frequent tab switching', 'Locked clicking'],
    description: 'Focus is outside the platform. Sporadic visits suggest external life interruptions.'
  },
  {
    status: 'Check-Box Learning',
    icon: '⏱️',
    color: 'text-indigo-600',
    triggers: ['Skimming (<15s/topic)', 'Video skipping', 'Ignoring cold-calls'],
    description: 'The "danger zone": student is finishing everything but absorbing nothing.'
  },
  {
    status: 'Healthy Momentum',
    icon: '🚀',
    color: 'text-emerald-600',
    triggers: ['Success streaks', 'Topic completion', 'Active curiosity'],
    description: 'Learner is in a flow state. High AI usage here is treated as Curiosity, not confusion.'
  }
];

const RADAR_MAPPING = [
  { 
    label: 'No Interest', 
    icon: '😴', 
    logic: 'High idle-time combined with rapid skimming or skipping videos. Learner is present but mentally checked out.',
    class: 'bg-rose-50 text-rose-500' 
  },
  { 
    label: 'No Understanding', 
    icon: '🧠', 
    logic: 'Repetitive failing of the same quiz or asking AI the same question 3+ times. The student is hitting a cognitive wall.',
    class: 'bg-blue-50 text-blue-500' 
  },
  { 
    label: 'No Time', 
    icon: '⏰', 
    logic: 'Frequent tab switching (tab_hidden) and short sessions. Student is juggling external life/work with learning.',
    class: 'bg-amber-50 text-amber-500' 
  },
  { 
    label: 'Not Engaging', 
    icon: '📉', 
    logic: 'Passive consumption. Playing videos but never submitting notes, cold-calls, or quizzes.',
    class: 'bg-indigo-50 text-indigo-500' 
  }
];

const SCORING_RULES = [
  { event: "Repetitive Quiz Fail", points: "+55", logic: "Failing twice signals a conceptual block." },
  { event: "Frustrated Skimming", points: "+35", logic: "Rapid clicking signals zero engagement." },
  { event: "Frustration Chain", points: "+15", logic: "AI help after fail signals high frustration." },
  { event: "Curiosity Offset", points: "-40", logic: "Recovery momentum wipes prior friction." }
];

export default function DiagnosticLegend() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div id="tour-diag-legend" className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden mb-8 transition-all hover:border-slate-200">
      {/* ━━━ COLLAPSIBLE HEADER ━━━ */}
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="p-5 bg-slate-50/50 flex items-center justify-between cursor-pointer group"
      >
        <div className="flex items-center gap-4">
          <div className={`w-10 h-10 rounded-2xl ${isOpen ? 'bg-indigo-600 text-white' : 'bg-white text-slate-400 border border-slate-100'} flex items-center justify-center transition-all shadow-lg shadow-indigo-200/20 group-hover:scale-105`}>
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-[14px] font-black text-slate-800 tracking-tight flex items-center gap-2">
              AI Diagnostic Methodology
              <span className="px-2 py-0.5 rounded-md bg-white border border-slate-100 text-[8px] font-black text-slate-400 uppercase tracking-widest">
                Logic v2.4
              </span>
            </h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              {isOpen ? 'Instructional Intelligence Logic Breakdown' : 'Click to analyze how students are scored & flagged'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-6">
            {!isOpen && (
              <div className="hidden xl:flex items-center gap-4 animate-in fade-in slide-in-from-right-4">
                {SCORING_RULES.slice(0, 3).map((rule, rIdx) => (
                  <div key={rIdx} className="flex items-center gap-2">
                    <span className={`px-1 py-0.5 rounded text-[8px] font-black ${rule.points.startsWith('+') ? 'bg-rose-500/10 text-rose-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
                      {rule.points}
                    </span>
                    <span className="text-[9px] font-bold text-slate-400 uppercase truncate max-w-[80px]">{rule.event}</span>
                  </div>
                ))}
              </div>
            )}
            
            <div className="flex items-center gap-3 pl-6 border-l border-slate-200/60">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${isOpen ? 'bg-slate-800 text-white' : 'bg-white border border-slate-100 text-slate-400'}`}>
                  {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </div>
            </div>
        </div>
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
          >
            {/* ━━━ RADAR CLASSIFICATION CHART ━━━ */}
            <div className="px-6 py-6 border-t border-slate-100 bg-slate-50/20">
               <div className="flex items-center gap-2 mb-4">
                  <div className="w-1.5 h-4 bg-[#006BFF] rounded-full" />
                  <h6 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#1A1A2E]">Radar Classification Logic</h6>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {RADAR_MAPPING.map((radar, rIdx) => (
                    <div key={rIdx} className="p-4 rounded-3xl bg-white border border-slate-100 shadow-sm flex flex-col gap-2">
                       <div className="flex items-center justify-between">
                          <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tight ${radar.class}`}>
                             {radar.label}
                          </span>
                          <span className="text-sm">{radar.icon}</span>
                       </div>
                       <p className="text-[11px] font-medium text-slate-500 leading-snug">
                          {radar.logic}
                       </p>
                    </div>
                  ))}
               </div>
            </div>

            {/* ━━━ BEHAVIORAL METHODOLOGY GUIDE ━━━ */}
            {/* ━━━ BEHAVIORAL METHODOLOGY GUIDE ━━━ */}
            <div className="px-6 pb-6 pt-2">
               <div className="flex items-center gap-2 mb-4">
                  <div className="w-1.5 h-4 bg-indigo-500 rounded-full" />
                  <h6 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#1A1A2E]">Behavioral Methodology</h6>
               </div>
               <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
              {METHODOLOGY_GUIDE.map((item, idx) => (
                <div key={idx} className="p-5 rounded-3xl bg-slate-50/30 border border-slate-100 hover:border-slate-200 transition-colors">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="text-lg">{item.icon}</span>
                    <span className={`text-[11px] font-black uppercase tracking-widest ${item.color}`}>{item.status}</span>
                  </div>
                  <p className="text-[11px] text-slate-500 leading-relaxed mb-4 min-h-[40px] italic">"{item.description}"</p>
                  <div className="space-y-1.5 pt-3 border-t border-slate-100">
                    {item.triggers.map((t, tIdx) => (
                      <div key={tIdx} className="flex items-center gap-2 text-[9px] font-bold text-slate-400">
                        <span className="w-1 h-1 rounded-full bg-slate-200" />
                        {t}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

            {/* ━━━ SEVERITY HIERARCHY (EARLY DETECTION) ━━━ */}
            <div className="px-6 py-6 border-t border-slate-100 bg-slate-50/10">
               <div className="flex items-center gap-2 mb-6">
                  <div className="w-1.5 h-4 bg-slate-800 rounded-full" />
                  <h6 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#1A1A2E]">Severity Tier Hierarchy</h6>
               </div>
               <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* SIGNAL TIER */}
                  <div className="p-4 rounded-3xl bg-white border border-slate-100 shadow-sm flex items-center gap-4 border-l-4 border-l-indigo-500">
                     <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-500">
                        <Zap className="w-5 h-5" />
                     </div>
                     <div>
                        <p className="text-[11px] font-black text-slate-800 leading-none mb-1">SIGNAL: 10-40 pts</p>
                        <p className="text-[9px] font-medium text-slate-400">Early Detection. System is tracking minor behavioral stalls.</p>
                     </div>
                  </div>

                  {/* WARNING TIER */}
                  <div className="p-4 rounded-3xl bg-white border border-slate-100 shadow-sm flex items-center gap-4 border-l-4 border-l-amber-500">
                     <div className="w-10 h-10 rounded-xl bg-amber-50 flex items-center justify-center text-amber-500">
                        <Activity className="w-5 h-5" />
                     </div>
                     <div>
                        <p className="text-[11px] font-black text-slate-800 leading-none mb-1">WARNING: 41-99 pts</p>
                        <p className="text-[9px] font-medium text-slate-400">Developing Struggle. Significant friction detected in session.</p>
                     </div>
                  </div>

                  {/* CRITICAL TIER */}
                  <div className="p-4 rounded-3xl bg-white border border-slate-100 shadow-sm flex items-center gap-4 border-l-4 border-l-rose-500">
                     <div className="w-10 h-10 rounded-xl bg-rose-50 flex items-center justify-center text-rose-500">
                        <ShieldCheck className="w-5 h-5" />
                     </div>
                     <div>
                        <p className="text-[11px] font-black text-slate-800 leading-none mb-1">CRITICAL: 100+ pts</p>
                        <p className="text-[9px] font-medium text-slate-400">Radar Trigger. Cognitive wall detected; intervention recommended.</p>
                     </div>
                  </div>
               </div>
            </div>

            {/* ━━━ ANALYTICAL LOGIC & TRIGGERING ━━━ */}
            <div className="px-6 py-6 border-t border-slate-100 bg-indigo-50/20">
               <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-8">
                  <div className="flex-1">
                     <div className="flex items-center gap-2 mb-3">
                        <div className="w-1.5 h-4 bg-rose-500 rounded-full" />
                        <h6 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#1A1A2E]">Trigger Threshold</h6>
                     </div>
                     <div className="p-4 rounded-3xl bg-white border border-rose-100/50 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-rose-50 flex items-center justify-center text-rose-500">
                           <ShieldCheck className="w-6 h-6" />
                        </div>
                        <div>
                           <p className="text-[12px] font-black text-slate-800 leading-tight mb-1">Radar Trigger: 100 Friction Points</p>
                           <p className="text-[10px] font-medium text-slate-500 leading-snug">
                              Learners are only flagged on the radar if their cumulative score exceeds the 100-point severity limit within the calculation window.
                           </p>
                        </div>
                     </div>
                  </div>

                  <div className="flex-1">
                     <div className="flex items-center gap-2 mb-3">
                        <div className="w-1.5 h-4 bg-emerald-500 rounded-full" />
                        <h6 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#1A1A2E]">The Calculation Formula</h6>
                     </div>
                     <div className="p-5 rounded-3xl bg-slate-900 shadow-xl flex items-center gap-6">
                        <div className="flex flex-col items-center">
                           <span className="text-[18px] font-black text-white leading-none">Σf - mo</span>
                           <span className="text-[8px] font-black text-slate-500 uppercase tracking-widest mt-2">Core Equation</span>
                        </div>
                        <div className="h-10 w-[1px] bg-white/10" />
                        <div className="text-[10px] space-y-1">
                           <p className="font-bold text-slate-400 italic">"Friction Score is the sum of weighted friction events minus the momentum offset."</p>
                           <div className="flex items-center gap-3 mt-1">
                              <span className="text-white font-black text-[9px] uppercase tracking-widest">mo = Curiosity Momentum</span>
                           </div>
                        </div>
                     </div>
                  </div>
               </div>
            </div>

            <div className="px-6 py-5 bg-slate-900 flex flex-wrap items-center gap-x-12 gap-y-4">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-amber-400" />
                <span className="text-[11px] font-black text-white uppercase tracking-widest">Full Logic weights:</span>
              </div>
              {SCORING_RULES.map((rule, rIdx) => (
                <div key={rIdx} className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded text-[10px] font-black ${rule.points.startsWith('+') ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'} border border-white/5`}>
                    {rule.points}
                  </span>
                  <div>
                    <p className="text-[10px] font-black text-white leading-none mb-1">{rule.event}</p>
                    <p className="text-[9px] font-medium text-slate-500 leading-none">{rule.logic}</p>
                  </div>
                </div>
              ))}
              <div className="ml-auto flex items-center gap-2 text-slate-600">
                 <Info className="w-3.5 h-3.5" />
                 <span className="text-[9px] font-bold italic">Calculation window: Last 20 events</span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
