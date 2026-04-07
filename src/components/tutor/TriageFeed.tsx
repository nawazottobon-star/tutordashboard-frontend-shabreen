import { motion, AnimatePresence } from "framer-motion";
import { MoreHorizontal, MoreVertical } from "lucide-react";
import { Badge } from "../ui/badge";

type StruggleType = 'No Interest' | 'No Time' | 'Not Engaging' | 'No Understanding' | 'None';

interface Learner {
  userId: string;
  fullName: string;
  email: string;
  derivedStatus: string;
  statusReason: string;
  timestamp: string;
  analysis?: {
    dominantStruggle: StruggleType;
    severity: 'Low' | 'Medium' | 'High';
    scores: Record<StruggleType, number>;
    signals: string[];
    explanation: string;
  };
}

interface TriageFeedProps {
  learners: Learner[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  filter: StruggleType;
}

const statusMeta: Record<string, { label: string; accentColor: string }> = {
  content_friction: { label: 'quiz.fail', accentColor: '#EF4444' },
  attention_drift: { label: 'idle.long', accentColor: '#F59E0B' },
  engaged: { label: 'on.track', accentColor: '#10B981' },
  unknown: { label: 'unknown', accentColor: '#94A3B8' },
};

export default function TriageFeed({ learners, selectedId, onSelect, filter }: TriageFeedProps) {
  const filtered = learners.filter(l => {
    if (filter === 'None') return true;
    return l.analysis?.dominantStruggle === filter;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (a.derivedStatus === 'content_friction' && b.derivedStatus !== 'content_friction') return -1;
    if (a.derivedStatus !== 'content_friction' && b.derivedStatus === 'content_friction') return 1;
    const severityMap = { High: 3, Medium: 2, Low: 1 };
    const sevA = severityMap[a.analysis?.severity || 'Low'] || 0;
    const sevB = severityMap[b.analysis?.severity || 'Low'] || 0;
    if (sevA !== sevB) return sevB - sevA;
    return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between px-2">
        <div>
          <h4 className="text-xl font-black text-slate-800 tracking-tight">Triage Feed</h4>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Start list avierns for the student</p>
        </div>
        <button className="p-2 hover:bg-slate-50 rounded-full transition-colors">
          <MoreHorizontal className="w-5 h-5 text-slate-400" />
        </button>
      </div>

      <div className="space-y-4">
        <AnimatePresence mode="popLayout">
          {sorted.map((learner) => {
            const isActive = selectedId === learner.userId;
            const meta = statusMeta[learner.derivedStatus] || statusMeta.unknown;

            return (
              <motion.div
                layout
                key={learner.userId}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                onClick={() => onSelect(isActive ? null : learner.userId)}
                className={`
                  relative flex items-center p-6 rounded-[32px] border transition-all duration-300 cursor-pointer group
                  ${isActive 
                    ? 'bg-white border-[#006BFF] shadow-[0_20px_50px_rgba(0,107,255,0.15)] ring-1 ring-blue-500/20 z-10 scale-[1.02]' 
                    : 'bg-white/50 border-slate-100 hover:border-slate-300 hover:shadow-xl hover:translate-y-[-2px] hover:bg-white backdrop-blur-sm'
                  }
                `}
              >
                {/* ACTIVE ACTIVITY INDICATOR (GLOW PULSE) */}
                {isActive && (
                  <div className="absolute top-4 right-6 flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-blue-50 border border-blue-100 animate-in fade-in duration-500">
                    <div className="w-1 h-1 rounded-full bg-blue-500 animate-pulse" />
                    <span className="text-[8px] font-black text-blue-500 uppercase tracking-widest">Active Analysis</span>
                  </div>
                )}

                {/* Severity Dot with Pulsing Glow */}
                <div className="mr-5 flex flex-col items-center">
                  <div className={`w-3.5 h-3.5 rounded-full relative ${
                    learner.analysis?.severity === 'High' ? 'bg-rose-500' : 
                    learner.analysis?.severity === 'Medium' ? 'bg-amber-500' : 
                    'bg-emerald-500'
                  }`}>
                    {learner.analysis?.severity === 'High' && (
                      <div className="absolute inset-0 rounded-full bg-rose-500 animate-ping-slow opacity-40" />
                    )}
                  </div>
                </div>

                {/* Info Stack (Modern Typography) */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-0.5 pr-10">
                    <h4 className="font-black text-slate-800 text-[16px] truncate tracking-tight group-hover:text-[#006BFF] transition-colors">
                      {learner.fullName}
                    </h4>
                  </div>
                  <p className="text-[11px] font-bold text-slate-500 mb-2 truncate max-w-[200px]">
                    {learner.analysis?.signals?.[0] || 'Analyzing current session...'}
                  </p>
                  
                  {/* Pills (Modern Capsule Style) */}
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="outline" className={`text-[9px] px-2.5 py-0.5 border-none font-black uppercase tracking-widest ${
                      learner.derivedStatus === 'content_friction' ? 'bg-rose-50/50 text-rose-600' : 
                      learner.derivedStatus === 'attention_drift' ? 'bg-amber-50/50 text-amber-600' : 
                      'bg-indigo-50/50 text-indigo-600'
                    }`}>
                      {learner.analysis?.dominantStruggle !== 'None' ? learner.analysis?.dominantStruggle : meta.label}
                    </Badge>
                    <Badge variant="outline" className={`text-[9px] px-2.5 py-0.5 border border-slate-100 bg-white font-black tracking-widest text-slate-400`}>
                      {learner.analysis?.severity || 'Low'} Severity
                    </Badge>
                  </div>
                </div>

                {/* Interaction Overlay (App Texture) */}
                {isActive && (
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-transparent via-[#006BFF] to-transparent rounded-full opacity-30" />
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
