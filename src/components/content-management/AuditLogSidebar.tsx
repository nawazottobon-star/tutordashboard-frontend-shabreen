import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CheckCircle2, 
  XCircle, 
  MessageSquare, 
  Send, 
  Clock, 
  User, 
  ShieldCheck,
  AlertCircle,
  ChevronRight,
  CornerDownRight,
  Trash2
} from 'lucide-react';
import { 
  Sheet, 
  SheetContent, 
  SheetHeader, 
  SheetTitle, 
  SheetDescription 
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

// Types derived from the user's requirement
interface Task {
  id: number;
  text: string;
  completed: boolean;
  verified: boolean;
  rejectionReason?: string;
}

interface Message {
  id: string;
  sender: "Tutor" | "Admin";
  text: string;
  type: "standard" | "request_edit";
  tasks?: Task[];
  timestamp: string;
}

interface AuditLogSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  courseTitle: string;
}

export const AuditLogSidebar: React.FC<AuditLogSidebarProps> = ({ isOpen, onClose, courseTitle }) => {
  const [currentPersona, setCurrentPersona] = useState<"Tutor" | "Admin">("Tutor");
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "msg_1",
      sender: "Tutor",
      text: "Drafting the initial audit tasks for this course:",
      type: "request_edit",
      tasks: [
        { id: 101, text: "Update thumbnail for Module 2", completed: true, verified: true },
        { id: 102, text: "Fix typo in Lesson 4 description", completed: false, verified: false },
        { id: 103, text: "HLS video segment #4 is lagging", completed: false, verified: false }
      ],
      timestamp: "2026-03-31T10:00:00Z"
    }
  ]);

  const [newMessage, setNewMessage] = useState("");
  const [isTaskMode, setIsTaskMode] = useState(false);
  const [tasksToSubmit, setTasksToSubmit] = useState<string[]>([]);
  const [currentTaskInput, setCurrentTaskInput] = useState("");
  const [rejectionReasons, setRejectionReasons] = useState<Record<number, string>>({});

  // 2. Logic: Task Completion (Admin Action)
  const toggleTaskCompletion = (msgId: string, taskId: number) => {
    setMessages(prev => prev.map(msg => {
      if (msg.id !== msgId || !msg.tasks) return msg;
      return {
        ...msg,
        tasks: msg.tasks.map(task => {
          if (task.id !== taskId) return task;
          return { ...task, completed: !task.completed, verified: false };
        })
      };
    }));
  };

  // 3. Logic: Task Verification (Tutor Action)
  const handleTaskVerification = (msgId: string, taskId: number, approve: boolean) => {
    setMessages(prev => prev.map(msg => {
      if (msg.id !== msgId || !msg.tasks) return msg;
      return {
        ...msg,
        tasks: msg.tasks.map(task => {
          if (task.id !== taskId) return task;
          if (approve) {
            return { ...task, verified: true, rejectionReason: undefined };
          } else {
            return { 
              ...task, 
              completed: false, 
              verified: false, 
              rejectionReason: rejectionReasons[taskId] || "No reason provided" 
            };
          }
        })
      };
    }));
    if (!approve) {
      setRejectionReasons(prev => {
        const next = { ...prev };
        delete next[taskId];
        return next;
      });
    }
  };

  const deleteTask = (msgId: string, taskId: number) => {
    setMessages(prev => prev.map(msg => {
      if (msg.id !== msgId || !msg.tasks) return msg;
      return {
        ...msg,
        tasks: msg.tasks.filter(task => task.id !== taskId)
      };
    }));
  };

  const handleAddTask = () => {
    if (!currentTaskInput.trim()) return;
    setTasksToSubmit([...tasksToSubmit, currentTaskInput.trim()]);
    setCurrentTaskInput("");
  };

  const removeTaskFromBuffer = (index: number) => {
    setTasksToSubmit(tasksToSubmit.filter((_, i) => i !== index));
  };

  const handleSendMessage = () => {
    if (!newMessage.trim() && tasksToSubmit.length === 0) return;
    
    const msg: Message = {
      id: `msg_${Date.now()}`,
      sender: currentPersona, 
      text: newMessage,
      type: (tasksToSubmit.length > 0 && currentPersona === "Tutor") ? "request_edit" : "standard",
      tasks: (tasksToSubmit.length > 0 && currentPersona === "Tutor") ? tasksToSubmit.map((t, i) => ({
        id: Date.now() + i,
        text: t,
        completed: false,
        verified: false
      })) : undefined,
      timestamp: new Date().toISOString()
    };
    
    // Auto-reply simulation for Admin if persona switching is fast
    setMessages(prev => [...prev, msg]);
    setNewMessage("");
    setTasksToSubmit([]);
    setIsTaskMode(false);
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent className="sm:max-w-[480px] p-0 flex flex-col bg-[#F9FAFB] border-l border-[#1E3A47]/10">
        <div className="bg-white border-b border-[#1E3A47]/5 shrink-0 overflow-hidden">
          <div className="p-6">
            <SheetHeader className="space-y-1">
               <div className="flex items-center gap-2 mb-2">
                  <Badge variant="outline" className="bg-[#B24531]/5 text-[#B24531] border-[#B24531]/20 font-black uppercase text-[9px] tracking-widest px-2 py-0.5">
                    Audit Log & Discussion
                  </Badge>
                  <div className="w-1 h-1 rounded-full bg-[#1E3A47]/20" />
                  <span className="text-[10px] font-bold text-[#1E3A47]/40 uppercase tracking-widest">Persona: {currentPersona}</span>
               </div>
               <SheetTitle className="text-xl font-black text-[#1E3A47] leading-tight">
                 Collaboration: <span className="italic opacity-60 underline decoration-[#B24531]/30">{courseTitle}</span>
               </SheetTitle>
            </SheetHeader>
          </div>

          {/* Persona Switcher UI */}
          <div className="px-6 pb-4">
             <div className="bg-[#F3F4F6] p-1 rounded-xl flex gap-1 border border-[#1E3A47]/5">
                <button 
                  onClick={() => setCurrentPersona("Tutor")}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all duration-300",
                    currentPersona === "Tutor" ? "bg-[#B24531] text-white shadow-md scale-[1.02]" : "text-[#1E3A47]/40 hover:text-[#1E3A47] hover:bg-white/50"
                  )}
                >
                   <User size={12} strokeWidth={3} /> Tutor Role
                </button>
                <button 
                  onClick={() => setCurrentPersona("Admin")}
                  className={cn(
                    "flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all duration-300",
                    currentPersona === "Admin" ? "bg-[#1E3A47] text-white shadow-md scale-[1.02]" : "text-[#1E3A47]/40 hover:text-[#1E3A47] hover:bg-white/50"
                  )}
                >
                   <ShieldCheck size={12} strokeWidth={3} /> Admin Role
                </button>
             </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar bg-[radial-gradient(#1e3a4710_1px,transparent_1px)] [background-size:20px_20px]">
          <AnimatePresence initial={false}>
            {messages.map((msg) => (
              <motion.div 
                key={msg.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className={cn(
                  "flex flex-col gap-2 max-w-[90%]",
                  msg.sender === "Admin" ? "mr-auto items-start" : "ml-auto items-end"
                )}
              >
                <div className="flex items-center gap-2 px-1">
                   <div className={cn(
                     "w-5 h-5 rounded-md flex items-center justify-center",
                     msg.sender === "Admin" ? "bg-[#1E3A47] text-white" : "bg-[#B24531] text-white"
                   )}>
                      {msg.sender === "Admin" ? <ShieldCheck size={12} /> : <User size={12} />}
                   </div>
                   <span className="text-[10px] font-black uppercase tracking-widest text-[#1E3A47]/40">
                     {msg.sender} · {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                   </span>
                </div>

                <div className={cn(
                  "p-4 rounded-3xl shadow-sm border text-sm leading-relaxed",
                  msg.sender === "Admin" 
                    ? "bg-[#1E3A47] text-white border-[#1E3A47]/10 rounded-tl-none" 
                    : "bg-[#B24531] text-white border-[#B24531]/10 rounded-tr-none shadow-[#B24531]/10"
                )}>
                  {msg.text && <p className="font-bold mb-1">{msg.text}</p>}
                  
                  {msg.type === "request_edit" && msg.tasks && (
                    <div className="mt-4 space-y-3">
                      {msg.tasks.map((task) => (
                        <div 
                          key={task.id}
                          className={cn(
                            "group/task relative p-3 rounded-2xl transition-all border",
                            task.completed 
                              ? "bg-white/10 border-white/20 opacity-80" 
                              : "bg-black/20 border-white/10 shadow-inner"
                          )}
                        >
                          <div className="flex items-start gap-3">
                             <button
                               onClick={() => (currentPersona === "Admin") && toggleTaskCompletion(msg.id, task.id)}
                               className={cn(
                                 "mt-0.5 w-5 h-5 rounded-lg border-2 flex items-center justify-center transition-all shrink-0",
                                 task.completed 
                                   ? "bg-emerald-500 border-emerald-500 text-white" 
                                   : "bg-transparent border-white/20 hover:border-emerald-500",
                                 currentPersona !== "Admin" && "cursor-default pointer-events-none opacity-60"
                               )}
                             >
                               {task.completed && <CheckCircle2 size={12} strokeWidth={3} />}
                             </button>

                             <div className="flex-1 min-w-0">
                                <p className={cn(
                                  "text-[13px] font-black italic tracking-tight leading-tight",
                                  task.completed ? "line-through text-white/40" : "text-white"
                                )}>
                                  {task.text}
                                </p>

                                <div className="flex items-center gap-2 mt-2">
                                  <span className={cn(
                                    "text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded-md border",
                                    task.verified 
                                      ? "bg-emerald-500 text-white border-emerald-600"
                                      : (task.completed ? "bg-blue-500 text-white border-blue-600" : "bg-white/10 text-white/60 border-white/5")
                                  )}>
                                    {task.verified ? "Verified" : (task.completed ? "Done" : "Pending")}
                                  </span>
                                   {task.completed && !task.verified && currentPersona === "Tutor" && (
                                    <motion.div 
                                      initial={{ opacity: 0, x: -5 }} animate={{ opacity: 1, x: 0 }}
                                      className="flex items-center gap-1.5 ml-auto"
                                    >
                                       <span className="text-[9px] font-black text-white/40 uppercase tracking-tight mr-1">Verify Fix?</span>
                                       <button 
                                          onClick={() => handleTaskVerification(msg.id, task.id, true)}
                                          className="p-1 rounded-md bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-white transition-colors"
                                       >
                                          <CheckCircle2 size={14} />
                                       </button>
                                       <button 
                                          onClick={() => handleTaskVerification(msg.id, task.id, false)}
                                          className="p-1 rounded-md bg-rose-500/20 hover:bg-rose-500 text-rose-400 hover:text-white transition-colors"
                                       >
                                          <XCircle size={14} />
                                       </button>
                                    </motion.div>
                                   )}

                                   {currentPersona === "Tutor" && (
                                     <button 
                                       onClick={() => deleteTask(msg.id, task.id)}
                                       className="ml-auto p-1 rounded-md hover:bg-rose-500/10 text-white/20 hover:text-rose-500 transition-all opacity-0 group-hover/task:opacity-100"
                                       title="Delete Task"
                                     >
                                        <Trash2 size={14} />
                                     </button>
                                   )}
                                </div>

                                {task.rejectionReason && !task.completed && (
                                  <motion.div 
                                    initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                                    className="mt-3 pl-3 border-l-2 border-rose-500 space-y-1 overflow-hidden"
                                  >
                                     <div className="flex items-center gap-1.5 text-[10px] font-black text-rose-400 uppercase">
                                       <AlertCircle size={10} /> Tutor Rejection Reason
                                     </div>
                                     <p className="text-[12px] font-bold text-rose-100 leading-snug">
                                       "{task.rejectionReason}"
                                     </p>
                                  </motion.div>
                                )}
                             </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <div className="p-6 bg-white border-t border-[#1E3A47]/10 flex flex-col gap-4">
           <div className="flex border-b border-[#1E3A47]/5">
            <button 
              onClick={() => setIsTaskMode(false)}
              className={cn(
                "px-4 py-2 text-[10px] font-black uppercase tracking-widest transition-all",
                !isTaskMode ? "text-[#B24531] border-b-2 border-[#B24531]" : "text-[#1E3A47]/40 hover:text-[#1E3A47]"
              )}
            >
              Standard Message
            </button>
            {currentPersona === "Tutor" && (
              <button 
                onClick={() => setIsTaskMode(true)}
                className={cn(
                  "px-4 py-2 text-[10px] font-black uppercase tracking-widest transition-all",
                  isTaskMode ? "text-[#B24531] border-b-2 border-[#B24531]" : "text-[#1E3A47]/40 hover:text-[#1E3A47]"
                )}
              >
                Audit Tasks
              </button>
            )}
          </div>

          <div className="space-y-4">
            {isTaskMode && (
              <div className="space-y-3 p-3 bg-[#F8FAFB] rounded-2xl border border-[#1E3A47]/5">
                <div className="flex gap-2">
                  <input 
                    value={currentTaskInput}
                    onChange={(e) => setCurrentTaskInput(e.target.value)}
                    placeholder="Enter task detail..."
                    className="flex-1 bg-white border border-[#1E3A47]/10 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-[#B24531]"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddTask();
                      }
                    }}
                  />
                  <Button 
                    onClick={handleAddTask}
                    className="bg-[#1E3A47] text-white font-black uppercase text-[9px] rounded-xl px-4"
                  >
                    Add
                  </Button>
                </div>
                
                {tasksToSubmit.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    {tasksToSubmit.map((t, i) => (
                      <div key={i} className="flex items-center gap-1.5 bg-white border border-[#1E3A47]/5 px-2 py-1 rounded-lg">
                        <span className="text-[10px] font-bold text-[#1E3A47]">{t}</span>
                        <button onClick={() => removeTaskFromBuffer(i)} className="text-[#B24531] font-bold">×</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="relative">
              <Textarea 
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={isTaskMode ? "Add a message context (optional)..." : "Type your message..."} 
                className="min-h-[100px] rounded-2xl border-[#1E3A47]/5 bg-[#F8FAFB] focus:ring-0 focus:border-[#1E3A47]/20 font-bold text-sm resize-none pr-12 pb-4 shadow-inner"
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
              />
              <button 
                onClick={handleSendMessage}
                className="absolute bottom-4 right-4 p-2.5 rounded-2xl bg-[#1E3A47] text-white hover:bg-[#B24531] transition-all shadow-lg"
              >
                <Send size={18} />
              </button>
            </div>
          </div>
        </div>
      </SheetContent>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(30, 58, 71, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(30, 58, 71, 0.2);
        }
      `}</style>
    </Sheet>
  );
};
