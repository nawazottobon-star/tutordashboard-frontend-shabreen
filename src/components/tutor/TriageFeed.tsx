import { motion, AnimatePresence } from "framer-motion";
import { MoreHorizontal } from "lucide-react";
import { Badge } from "../ui/badge";
import { formatRelativeTime } from "../../utils/time";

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
  const filtered = (learners || []).filter(l => {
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
    <div id="tour-triage-feed" className="space-y-6">
      <div className="flex items-center justify-between px-2">
        <div>
          <h4 className="text-xl font-black text-slate-800 tracking-tight">Triage Feed</h4>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1">Real-time Learner Intelligence List</p>
        </div>
        <button className="p-2 hover:bg-slate-50 rounded-full transition-colors">
          <MoreHorizontal className="w-5 h-5 text-slate-400" />
        </button>
      </div>

      <div className="space-y-4 pr-1">
        <AnimatePresence mode="popLayout">
           {sorted.map((learner) => {
             const isActive = selectedId === learner.userId;
             const meta = statusMeta[learner.derivedStatus] || statusMeta.unknown;
             const borderColor = learner.analysis?.severity === 'High' ? 'border-l-rose-500' : 
                                  learner.analysis?.severity === 'Medium' ? 'border-l-amber-500' : 
                                  'border-l-emerald-500';

             return (
               <motion.div
                 layout
                 key={learner.userId}
                 initial={{ opacity: 0, x: -25 }}
                 animate={{ opacity: 1, x: 0 }}
                 exit={{ opacity: 0, scale: 0.95 }}
                 onClick={() => onSelect(isActive ? null : learner.userId)}
                 className={`
                   relative flex items-center p-4 rounded-r-[24px] rounded-l-[8px] border-y border-r border-l-[4px] transition-all duration-300 cursor-pointer group
                   ${borderColor}
                   ${isActive 
                     ? 'bg-white border-blue-500/30 shadow-[0_15px_40px_rgba(0,107,255,0.12)] z-10 scale-[1.02]' 
                     : 'bg-white border-slate-100 hover:border-slate-200 hover:bg-slate-50/50 hover:shadow-md'
                   }
                 `}
               >
                 {isActive && (
                   <div className="absolute inset-0 bg-blue-500/[0.03] rounded-r-[24px] pointer-events-none" />
                 )}

                 <div className="flex-1 min-w-0">
                   <div className="flex items-center justify-between gap-2 mb-1.5 pr-2">
                     <p className={`text-[10px] font-black uppercase tracking-wider transition-colors ${isActive ? 'text-blue-600' : 'text-slate-400 opacity-80'}`}>
                       {learner.analysis?.signals?.[0] || (learner.analysis?.dominantStruggle && `Primary Struggle: ${learner.analysis.dominantStruggle}`) || learner.statusReason || 'Processing activity...'}
                     </p>
                     <span className="text-[9px] font-black text-slate-300 tabular-nums flex flex-col items-end leading-tight shrink-0">
                        {(() => {
                          const d = new Date(learner.timestamp);
                          const now = new Date();
                          const diff = (now.getTime() - d.getTime()) / 1000;
                          const isActiveNow = !isNaN(diff) && diff < 300; // Active if seen in last 5 mins

                          if (isActiveNow) return <span className="text-emerald-500 font-black animate-pulse">ACTIVE NOW</span>;
                          return <span className="opacity-60">{formatRelativeTime(learner.timestamp)}</span>;
                        })()}
                     </span>
                   </div>

                   <div className="flex items-center justify-between mr-2">
                     <h4 className={`font-black text-[15px] truncate tracking-tight transition-colors ${isActive ? 'text-blue-600' : 'text-slate-700'}`}>
                       {learner.fullName}
                     </h4>
                     
                     <div className="flex items-center gap-1.5 shrink-0">
                       <Badge variant="outline" className={`text-[8px] px-1.5 py-0.5 border-none font-black uppercase tracking-widest ${
                         learner.derivedStatus === 'content_friction' ? 'bg-rose-50 text-rose-600' : 
                         learner.derivedStatus === 'attention_drift' ? 'bg-amber-50 text-amber-600' : 
                         'bg-indigo-50 text-indigo-600'
                       }`}>
                         {learner.analysis?.dominantStruggle !== 'None' ? learner.analysis?.dominantStruggle : meta.label}
                       </Badge>
                     </div>
                   </div>
                 </div>

                 {isActive && (
                   <div className="ml-2 flex flex-col items-center">
                      <div className="w-2 h-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(0,107,255,0.5)] animate-pulse" />
                   </div>
                 )}
               </motion.div>
             );
           })}
        </AnimatePresence>
      </div>
    </div>
  );
}
