import { useState, useMemo } from "react";
import { cn } from "./utils/cn";
import { AnimatePresence, motion } from "framer-motion";
import { PlayCircle, FileQuestion, ChevronDown } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

interface StudentSidebarProps {
  modules: any[];
  activeSubModuleId: string | null;
  setActiveSubModuleId: (id: string) => void;
}

export function StudentSidebar({ 
  modules, 
  activeSubModuleId, 
  setActiveSubModuleId 
}: StudentSidebarProps) {
  const [collapsedModuleIds, setCollapsedModuleIds] = useState<Set<string>>(new Set());

  const toggleModule = (moduleId: string) => {
    setCollapsedModuleIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(moduleId)) newSet.delete(moduleId);
      else newSet.add(moduleId);
      return newSet;
    });
  };

  const totalSubModules = useMemo(() => modules.flatMap(m => m.subModules).length, [modules]);
  const activeIndex = useMemo(() => {
    const allSubs = modules.flatMap(m => m.subModules);
    return allSubs.findIndex(s => s.id === activeSubModuleId);
  }, [modules, activeSubModuleId]);

  const progress = totalSubModules > 0 ? Math.round(((activeIndex + 1) / totalSubModules) * 100) : 0;

  return (
    <div className="h-full flex flex-col overflow-hidden relative bg-black border-r border-[#4a4845]/60 w-full font-sans">
      <div className="p-6 pb-2">
        <h2 className="text-sm text-[#f8f1e6] uppercase tracking-wider font-black mb-2">Course Content</h2>
      </div>
      
      <div className="px-6 py-4 border-b border-white/5 space-y-2">
         <div className="flex justify-between items-center text-[10px] text-[#f8f1e6] font-black uppercase tracking-widest">
            <span>Course Progress</span>
            <span>{progress}%</span>
         </div>
         <div className="h-1 bg-white/10 rounded-full overflow-hidden">
            <div 
              className="h-full bg-[#bf2f1f] transition-all duration-700 ease-out" 
              style={{ width: `${progress}%` }}
            />
         </div>
      </div>
      
      <ScrollArea className="flex-1">
          <div className="py-4 space-y-6">
            {modules.map((module) => (
              <div key={module.id} className="px-4">
                <div className="group space-y-3">
                  <button 
                    onClick={() => toggleModule(module.id)}
                    className="flex items-center gap-1 w-full text-left"
                  >
                    <div className="w-5 flex shrink-0 items-center justify-center">
                      <ChevronDown className={cn(
                        "w-3 h-3 text-white/20 transition-transform duration-300",
                        collapsedModuleIds.has(module.id) ? "-rotate-90" : "rotate-0"
                      )} />
                    </div>
                    <h3 className="text-[10px] font-black uppercase tracking-[0.15em] text-white/40 truncate">
                      {module.title}
                    </h3>
                  </button>

                  <AnimatePresence initial={false}>
                    {!collapsedModuleIds.has(module.id) && (
                      <motion.div 
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.3, ease: "easeInOut" }}
                        className="space-y-1 overflow-hidden"
                      >
                        {module.subModules.map((sub: any) => (
                          <button 
                            key={sub.id} 
                            className={cn(
                              "w-full flex items-center gap-3 px-3 py-3.5 rounded-2xl text-[13px] font-bold text-left transition-all",
                              activeSubModuleId === sub.id 
                                ? "bg-[#bf2f1f] text-white shadow-xl" 
                                : "text-white/60 hover:text-white hover:bg-white/5"
                            )}
                            onClick={() => setActiveSubModuleId(sub.id)}
                          >
                            {sub.isModuleQuiz ? (
                              <FileQuestion className={cn(
                                "w-4 h-4 shrink-0", 
                                activeSubModuleId === sub.id ? "text-white" : "text-[#B24531]"
                              )} />
                            ) : (
                              <PlayCircle className={cn(
                                "w-4 h-4 shrink-0", 
                                activeSubModuleId === sub.id ? "text-white" : "text-white/40"
                              )} />
                            )}
                            <span className="truncate flex-1">{sub.title}</span>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            ))}
          </div>
      </ScrollArea>
    </div>
  );
}
