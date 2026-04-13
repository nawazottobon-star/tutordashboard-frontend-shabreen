import React, { useState, useMemo } from 'react';
import type { Module } from './types';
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
  Trash2,
  MapPin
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
import { apiRequest } from "@/lib/queryClient";
import { getAuthHeaders } from "@/utils/session";
import { useQuery } from "@tanstack/react-query";
import { io, type Socket } from "socket.io-client";
import { API_BASE_URL } from "@/lib/api";



// Types derived from the user's requirement
interface Task {
  id: number | string;
  text: string;
  location?: string;
  completed: boolean;
  verified: boolean;
  deleted?: boolean;
  rejectionReason?: string;
}

interface Message {
  id: string;
  senderRole: "Tutor" | "Admin";
  sender?: {
    fullName: string;
    role: string;
  };
  text: string;
  type: "standard" | "request_edit";
  tasks?: Task[];
  createdAt: string;
}


interface AuditLogSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  courseTitle: string;
  modules?: Module[];
  currentPersona: "Tutor" | "Admin";
  submissionId: string;
}


export const AuditLogSidebar: React.FC<AuditLogSidebarProps> = ({ 
  isOpen, 
  onClose, 
  courseTitle, 
  modules = [], 
  currentPersona,
  submissionId 
}) => {
  const messagesEndRef = React.useRef<HTMLDivElement>(null);
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const [showNewMessagesBadge, setShowNewMessagesBadge] = useState(false);
  const [deletingTaskId, setDeletingTaskId] = useState<string | number | null>(null);

  // Fetch history on mount
  React.useEffect(() => {
    if (isOpen && submissionId) {
      loadHistory();
    }
  }, [isOpen, submissionId]);

  // Real-time WebSocket integration
  React.useEffect(() => {
    if (!isOpen || !submissionId) return;

    const headers = getAuthHeaders();
    const token = headers.get("Authorization")?.split(" ")[1];
    
    if (!token) return;

    const socket: Socket = io(API_BASE_URL, {
      auth: { token },
    });

    socket.on("connect", () => {
      console.log(`[AuditLog] Connected. Joining room: audit:${submissionId}`);
      socket.emit("join_audit", submissionId);
    });

    socket.on("audit_update", () => {
      console.log(`[AuditLog] Received update signal for ${submissionId}. Refreshing...`);
      loadHistory();
    });

    return () => {
      console.log(`[AuditLog] Leaving room: audit:${submissionId}`);
      socket.emit("leave_audit", submissionId);
      socket.disconnect();
    };
  }, [isOpen, submissionId]);

  // Auto-scroll to bottom only when appropriate
  React.useEffect(() => {
    if (messages.length === 0) return;
    
    const lastMessage = messages[messages.length - 1];
    const sentByMe = lastMessage.senderRole === currentPersona;
    
    if (sentByMe || isAtBottom) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
      setShowNewMessagesBadge(false);
    } else {
      setShowNewMessagesBadge(true);
    }
  }, [messages, currentPersona]);

  const handleScroll = () => {
    if (!containerRef.current) return;
    
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    // Check if we are within 100px of the bottom
    const atBottom = scrollHeight - scrollTop - clientHeight < 100;
    
    setIsAtBottom(atBottom);
    if (atBottom) {
      setShowNewMessagesBadge(false);
    }
  };

  const loadHistory = async () => {

    try {
      setIsLoadingHistory(true);
      const res = await apiRequest("GET", `/api/audit-log/${submissionId}`, undefined, {
        headers: getAuthHeaders()
      });
      const data = await res.json();
      setMessages(data.history || []);
    } catch (error) {
      console.error("Failed to load audit history:", error);
    } finally {
      setIsLoadingHistory(false);
    }
  };

  const [newMessage, setNewMessage] = useState("");
  const [isTaskMode, setIsTaskMode] = useState(false);
  const [tasksToSubmit, setTasksToSubmit] = useState<{ text: string; location: string }[]>([]);
  const [currentTaskInput, setCurrentTaskInput] = useState("");
  const [selectedLocation, setSelectedLocation] = useState("");
  const [rejectionReasons, setRejectionReasons] = useState<Record<string | number, string>>({});
  const [rejectingTaskId, setRejectingTaskId] = useState<string | number | null>(null);
  const [currentRejectionText, setCurrentRejectionText] = useState("");

  // Flatten modules → topics into a selectable list
  const locationOptions = useMemo(() => {
    const options: { value: string; label: string; indent: boolean }[] = [];
    modules.forEach((mod, modIdx) => {
      const modLabel = `Module ${modIdx + 1}: ${mod.title}`;
      options.push({ value: modLabel, label: modLabel, indent: false });
      mod.subModules.forEach((sub, subIdx) => {
        const subLabel = `${modLabel} > ${sub.title}`;
        options.push({ value: subLabel, label: `Topic ${subIdx + 1}: ${sub.title}`, indent: true });
      });
    });
    return options;
  }, [modules]);

  // 2. Logic: Task Completion (Admin Action)
  const toggleTaskCompletion = async (msgId: string, taskId: string | number) => {
    try {
      const msg = messages.find(m => m.id === msgId);
      const task = msg?.tasks?.find(t => t.id === taskId);
      if (!task) return;

      const newCompletedState = !task.completed;

      // Optimistic update
      setMessages(prev => prev.map(m => {
        if (m.id !== msgId || !m.tasks) return m;
        return {
          ...m,
          tasks: m.tasks.map(t => t.id === taskId ? { ...t, completed: newCompletedState, verified: false } : t)
        };
      }));

      await apiRequest("PATCH", `/api/audit-log/message/${msgId}/task/${taskId}`, 
        { completed: newCompletedState, verified: false },
        { headers: getAuthHeaders() }
      );
      
      loadHistory();
    } catch (error) {
       console.error("Failed to update task completion:", error);
       loadHistory(); // Rollback on error
    }
  };

  // 3. Logic: Task Verification (Tutor Action)
  const handleTaskVerification = async (msgId: string, taskId: string | number, approve: boolean, reason?: string) => {
    try {
       // Optimistic update
       setMessages(prev => prev.map(msg => {
         if (msg.id !== msgId || !msg.tasks) return msg;
         return {
           ...msg,
           tasks: msg.tasks.map(task => {
             if (task.id === taskId) {
               return { 
                 ...task, 
                 completed: approve, 
                 verified: approve, 
                 rejectionReason: approve ? undefined : (reason || "No reason provided") 
               };
             }
             return task;
           })
         };
       }));

       await apiRequest("PATCH", `/api/audit-log/message/${msgId}/task/${taskId}`, 
         { 
           verified: approve, 
           completed: approve,
           rejectionReason: approve ? null : (reason || "No reason provided") 
         },
         { headers: getAuthHeaders() }
       );

       if (!approve) {
         setRejectingTaskId(null);
         setCurrentRejectionText("");
         setRejectionReasons(prev => {
           const next = { ...prev };
           delete next[taskId];
           return next;
         });
       }
       
       loadHistory();
    } catch (error) {
       console.error("Failed to verify task:", error);
       loadHistory();
    }
  };


  const deleteTask = async (msgId: string, taskId: string | number) => {
    try {
      // 1. Optimistic update
      setMessages(prev => prev.map(msg => {
        if (msg.id !== msgId || !msg.tasks) return msg;
        return {
          ...msg,
          tasks: msg.tasks.map(task => 
            String(task.id) === String(taskId) ? { ...task, deleted: true } : task
          )
        };
      }));

      // 2. Persist to server
      await apiRequest("DELETE", `/api/audit-log/${submissionId}/message/${msgId}/task/${taskId}`, undefined, {
        headers: getAuthHeaders()
      });
      
      setDeletingTaskId(null);
      loadHistory();
    } catch (error) {
      console.error("Failed to delete task:", error);
      alert("Failed to delete task. It may have already been deleted or there is a connection issue.");
      loadHistory(); // Revert on failure
    }
  };

  const handleRejectionTrigger = (taskId: string | number) => {
    setRejectingTaskId(taskId);
    setCurrentRejectionText("");
  };

  const confirmRejection = (msgId: string, taskId: string | number) => {
    if (!currentRejectionText.trim()) return;
    const reason = currentRejectionText.trim();
    setRejectionReasons(prev => ({ ...prev, [taskId]: reason }));
    handleTaskVerification(msgId, taskId, false, reason);
  };

  const handleAddTask = () => {
    if (!currentTaskInput.trim()) return;
    setTasksToSubmit(prev => [...prev, { text: currentTaskInput.trim(), location: selectedLocation }]);
    setCurrentTaskInput("");
    // We don't reset location because user might want to add multiple tasks for the same टॉपिक
  };

  const removeTaskFromBuffer = (index: number) => {
    setTasksToSubmit(tasksToSubmit.filter((_, i) => i !== index));
  };

  const handleSendMessage = async () => {
    if ((!newMessage.trim() && tasksToSubmit.length === 0) || isSending) return;
    
    try {
      setIsSending(true);
      const payload = {
        text: newMessage,
        type: (tasksToSubmit.length > 0 && currentPersona === "Tutor") ? "request_edit" : "standard",
        tasks: (tasksToSubmit.length > 0 && currentPersona === "Tutor") ? tasksToSubmit.map((t, i) => ({
          id: `${Date.now()}-${i}`,
          text: t.text,
          location: t.location || undefined,
          completed: false,
          verified: false
        })) : undefined
      };

      await apiRequest("POST", `/api/audit-log/${submissionId}`, payload, {
        headers: getAuthHeaders()
      });
      
      setNewMessage("");
      setTasksToSubmit([]);
      setIsTaskMode(false);
      loadHistory();
    } catch (error: any) {
      console.error("Failed to send message:", error);
      alert(error.message || "Failed to send message. Please check your connection.");
    } finally {
      setIsSending(false);
    }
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
               </div>
               <SheetTitle className="text-xl font-black text-[#1E3A47] leading-tight">
                 Collaboration: <span className="italic opacity-60 underline decoration-[#B24531]/30">{courseTitle}</span>
               </SheetTitle>
            </SheetHeader>
          </div>


        </div>

        <div 
          ref={containerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar bg-[radial-gradient(#1e3a4710_1px,transparent_1px)] [background-size:20px_20px] relative"
        >
          <AnimatePresence initial={false}>
            {messages.map((msg) => {
              // Hide empty messages (no text and no tasks)
              const visibleTasks = (msg.tasks || []).filter(t => !t.deleted);
              const hasTasks = visibleTasks.length > 0;
              if (!msg.text && !hasTasks) return null;

              return (
                <motion.div 
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={cn(
                    "flex flex-col gap-2 max-w-[90%]",
                    msg.senderRole === currentPersona ? "ml-auto items-end" : "mr-auto items-start"
                  )}
                >
                <div className={cn(
                  "flex items-center gap-2 px-1",
                  msg.senderRole === currentPersona ? "flex-row-reverse" : "flex-row"
                )}>
                   <div className={cn(
                     "w-5 h-5 rounded-md flex items-center justify-center",
                     msg.senderRole === "Admin" ? "bg-[#1E3A47] text-white" : "bg-[#B24531] text-white"
                   )}>
                      {msg.senderRole === "Admin" ? <ShieldCheck size={12} /> : <User size={12} />}
                   </div>
                   <span className="text-[10px] font-black uppercase tracking-widest text-[#1E3A47]/40">
                     {msg.sender?.fullName || msg.senderRole} · {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                   </span>
                </div>

                <div className={cn(
                  "p-4 rounded-3xl shadow-sm border text-sm leading-relaxed",
                  msg.senderRole === "Admin" ? "bg-[#1E3A47] text-white border-[#1E3A47]/10" : "bg-[#B24531] text-white border-[#B24531]/10 shadow-[#B24531]/10",
                  msg.senderRole === currentPersona ? "rounded-tr-none" : "rounded-tl-none"
                )}>

                  {msg.text && <p className="font-bold mb-1">{msg.text}</p>}
                  
                  {msg.type === "request_edit" && msg.tasks && visibleTasks.length > 0 && (
                    <div className="mt-4 space-y-3">
                      {visibleTasks.map((task) => (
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
                               onClick={() => (currentPersona === "Admin" && !task.verified) && toggleTaskCompletion(msg.id, task.id)}
                               className={cn(
                                 "mt-0.5 w-5 h-5 rounded-lg border-2 flex items-center justify-center transition-all shrink-0",
                                 task.completed 
                                   ? "bg-emerald-500 border-emerald-500 text-white" 
                                   : "bg-transparent border-white/20 hover:border-emerald-500",
                                 (currentPersona !== "Admin" || task.verified) && "cursor-default opacity-60 pointer-events-none"
                               )}
                             >
                               {task.completed && <CheckCircle2 size={12} strokeWidth={3} />}
                             </button>

                             <div className="flex-1 min-w-0">
                                 {task.location && (
                                   <div className="flex items-center gap-1 mb-1">
                                     <MapPin size={10} className="text-amber-400 shrink-0" />
                                     <span className="text-[9px] font-black uppercase tracking-widest text-amber-400/90 truncate">
                                       {task.location}
                                     </span>
                                   </div>
                                 )}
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
                                          onClick={() => handleRejectionTrigger(task.id)}
                                          className={cn(
                                            "p-1 rounded-md transition-colors",
                                            rejectingTaskId === task.id 
                                             ? "bg-rose-500 text-white" 
                                             : "bg-rose-500/20 hover:bg-rose-500 text-rose-400 hover:text-white"
                                          )}
                                       >
                                          <XCircle size={14} />
                                       </button>
                                    </motion.div>
                                   )}

                                   {currentPersona === "Tutor" && (
                                     <div className="flex items-center gap-1 ml-auto">
                                       <AnimatePresence mode="wait">
                                         {deletingTaskId === task.id ? (
                                           <motion.div 
                                             key="confirm"
                                             initial={{ opacity: 0, scale: 0.95 }}
                                             animate={{ opacity: 1, scale: 1 }}
                                             exit={{ opacity: 0, scale: 0.95 }}
                                             className="flex items-center gap-2 bg-rose-500 rounded-lg px-2 py-1"
                                           >
                                              <span className="text-[8px] font-black text-white uppercase">Sure?</span>
                                              <button 
                                                onClick={() => deleteTask(msg.id, task.id)}
                                                className="text-[9px] font-black text-white hover:underline uppercase"
                                              >
                                                Yes
                                              </button>
                                              <button 
                                                onClick={() => setDeletingTaskId(null)}
                                                className="text-[9px] font-black text-white/60 hover:text-white uppercase"
                                              >
                                                No
                                              </button>
                                           </motion.div>
                                         ) : (
                                           <motion.button 
                                             key="delete"
                                             initial={{ opacity: 0 }}
                                             animate={{ opacity: 1 }}
                                             exit={{ opacity: 0 }}
                                             onClick={() => setDeletingTaskId(task.id)}
                                             className="p-1 rounded-md hover:bg-rose-500/20 text-white/20 hover:text-rose-500 transition-all opacity-0 group-hover/task:opacity-100"
                                             title="Delete Task"
                                           >
                                              <Trash2 size={14} />
                                           </motion.button>
                                         )}
                                       </AnimatePresence>
                                     </div>
                                   )}
                                </div>

                                 {/* Rejection Input UI */}
                                 <AnimatePresence>
                                   {rejectingTaskId === task.id && (
                                     <motion.div 
                                       initial={{ height: 0, opacity: 0 }}
                                       animate={{ height: "auto", opacity: 1 }}
                                       exit={{ height: 0, opacity: 0 }}
                                       className="mt-3 space-y-2 overflow-hidden"
                                     >
                                       <div className="text-[10px] font-black text-rose-400 uppercase tracking-tight flex items-center gap-1">
                                         <AlertCircle size={10} /> State the reason for rejection:
                                       </div>
                                       <div className="flex gap-2">
                                          <input 
                                            autoFocus
                                            value={currentRejectionText}
                                            onChange={(e) => setCurrentRejectionText(e.target.value)}
                                            placeholder="What still needs fixing?"
                                            className="flex-1 bg-[#1E3A47]/10 border border-rose-500/30 rounded-xl px-3 py-1.5 text-xs font-bold text-[#1E3A47] placeholder:text-[#1E3A47]/20 focus:outline-none focus:border-rose-500"
                                            onKeyDown={(e) => {
                                              if (e.key === "Enter") confirmRejection(msg.id, task.id);
                                              if (e.key === "Escape") setRejectingTaskId(null);
                                            }}
                                          />
                                          <Button 
                                            size="sm"
                                            onClick={() => confirmRejection(msg.id, task.id)}
                                            className="bg-rose-600 hover:bg-rose-500 text-white font-black uppercase text-[9px] rounded-xl h-8"
                                          >
                                            Confirm
                                          </Button>
                                       </div>
                                     </motion.div>
                                   )}
                                 </AnimatePresence>

                                {task.rejectionReason && !task.completed && (
                                  <motion.div 
                                    initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                                    className="mt-3 pl-3 border-l-2 border-rose-500 space-y-1 overflow-hidden"
                                  >
                                     <div className="flex items-center gap-1.5 text-[10px] font-black text-rose-400 uppercase">
                                       <AlertCircle size={10} /> Tutor Rejection Reason
                                     </div>
                                     <p className="text-[12px] font-bold text-white leading-snug">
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
              );
            })}
          </AnimatePresence>
          <div ref={messagesEndRef} />
        </div>

        <div className="p-6 bg-white border-t border-[#1E3A47]/10 flex flex-col gap-4 relative">
          {/* New Message Indicator */}
          <AnimatePresence>
            {showNewMessagesBadge && (
              <motion.button
                initial={{ opacity: 0, y: 10, x: "-50%" }}
                animate={{ opacity: 1, y: 0, x: "-50%" }}
                exit={{ opacity: 0, y: 10, x: "-50%" }}
                onClick={() => {
                  messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
                  setShowNewMessagesBadge(false);
                }}
                className="absolute -top-12 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 bg-[#B24531] text-white text-[10px] font-black uppercase tracking-widest rounded-full shadow-lg hover:bg-[#1E3A47] transition-all z-50 whitespace-nowrap"
              >
                <ChevronRight className="rotate-90" size={12} />
                New Messages Below
              </motion.button>
            )}
          </AnimatePresence>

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
                {/* Location Selector */}
                {locationOptions.length > 0 && (
                  <div className="space-y-1">
                    <label className="text-[9px] font-black uppercase tracking-widest text-[#1E3A47]/40 flex items-center gap-1">
                      <MapPin size={10} /> Where is the issue?
                    </label>
                    <select
                      value={selectedLocation}
                      onChange={(e) => setSelectedLocation(e.target.value)}
                      className="w-full bg-white border border-[#1E3A47]/10 rounded-xl px-3 py-2 text-xs font-bold focus:outline-none focus:border-[#B24531] appearance-none cursor-pointer text-[#1E3A47]"
                    >
                      <option value="">General (No specific topic)</option>
                      {locationOptions.map((opt) => (
                        <option key={opt.value} value={opt.value} style={{ paddingLeft: opt.indent ? 20 : 0 }}>
                          {opt.indent ? `  ↳ ${opt.label}` : opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Task Input */}
                <div className="flex gap-2">
                  <input 
                    value={currentTaskInput}
                    onChange={(e) => setCurrentTaskInput(e.target.value)}
                    placeholder="Describe the issue..."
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
                
                {/* Buffered Tasks Preview */}
                {tasksToSubmit.length > 0 && (
                  <div className="space-y-1.5 pt-2">
                    {tasksToSubmit.map((t, i) => (
                      <div key={i} className="flex items-start gap-1.5 bg-white border border-[#1E3A47]/5 px-2.5 py-1.5 rounded-lg">
                        <div className="flex-1 min-w-0">
                          {t.location && (
                            <div className="flex items-center gap-1 mb-0.5">
                              <MapPin size={9} className="text-[#B24531] shrink-0" />
                              <span className="text-[9px] font-black text-[#B24531] uppercase tracking-wider truncate">{t.location}</span>
                            </div>
                          )}
                          <span className="text-[10px] font-bold text-[#1E3A47] leading-tight">{t.text}</span>
                        </div>
                        <button onClick={() => removeTaskFromBuffer(i)} className="text-[#B24531] font-bold text-sm shrink-0 mt-0.5">×</button>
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
                disabled={isSending}
                onClick={handleSendMessage}
                className={cn(
                  "absolute bottom-4 right-4 p-2.5 rounded-2xl transition-all shadow-lg",
                  isSending ? "bg-[#1E3A47]/40 cursor-not-allowed" : "bg-[#1E3A47] text-white hover:bg-[#B24531]"
                )}
              >
                <Send size={18} className={isSending ? "animate-pulse" : ""} />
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
