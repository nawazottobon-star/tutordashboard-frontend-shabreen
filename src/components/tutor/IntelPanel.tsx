import { motion, AnimatePresence } from "framer-motion";
import { useState, useMemo } from "react";
import { MoreHorizontal, Sparkles, Mail, Activity, Clock, AlertTriangle } from "lucide-react";
import { Button } from "../ui/button";
import { formatRelativeTime } from "../../utils/time";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";

type StruggleType = 'No Interest' | 'No Time' | 'Not Engaging' | 'No Understanding' | 'None';

interface LearnerHistoryEvent {
  id: string;
  type: string;
  title: string;
  description: string;
  module: string;
  moduleName?: string | null;
  topicTitle?: string | null;
  timestamp: string;
}

interface IntelPanelProps {
  learner: {
    userId: string;
    fullName: string;
    email: string;
    derivedStatus: string;
    persona?: {
      key: string;
      summary: string | null;
    } | null;
    analysis?: {
      dominantStruggle: StruggleType;
      severity: 'Low' | 'Medium' | 'High';
      explanation: string;
      signals: string[];
      scores: Record<StruggleType, number>;
    };
  } | null;
  courseId: string | null;
  history: LearnerHistoryEvent[];
  historyLoading: boolean;
  onReachOut: (learner: { email: string; fullName: string }) => void;
}

interface EnrichedEvent extends LearnerHistoryEvent {
  count?: number;
}

const getPedagogicalInsight = (event: LearnerHistoryEvent): { icon: string; label: string; isStruggle: boolean; subtext?: string } => {
  const topic = (event.topicTitle && event.topicTitle !== 'null') ? event.topicTitle : null;
  const t = event.title?.toLowerCase() ?? '';
  const desc = (event.description?.toLowerCase() ?? '').replace('telemetry signal captured from the learner session.', '');

  const formatLabel = (prefix: string) => {
    if (topic) return `${prefix}: "${topic}"`;
    if (event.moduleName) return `${prefix} in ${event.moduleName}`;
    return `${prefix} (M${event.module || '?'})`;
  };

  if (t.includes('video.play') || t.includes('play')) return { icon: '🎥', label: formatLabel(`Watched Video`), isStruggle: false, subtext: 'Student active in video player' };
  if (t.includes('quiz.start') || t.includes('quiz_select')) return { icon: '📝', label: formatLabel(`Started Quiz`), isStruggle: false, subtext: 'Assessment window opened' };
  if (t.includes('lesson.view') || t === 'view' || t === 'loaded') return { icon: '📖', label: formatLabel(`Reviewing Topic`), isStruggle: false, subtext: 'Focused on lesson content' };
  if (t.includes('session.start')) return { icon: '🟢', label: `Session Started`, isStruggle: false, subtext: 'User logged in and active' };
  
  if (t.includes('fail')) {
    return { icon: '❌', label: formatLabel(`Quiz Failed`), isStruggle: true, subtext: 'Multiple errors detected - needs help' };
  }
  
  if (t.includes('cold') || t.includes('prompt')) {
    return { icon: '💬', label: formatLabel(`AI Tutor Engagement`), isStruggle: false, subtext: 'Responding to AI interaction' };
  }

  if (t.includes('chat')) return { icon: '🤖', label: `AI Chat Activity`, isStruggle: false, subtext: 'Conversing with learning assistant' };

  return { icon: '📋', label: formatLabel(event.title), isStruggle: false, subtext: desc || 'Generic activity' };
};

const collapseLoops = (events: LearnerHistoryEvent[]): EnrichedEvent[] => {
  try {
    if (!events || !events.length) return [];
    const result: EnrichedEvent[] = [];
    let current: EnrichedEvent = { ...events[0], count: 1 };
    for (let i = 1; i < events.length; i++) {
        const isSame = events[i].title === current.title && events[i].module === current.module;
        if (isSame) {
            current = { ...current, count: (current.count ?? 1) + 1 };
        } else {
            result.push(current);
            current = { ...events[i], count: 1 };
        }
    }
    result.push(current);
    return result;
  } catch (e) {
    console.error("Collapse Error:", e);
    return events; // Fallback to raw events if logic fails
  }
};

const personaMeta: Record<string, { label: string; icon: string; color: string }> = {
  non_it_migrant: { label: "The Career Switcher", icon: "🚀", color: "indigo" },
  rote_memorizer: { label: "The Theory Expert", icon: "📚", color: "amber" },
  english_hesitant: { label: "The Quiet Learner", icon: "🤫", color: "blue" },
  last_minute_panic: { label: "The Sprinter", icon: "⚡", color: "rose" },
  pseudo_coder: { label: "The Pattern Matcher", icon: "🧩", color: "emerald" },
};

const INTERVENTIONS: Record<StruggleType, { action: string; badge: string }> = {
  'No Understanding': { action: "Send the Module recap PDF. Schedule a 1:1 review session on failed topics.", badge: "Direct Support" },
  'No Interest': { action: "Send a curiosity-piquing message. Suggest switching to a lab or project.", badge: "Re-engagement" },
  'Not Engaging': { action: "Prompt with a cold-call question on the last visited topic.", badge: "Engagement Nudge" },
  'No Time': { action: "Send a flexible catch-up link. Reassure about micro-learning efficacy.", badge: "Flexibility" },
  'None': { action: "Continue monitoring. Learner is currently on track.", badge: "Maintaining" }
};

export default function IntelPanel({ learner, history, historyLoading, onReachOut }: IntelPanelProps) {
  const collapsedHistory = useMemo(() => collapseLoops(history), [history]);

  if (!learner) {
    return (
      <div className="bg-white rounded-[24px] border border-slate-100 shadow-2xl p-12 text-center h-full flex flex-col items-center justify-center">
        <Activity className="w-12 h-12 text-slate-200 mb-6" />
        <h3 className="text-xl font-black text-slate-800 tracking-tight">Select a Learner</h3>
        <p className="text-xs text-slate-400 mt-2">Pick a student from the feed to view diagnostics</p>
      </div>
    );
  }

  const meta = personaMeta[learner.persona?.key || ''] || { label: "Standard Learner", icon: "👤", color: "slate" };

  return (
    <div className="bg-white rounded-[24px] border border-slate-100 shadow-2xl h-full flex flex-col overflow-hidden relative">
      {/* Identity Block */}
      <div id="tour-intel-header" className="p-6 border-b border-slate-50 sticky top-0 bg-white/95 backdrop-blur-sm z-30">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Diagnostic Intelligence</h3>
          <MoreHorizontal className="w-4 h-4 text-slate-300 cursor-pointer" />
        </div>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Avatar className="w-14 h-14 rounded-2xl border border-slate-100 shadow-sm after:rounded-2xl">
              <AvatarFallback className="rounded-2xl text-xl font-bold bg-slate-50 text-slate-700">
                {learner.fullName 
                  ? learner.fullName.split(" ").map(n => n.charAt(0)).slice(0, 2).join("").toUpperCase() 
                  : learner.email?.charAt(0).toUpperCase() || '?'}
              </AvatarFallback>
            </Avatar>
            <div>
              <h4 className="text-[20px] font-black text-slate-800 leading-none tracking-tight">{learner.fullName}</h4>
              <div className="flex items-center gap-2 mt-2">
                <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${
                  learner.analysis?.severity === 'High' ? 'bg-rose-500 text-white' : 
                  learner.analysis?.severity === 'Medium' ? 'bg-amber-400 text-white' : 'bg-slate-200 text-slate-500'
                }`}>{learner.analysis?.severity || 'Low'} Severity Alert</span>
              </div>
            </div>
          </div>
          <div className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-widest border ${
            meta.color === 'blue' ? 'bg-blue-50 border-blue-100 text-blue-600' : 'bg-slate-50 border-slate-200 text-slate-500'
          }`}>{meta.label}</div>
        </div>
      </div>

      <div className="p-6 flex-1 overflow-y-auto custom-scrollbar space-y-10 pb-32">
        {/* Promoted Root Cause Diagnosis */}
        <section id="tour-root-cause" className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-500">
          <div className="flex items-center justify-between px-1">
             <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-500" />
                <span className="text-[10px] font-black text-rose-600 uppercase tracking-widest">Core Narrative & Root Cause</span>
             </div>
             <span className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-tighter ${
               learner.analysis?.severity === 'High' ? 'bg-rose-600 text-white' : 'bg-slate-100 text-slate-500'
             }`}>
               Struggle Detected: {learner.analysis?.dominantStruggle}
             </span>
          </div>
          <div className="p-6 rounded-[28px] bg-slate-50/50 border border-slate-100 space-y-5 shadow-sm relative overflow-hidden group">
             <div className="absolute top-0 left-0 w-1 h-full bg-rose-500 opacity-70" />
             <p className="text-[16px] font-bold text-slate-800 leading-[1.6] relative z-10 italic">
               "{learner.analysis?.explanation || "The system is currently aggregating behavior patterns to identify the specific friction point."}"
             </p>
             <div className="flex flex-wrap gap-2.5 pt-2 relative z-10">
                {(learner.analysis?.signals || []).map((signal, idx) => (
                  <span key={idx} className="px-3.5 py-1.5 rounded-xl bg-white border border-slate-100 text-slate-500 text-[10px] font-black shadow-sm flex items-center gap-2 group-hover:border-rose-100 transition-colors">
                    <div className="w-1.5 h-1.5 rounded-full bg-rose-400" /> {signal}
                  </span>
                ))}
             </div>
          </div>
          
          {/* Persona Behavioral Insight */}
          {learner.persona?.summary && (
            <div className="px-6 py-4 bg-indigo-50/50 rounded-[20px] border border-indigo-100/50 flex items-start gap-3">
              <Sparkles className="w-4 h-4 text-indigo-500 mt-0.5 shrink-0" />
              <p className="text-[12px] font-medium text-indigo-900/70 leading-relaxed italic">
                <span className="font-black text-indigo-600 uppercase text-[10px] mr-2">Learning Style:</span>
                {learner.persona.summary}
              </p>
            </div>
          )}
        </section>

        {/* Behavioral Risk Radar (Percentage Bars) */}
        <section className="space-y-6">
          <h5 className="text-[10px] font-black uppercase tracking-widest text-slate-400 px-1">Behavioral Friction Analysis</h5>
          <div className="grid grid-cols-2 gap-x-8 gap-y-5 px-1">
            {[
              { label: 'Apathy / Low Interest', key: 'No Interest', color: 'bg-rose-500', isInverse: true },
              { label: 'Time Constraints / Busy', key: 'No Time', color: 'bg-amber-500', isInverse: true },
              { label: 'Low Active Engagement', key: 'Not Engaging', color: 'bg-amber-500', isInverse: true },
              { label: 'Conceptual Friction', key: 'No Understanding', color: 'bg-blue-600', isInverse: true },
            ].map((bar) => {
              const score = learner.analysis?.scores[bar.key as StruggleType] || 0;
              return (
                <div key={bar.key} className="space-y-2">
                  <div className="flex items-center justify-between text-[9px] font-black uppercase">
                    <span className="text-slate-500">{bar.label}</span>
                    <span className={score > 70 ? 'text-rose-600' : 'text-slate-800'}>{score}% Risk</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <motion.div initial={{ width: 0 }} animate={{ width: `${score}%` }} className={`h-full ${bar.color} rounded-full`} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Timeline (The Active Path) */}
        <section id="tour-timeline" className="space-y-5">
          <div className="flex items-center justify-between px-1">
             <h5 className="text-[10px] font-black uppercase tracking-widest text-slate-400 flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-300" /> Active Session Path (Last 30 Events)
             </h5>
             {history.length > 0 && <span className="text-[9px] font-bold text-slate-300 uppercase">{history.length} signals found</span>}
          </div>
          
          <div className="relative pl-6 space-y-6 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[2px] before:bg-slate-100">
            {historyLoading ? (
               <div className="space-y-6 animate-pulse">
                  {[1,2,3,4].map(i => (
                    <div key={i} className="flex gap-4">
                       <div className="w-2.5 h-2.5 rounded-full bg-slate-100 mt-2 shrink-0" />
                       <div className="flex-1 space-y-3">
                          <div className="h-3.5 bg-slate-100 rounded-lg w-2/5" />
                          <div className="h-2.5 bg-slate-50 rounded-lg w-3/4" />
                       </div>
                    </div>
                  ))}
               </div>
            ) : collapsedHistory.length > 0 ? (
              <div className="space-y-7">
                {collapsedHistory.slice(0, 30).map((event, i) => {
                  const { icon, label, isStruggle, subtext } = getPedagogicalInsight(event);
                  const eventId = event.id || `evt-${i}-${event.timestamp}`;
                  return (
                    <motion.div key={eventId} initial={{ opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }} className="relative">
                      <div className={`absolute -left-[20px] top-1.5 w-3 h-3 rounded-full border-2 border-white z-10 ${isStruggle ? 'bg-rose-500 shadow-lg shadow-rose-200' : 'bg-slate-300'}`} />
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between gap-4">
                            <h6 className={`text-[13px] font-black tracking-tight leading-none ${isStruggle ? 'text-rose-600' : 'text-slate-800'}`}>
                                {icon} {label}
                                {event.count && event.count > 1 && <span className="ml-2 px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded-md text-[9px]">x{event.count}</span>}
                            </h6>
                            <span className="text-[9px] font-black text-slate-300 uppercase tracking-tighter whitespace-nowrap">{formatRelativeTime(event.timestamp)}</span>
                        </div>
                        <p className="text-[11px] font-medium text-slate-400 leading-normal">{subtext || event.description}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            ) : (
              <div className="py-20 text-center bg-slate-50/50 rounded-[32px] border-2 border-dashed border-slate-100">
                 <div className="bg-white w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300 shadow-sm">
                    <Activity className="w-5 h-5" />
                 </div>
                 <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest">No activity history found in DB</p>
                 <p className="text-[9px] font-bold text-slate-400 mt-1">Wait for learner telemetry to sync...</p>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Primary Action */}
      <div id="tour-reach-out" className="p-6 bg-white border-t border-slate-50 sticky bottom-0 z-30 shadow-[0_-15px_40px_rgba(0,0,0,0.04)]">
        <Button 
          className="w-full bg-gradient-to-r from-[#006BFF] to-[#4F46E5] hover:opacity-95 rounded-2xl font-black uppercase tracking-widest h-14 text-[12px] shadow-xl shadow-blue-500/20 active:scale-95 transition-all"
          onClick={() => onReachOut({ email: learner.email, fullName: learner.fullName })}
        >
          <Mail className="w-5 h-5 mr-3" /> Execute Reach Out
        </Button>
      </div>
    </div>
  );
}
