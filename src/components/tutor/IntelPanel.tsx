import { motion, AnimatePresence } from "framer-motion";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MoreHorizontal, Sparkles, Mail, Activity, Clock, ChevronDown, ChevronUp, MessageCircleQuestion, Layers, AlertTriangle } from "lucide-react";
import { Button } from "../ui/button";
import { formatRelativeTime } from "../../utils/time";
import { apiRequest } from "../../lib/queryClient";
import type { CustomQuestion } from "../../lib/enhancedChatbotStatsService";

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
    aiSummary?: string | null;
    analysis?: {
      dominantStruggle: StruggleType;
      severity: 'Low' | 'Medium' | 'High';
      explanation: string;
      signals: string[];
      scores: Record<StruggleType, number>;
    };
    theme?: string | null;
  } | null;
  courseId: string | null;
  history: LearnerHistoryEvent[];
  historyLoading: boolean;
  onReachOut: (learner: { email: string; fullName: string }) => void;
}

interface EnrichedEvent extends LearnerHistoryEvent {
  count?: number;
}

const getPedagogicalInsight = (event: LearnerHistoryEvent): { icon: string; label: string; isStruggle: boolean; points?: string; subtext?: string } => {
  const topic = (event.topicTitle && event.topicTitle !== 'null') ? event.topicTitle : null;
  const t = event.title?.toLowerCase() ?? '';
  const desc = event.description?.toLowerCase() ?? '';

  const formatLabel = (prefix: string) => topic ? `${prefix}: "${topic}"` : prefix;

  if (t === 'video.play' || t === 'video.resume' || t === 'play') return { icon: '🎥', label: formatLabel(`Engaged with Video`), isStruggle: false };
  if (t === 'quiz.start' || t === 'quiz_select' || t === 'start_quiz') return { icon: '📝', label: formatLabel(`Attempting Quiz`), isStruggle: false };
  if (t === 'lesson.view' || t === 'view' || t === 'loaded') return { icon: '📖', label: formatLabel(`Reviewing Content`), isStruggle: false };
  if (t === 'session.start' || t === 'start') return { icon: '🟢', label: `Began New Learning Session`, isStruggle: false };
  if (t === 'session.end' || t === 'end') return { icon: '🏁', label: `Concluded Session`, isStruggle: false };
  if (t === 'lesson.navigate' || t === 'navigate' || t === 'topic_change') {
    const isFast = desc.includes('fast') || desc.includes('skim');
    return { 
      icon: isFast ? '🏃' : '🔀', 
      label: formatLabel(isFast ? `Skimming Content` : `Jumped to Topic`), 
      isStruggle: isFast,
      points: isFast ? '+15' : undefined,
      subtext: isFast ? 'Rapid navigation without consumption' : undefined
    };
  }
  if (t === 'video.end') return { icon: '✅', label: formatLabel(`Finished Video`), isStruggle: false };
  if (t === 'quiz.pass') return { icon: '🏆', label: formatLabel(`Mastered Quiz`), isStruggle: false };
  if (t === 'progress.snapshot' || t === 'snapshot') return { icon: '📸', label: `Checkpoint Reached`, isStruggle: false };
  if (t === 'notes.saved') return { icon: '📌', label: formatLabel(`Created Note`), isStruggle: false };
  if (t === 'video.pause') return { icon: '⏸️', label: formatLabel(`Paused Video`), isStruggle: false };
  if (t === 'video.buffer.start') return { icon: '🌀', label: `Buffering Interference`, isStruggle: false };
  if (t === 'idle.start' || t === 'idle') return { 
    icon: '😴', 
    label: formatLabel(`Attention Drop`), 
    isStruggle: true,
    points: '+10',
    subtext: 'Long period of inactivity detected'
  };
  if (t === 'idle.end') return { icon: '👀', label: formatLabel(`Resumed Focus`), isStruggle: false };
  if (t === 'quiz.fail' || t === 'fail') {
    const isRepetitive = desc.includes('repetitive') || desc.includes('again');
    return { 
      icon: '❌', 
      label: formatLabel(isRepetitive ? `Repeated Fail` : `Struggled with Quiz`), 
      isStruggle: true,
      points: isRepetitive ? '+55' : '+30',
      subtext: isRepetitive ? 'High friction: Student is stuck here' : 'Conceptual gap detected'
    };
  }
  if (t === 'quiz.retry' || t === 'retry') return { icon: '🔁', label: formatLabel(`Retrying Topic`), isStruggle: true };
  if (t === 'lesson.locked_click') return { icon: '🔒', label: `Attempted Locked Level`, isStruggle: true, points: '+5' };
  
  // Custom Persona & Cold Call Mappings
  if (t === 'cold_call.loaded') return { 
    icon: '📋', 
    label: formatLabel(`Persona Inquiry Shown`), 
    isStruggle: false,
    subtext: 'Topic-based persona question was displayed to student'
  };
  if (t === 'cold_call.submit' || t === 'submit') return { 
    icon: '💬', 
    label: formatLabel(`Submitted Response`), 
    isStruggle: false,
    subtext: 'Learner completed a task or question'
  };
  if (t === 'persona.modal_open' || t === 'modal open') return { 
    icon: '🖼️', 
    label: `Opened Persona Context Menu`, 
    isStruggle: false,
    subtext: 'Learner is reviewing persona-specific guidance'
  };

  if (t === 'tutor.prompt_suggestion' || t === 'prompt suggestion') return { 
    icon: '💡', 
    label: formatLabel(`AI Showed Predefined Questions`), 
    isStruggle: false,
    subtext: 'AI detected a pause and offered quick-help buttons'
  };
  if (t === 'tutor.response_received' || t === 'tutor.chat_response' || t === 'response received') return { 
    icon: '📩', 
    label: `Learner used a Predefined Question`, 
    isStruggle: false,
    subtext: 'Student clicked a hint button to get AI help'
  };
  if (t.includes('tutor.') || t.includes('chat')) return { 
    icon: '🤖', 
    label: `Chatting with AI Tutor`, 
    isStruggle: false,
    subtext: 'Active conversation in progress'
  };

  return { icon: '📋', label: formatLabel(event.title), isStruggle: false };
};

const collapseLoops = (events: LearnerHistoryEvent[]): EnrichedEvent[] => {
  if (!events.length) return [];
  const result: EnrichedEvent[] = [];
  let current: EnrichedEvent = { ...events[0], count: 1 };
  for (let i = 1; i < events.length; i++) {
    if (events[i].title === current.title && events[i].module === current.module) {
      current = { ...current, count: (current.count ?? 1) + 1 };
    } else {
      result.push(current);
      current = { ...events[i], count: 1 };
    }
  }
  result.push(current);
  return result;
};

const personaMeta: Record<string, { label: string; icon: string; color: string }> = {
  non_it_migrant: { label: "The Career Switcher", icon: "🚀", color: "indigo" },
  rote_memorizer: { label: "The Theory Expert", icon: "📚", color: "amber" },
  english_hesitant: { label: "The Quiet Learner", icon: "🤫", color: "blue" },
  last_minute_panic: { label: "The Sprinter", icon: "⚡", color: "rose" },
  pseudo_coder: { label: "The Pattern Matcher", icon: "🧩", color: "emerald" },
};

const INTERVENTIONS: Record<StruggleType, { action: string; badge: string }> = {
  'No Understanding': {
    action: "Send the Module recap PDF. Schedule a 1:1 review session on the specific quiz topics they failed.",
    badge: "Direct Support Needed"
  },
  'No Interest': {
    action: "Send a curiosity-piquing check-in message. Suggest switching to a more hands-on lab or project briefly.",
    badge: "Re-engagement Strategy"
  },
  'Not Engaging': {
    action: "Prompt them with a specific cold-call question on their last visited topic to force active recall.",
    badge: "Contextual Nudge"
  },
  'No Time': {
    action: "Send a flexible catch-up link. Reassure the learner that 15-minute 'micro-learning' sessions are effective.",
    badge: "Flexibility Offer"
  },
  'None': {
    action: "Continue monitoring basic engagement. Learner is currently on track.",
    badge: "Standard Monitoring"
  }
};


export default function IntelPanel({ learner, courseId, history, historyLoading, onReachOut }: IntelPanelProps) {
  const [isHistoryExpanded, setIsHistoryExpanded] = useState(false);

  const collapsedHistory = collapseLoops(history);

  if (!learner) {
    return (
      <div className="bg-white rounded-[40px] border border-slate-100 shadow-2xl p-12 text-center h-full flex flex-col items-center justify-center">
        <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
          <Activity className="w-10 h-10 text-slate-200" />
        </div>
        <h3 className="text-xl font-black text-slate-800 tracking-tight">Select a Signal</h3>
      </div>
    );
  }

  const meta = personaMeta[learner.persona?.key || ''] || { label: "Standard Learner", icon: "👤", color: "slate" };
  const latestEvent = history[0];

  return (
    <div className="bg-white rounded-[40px] border border-slate-100 shadow-2xl h-full flex flex-col overflow-hidden animate-in fade-in slide-in-from-right-8 duration-500">
      {/* Header (Exact Image Parity) */}
      <div className="p-8 border-b border-slate-50">
        <div className="flex items-center justify-between mb-8">
          <h3 className="text-xl font-black text-slate-800 tracking-tight">Learner Intel Panel</h3>
          <button className="p-2 hover:bg-slate-50 rounded-full transition-colors">
            <MoreHorizontal className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-3xl bg-slate-900/5 flex items-center justify-center text-3xl border border-slate-100 shadow-inner">
              {meta.icon}
            </div>
            <div>
              <h4 className="text-[22px] font-black text-slate-800 tracking-tight">
                {learner.fullName}
              </h4>
              <div className="flex items-center gap-2 mt-1">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Student Teaching</p>
                <div className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest
                  ${learner.analysis?.severity === 'High' ? 'bg-rose-500 text-white shadow-sm' : 
                    learner.analysis?.severity === 'Medium' ? 'bg-amber-400 text-white' : 
                    'bg-slate-200 text-slate-500'}
                `}>
                  {learner.analysis?.severity || 'Low'} Severity
                </div>
              </div>
            </div>
          </div>
          
          {/* Glowing Persona Tags (Right Aligned) */}
          <div className="flex items-center gap-2">
            <div className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest border
              ${meta.color === 'blue' ? 'bg-blue-50 border-blue-200 text-blue-600' : 
                meta.color === 'amber' ? 'bg-amber-50 border-amber-200 text-amber-600' :
                meta.color === 'rose' ? 'bg-rose-50 border-rose-200 text-rose-600' :
                meta.color === 'emerald' ? 'bg-emerald-50 border-emerald-200 text-emerald-600' :
                'bg-slate-50 border-slate-200 text-slate-500'}
            `}>
              {learner.persona?.key || "standard_learner"}
            </div>
            <div className={`px-4 py-1.5 rounded-full border text-[9px] font-black uppercase tracking-widest
              ${learner.theme ? 'bg-indigo-50 border-indigo-200 text-indigo-400' : 'bg-slate-50 border-slate-200 text-slate-300'}
            `}>
              Theme: {learner.theme || 'Not Set'}
            </div>
          </div>
        </div>
      </div>

      <div className="p-8 flex-1 overflow-y-auto custom-scrollbar space-y-10 pb-40">
        {/* REAL DIAGNOSIS & INTERVENTION SECTION */}
        <section className="space-y-6">
          <div className="flex flex-col items-start gap-3">
            <div className="flex items-center gap-2 px-2">
              <span className="text-[9px] font-black text-rose-600 uppercase tracking-widest">Root Cause Diagnosis</span>
              <AlertTriangle className="w-3 h-3 text-rose-500" />
            </div>
            
            <div className="w-full p-6 rounded-[32px] bg-slate-50 border border-slate-100 shadow-sm space-y-4">
              <div className="space-y-2">
                <p className="text-[14px] font-bold text-slate-800 leading-relaxed">
                  {learner.analysis?.explanation || "Analyzing behavioral signals to identify potential friction points..."}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {(learner.analysis?.signals || []).map((signal, idx) => (
                    <span key={idx} className="px-3 py-1 rounded-full bg-white border border-slate-200 text-slate-500 text-[10px] font-bold shadow-sm">
                      🔍 {signal}
                    </span>
                  ))}
                </div>
              </div>

              {/* Intervention Recommendation Card */}
              {learner.analysis?.dominantStruggle && learner.analysis.dominantStruggle !== 'None' && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-5 rounded-[24px] bg-indigo-600 text-white shadow-lg shadow-indigo-200"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[9px] font-black uppercase tracking-widest bg-white/20 px-2 py-0.5 rounded-full">
                      {INTERVENTIONS[learner.analysis.dominantStruggle].badge}
                    </span>
                    <Sparkles className="w-4 h-4 text-indigo-200" />
                  </div>
                  <h6 className="text-[12px] font-black mb-1">Recommended Intervention:</h6>
                  <p className="text-[13px] font-medium leading-snug opacity-90">
                    "{INTERVENTIONS[learner.analysis.dominantStruggle].action}"
                  </p>
                </motion.div>
              )}
            </div>
          </div>
        </section>

        {/* ACTIVITY ANALYSIS TIMELINE */}
        <section className="space-y-6">
          <div className="flex items-center justify-between gap-3">
             <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-slate-400" />
                <h5 className="text-[11px] font-black uppercase tracking-widest text-slate-400 italic">Timeline: Critical Signals</h5>
             </div>
             <span className="text-[9px] font-black text-rose-400 uppercase tracking-widest">Priority Events Only</span>
          </div>
          <div className="relative pl-6 space-y-7 before:absolute before:left-2 before:top-2 before:bottom-0 before:w-[2px] before:bg-slate-100/60">
            <AnimatePresence initial={false}>
              {historyLoading ? (
                Array(3).fill(0).map((_, i) => (
                  <div key={i} className="animate-pulse flex gap-4">
                    <div className="w-2 h-2 rounded-full bg-slate-100 shrink-0 mt-1" />
                    <div className="space-y-2 flex-1">
                       <div className="h-3 bg-slate-100 rounded w-2/3" />
                    </div>
                  </div>
                ))
              ) : (
                <>
                  {/* ALL EVENTS TIMELINE (LAST 20) */}
                  {collapsedHistory.slice(0, 20).map((event, i) => {
                    const { icon, label, isStruggle, points, subtext } = getPedagogicalInsight(event);
                    return (
                      <motion.div key={event.id || i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
                        <div className={`absolute -left-[22px] top-1.5 w-2.5 h-2.5 rounded-full border-2 border-white shadow-sm ${isStruggle ? 'bg-rose-500' : 'bg-slate-300'}`} />
                        <div className="flex flex-col gap-1 pr-2">
                          <div className="flex items-center justify-between group gap-2">
                            <div className="flex items-center gap-2">
                              <span className={`text-[12px] font-black leading-tight tracking-tight flex items-center gap-1.5 ${isStruggle ? 'text-rose-600' : 'text-slate-600'}`}>
                                <span className="shrink-0">{icon}</span> {label}
                              </span>
                              {isStruggle && points && (
                                <span className="px-1.5 py-0.5 rounded bg-rose-500 text-white text-[8px] font-black">
                                  {points} PTS
                                </span>
                              )}
                            </div>
                            <span className="text-[9px] font-bold text-slate-300 whitespace-nowrap tabular-nums shrink-0">{formatRelativeTime(event.timestamp)}</span>
                          </div>
                          
                          <div className="flex items-center justify-between">
                             <p className={`text-[10px] ${isStruggle ? 'text-slate-500 font-bold' : 'text-slate-400 font-medium'} leading-relaxed`}>
                                {subtext || event.description}
                             </p>
                             {event.moduleName && (
                               <span className="text-[8px] font-black uppercase text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
                                 {event.moduleName}
                               </span>
                             )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </>
              )}
            </AnimatePresence>
          </div>
        </section>


        {/* FRICTION SCORES */}
        <section className="space-y-6">
          <div className="flex items-center justify-between">
            <h5 className="text-[11px] font-black uppercase tracking-widest text-slate-400">Diagnostic Score Breakdown</h5>
            <div className="flex items-center gap-1">
              <span className="text-[8px] font-black text-slate-300 uppercase underline decoration-dotted">Live Analysis</span>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-6">
            {[
              { label: 'No Interest', key: 'No Interest', color: 'bg-rose-500', signalMatch: 'Attention drift' },
              { label: 'No Time', key: 'No Time', color: 'bg-amber-500', signalMatch: 'Idle time' },
              { label: 'Not Engaging', key: 'Not Engaging', color: 'bg-amber-500', signalMatch: 'help-seeking' },
              { label: 'No Understanding', key: 'No Understanding', color: 'bg-blue-600', signalMatch: 'quiz' },
            ].map((bar) => {
              const score = learner.analysis?.scores[bar.key as StruggleType] || 0;
              const relatedSignals = (learner.analysis?.signals || []).filter(s => 
                s.toLowerCase().includes(bar.signalMatch.toLowerCase())
              );

              return (
                <div key={bar.key} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{bar.label}</span>
                    <span className="text-[10px] font-black text-slate-800 tabular-nums">{score}%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${score}%` }}
                      className={`h-full ${bar.color} rounded-full`}
                    />
                  </div>
                  {score > 0 && relatedSignals.length > 0 && (
                    <div className="pl-2 border-l-2 border-slate-100 space-y-1">
                      {relatedSignals.map((sig, sIdx) => (
                        <p key={sIdx} className="text-[9px] font-bold text-slate-400 flex items-center gap-1.5">
                          <span className="w-1 h-1 rounded-full bg-slate-200" />
                          {sig}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Action Footer (IMAGE PARITY) */}
      <div className="p-8 bg-white border-t border-slate-50 absolute bottom-0 left-0 right-0 z-30">
        <Button 
          className="w-full bg-gradient-to-r from-[#006BFF] via-[#4F46E5] to-[#7C3AED] hover:opacity-90 rounded-[24px] font-black uppercase tracking-[0.2em] h-16 shadow-2xl shadow-blue-500/20 active:scale-[0.98] transition-all"
          onClick={() => onReachOut({ email: learner.email, fullName: learner.fullName })}
        >
          <Mail className="w-5 h-5 mr-3" /> Reach Out
        </Button>
      </div>
    </div>
  );
}
