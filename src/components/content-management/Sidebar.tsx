import { useState } from "react";
import { Module, SubModule } from "./types";
import { cn } from "@/lib/utils";
import { Reorder, AnimatePresence, motion } from "framer-motion";
import { Plus, Trash2, Edit2, PlayCircle, FileQuestion, GripVertical, Check, X, ChevronDown, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function Sidebar({ 
  modules, 
  complexity,
  expectedModuleCount,
  activeSubModuleId, 
  setActiveSubModuleId,
  addModule,
  deleteModule,
  addSubModule,
  deleteSubModule,
  reorderSubModules,
  updateTitle,
  setModules,
  viewMode = "edit"
}: any) {
  const isEdit = viewMode === "edit";
  const [editingModuleId, setEditingModuleId] = useState<string | null>(null);
  const [tempModuleTitle, setTempModuleTitle] = useState("");
  const [editingSubModuleId, setEditingSubModuleId] = useState<string | null>(null);
  const [tempSubModuleTitle, setTempSubModuleTitle] = useState("");
  const [collapsedModuleIds, setCollapsedModuleIds] = useState<Set<string>>(new Set());

  const toggleModule = (moduleId: string) => {
    setCollapsedModuleIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(moduleId)) newSet.delete(moduleId);
      else newSet.add(moduleId);
      return newSet;
    });
  };

  const startEditingModule = (module: Module) => { setEditingModuleId(module.id); setTempModuleTitle(module.title); };
  const cancelEditingModule = () => { setEditingModuleId(null); setTempModuleTitle(""); };
  const confirmEditingModule = (id: string) => { updateTitle(id, tempModuleTitle, true); setEditingModuleId(null); };

  const startEditingSubModule = (sub: SubModule) => { setEditingSubModuleId(sub.id); setTempSubModuleTitle(sub.title); };
  const cancelEditingSubModule = () => { setEditingSubModuleId(null); setTempSubModuleTitle(""); };
  const confirmEditingSubModule = (id: string) => { updateTitle(id, tempSubModuleTitle, false); setEditingSubModuleId(null); };

  return (
    <div className={cn(
      "h-full flex flex-col overflow-hidden relative transition-colors duration-300 w-full border-r",
      isEdit ? "bg-[#111111] border-[#1E3A47]/20" : "bg-black border-[#4a4845]/60"
    )}>
      <div className="p-6 pb-2">
        <h2 className={cn(
          "font-black tracking-tight mb-2",
          isEdit ? "text-xl text-white" : "text-sm text-[#f8f1e6] uppercase tracking-wider"
        )}>Course Content</h2>
      </div>
      
      {/* Prominent Expected Modules Section - Only in Edit Mode */}
      {isEdit ? (
        <div className="px-6 py-6 border-b border-white/5 space-y-4">
           <div className="flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/30">Course Progress</span>
              <Badge className="bg-[#B24531] text-white text-[9px] font-black px-2 py-0.5 rounded border-0">
                 TARGET: {expectedModuleCount}
              </Badge>
           </div>
           <div className="space-y-2">
              <div className="flex items-center justify-between text-[11px] font-bold">
                 <span className="text-white/60">Modules Created</span>
                 <span className="text-white">{modules.length} / {expectedModuleCount}</span>
              </div>
              <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                 <div 
                   className="h-full bg-[#B24531] transition-all duration-500" 
                   style={{ width: `${Math.min(100, (modules.length / expectedModuleCount) * 100)}%` }}
                 />
              </div>
           </div>
        </div>
      ) : (
        <div className="px-6 py-4 border-b border-white/5 space-y-2">
           <div className="flex justify-between items-center text-xs text-[#f8f1e6] font-bold">
              <span>Progress</span>
              <span>{Math.round((modules.length / expectedModuleCount) * 100)}%</span>
           </div>
           <div className="h-1 bg-white/10 rounded-full overflow-hidden">
              <div 
                className="h-full bg-[#bf2f1f] transition-all duration-500" 
                style={{ width: `${Math.min(100, (modules.length / expectedModuleCount) * 100)}%` }}
              />
           </div>
        </div>
      )}
      
      <ScrollArea className="flex-1">
          <Reorder.Group axis="y" values={modules} onReorder={(vals) => isEdit && setModules(vals)} className="py-4 space-y-6">
            {modules.map((module: Module) => (
              <Reorder.Item 
                key={module.id} 
                value={module} 
                layout
                drag={isEdit ? "y" : false}
                whileDrag={{ 
                  backgroundColor: "rgba(255, 255, 255, 0.03)",
                  boxShadow: "0 20px 50px rgba(0,0,0,0.6)",
                  zIndex: 40
                }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className="px-4 touch-none select-none"
              >
                <div className="group space-y-3">
                  {/* Module Header - All Caps */}
                  <div className="flex items-center justify-between px-2 min-h-[24px]">
                    {editingModuleId === module.id && isEdit ? (
                      <div className="flex items-center gap-2 flex-1">
                        <input 
                          value={tempModuleTitle}
                          onChange={(e) => setTempModuleTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") confirmEditingModule(module.id);
                            if (e.key === "Escape") cancelEditingModule();
                          }}
                          autoFocus
                          className="bg-transparent text-[10px] font-black uppercase tracking-[0.15em] text-[#B24531] focus:outline-none w-full border-b border-[#B24531]/30 pb-0.5"
                        />
                      </div>
                    ) : (
                      <div className="flex items-center justify-between w-full group/mod">
                        <button 
                          onClick={() => toggleModule(module.id)}
                          className="flex items-center gap-1 flex-1 text-left min-w-0"
                        >
                          <div className="w-5 flex shrink-0 items-center justify-center">
                            <ChevronDown className={cn(
                              "w-3 h-3 text-white/20 transition-transform duration-300",
                              collapsedModuleIds.has(module.id) ? "-rotate-90" : "rotate-0"
                            )} />
                          </div>
                          <h3 className="text-[10px] font-black uppercase tracking-[0.15em] text-white/40 truncate">{module.title}</h3>
                        </button>
                        {isEdit && (
                          <div className="flex gap-1 opacity-0 group-hover/mod:opacity-100 transition-opacity">
                            <button onClick={() => startEditingModule(module)} className="text-white/20 hover:text-white/60 p-1">
                               <Edit2 className="w-2.5 h-2.5" />
                            </button>
                            <button onClick={() => deleteModule(module.id)} className="text-white/20 hover:text-red-400 p-1">
                               <Trash2 className="w-2.5 h-2.5" />
                            </button>
                            <div className="flex bg-white/10 rounded-md p-0.5 ml-1">
                              <button onClick={() => addSubModule(module.id, "learning")} className="p-1 hover:bg-white/10 text-white rounded transition-colors" title="Add Learning Module">
                                <Plus className="w-2.5 h-2.5" />
                              </button>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <button className="p-1 hover:bg-white/10 text-white rounded transition-colors flex items-center gap-0.5" title="Add Quiz Options">
                                    <FileQuestion className="w-2.5 h-2.5" />
                                    <ChevronDown className="w-2 h-2 opacity-50" />
                                  </button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-48 bg-[#1E1E1E] border-white/10 text-white p-1 rounded-xl">
                                  <DropdownMenuItem 
                                    onClick={() => addSubModule(module.id, "quiz", false)}
                                    className="flex items-center gap-2 p-2 focus:bg-white/10 cursor-pointer rounded-lg"
                                  >
                                    <div className="w-2 h-2 rounded-full bg-[#A855F7]" />
                                    <span className="text-[11px] font-bold">Add Lesson Quiz</span>
                                  </DropdownMenuItem>
                                  
                                  {!module.subModules.some(s => s.isModuleQuiz) && (
                                    <DropdownMenuItem 
                                      onClick={() => addSubModule(module.id, "quiz", true)}
                                      className="flex items-center gap-2 p-2 focus:bg-white/10 cursor-pointer rounded-lg text-rose-400"
                                    >
                                      <div className="w-2 h-2 rounded-full bg-[#B24531]" />
                                      <span className="text-[11px] font-bold">Add Final Assessment</span>
                                    </DropdownMenuItem>
                                  )}
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                            <GripVertical className="w-3 h-3 text-white/20 cursor-grab active:cursor-grabbing shrink-0" />
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                        <AnimatePresence initial={false}>
                          {!collapsedModuleIds.has(module.id) && (
                            <motion.div 
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: "auto", opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{ duration: 0.3, ease: "easeInOut" }}
                              className="space-y-1 overflow-hidden"
                            >
                              {(() => {
                                const draggableSubs = module.subModules.filter(s => !s.isModuleQuiz);
                                const finalAssessment = module.subModules.find(s => s.isModuleQuiz);

                                return (
                                  <>
                                    <Reorder.Group 
                                      axis="y" 
                                      values={draggableSubs} 
                                      onReorder={(newSubs) => {
                                        if (isEdit) {
                                          const allSubs = finalAssessment ? [...newSubs, finalAssessment] : newSubs;
                                          reorderSubModules(module.id, allSubs);
                                        }
                                      }}
                                    >
                                      <AnimatePresence>
                                        {draggableSubs.map((sub: SubModule) => (
                                          <Reorder.Item 
                                            key={sub.id} 
                                            value={sub}
                                            layout
                                            drag={isEdit ? "y" : false}
                                            whileDrag={{ 
                                              backgroundColor: "rgba(255, 255, 255, 0.05)",
                                              boxShadow: "0 10px 40px rgba(0,0,0,0.5)",
                                              zIndex: 50,
                                            }}
                                            transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                            className={cn(
                                              "flex items-center gap-2 px-2 py-3.5 rounded-2xl text-[13px] font-bold group/sub relative touch-none select-none transition-all",
                                              activeSubModuleId === sub.id 
                                                ? (isEdit ? "bg-[#B24531] text-white shadow-xl" : "bg-[#bf2f1f] text-white shadow-xl") 
                                                : "text-white/60 hover:text-white hover:bg-white/5"
                                            )}
                                            onClick={() => {
                                              if (editingSubModuleId !== sub.id) setActiveSubModuleId(sub.id);
                                            }}
                                          >
                                            {isEdit && <GripVertical className="w-3.5 h-3.5 text-white/10 group-hover/sub:text-white/30 cursor-grab active:cursor-grabbing shrink-0" />}
                                            
                                            {sub.type === "quiz" ? (
                                              <FileQuestion className={cn(
                                                "w-4 h-4 shrink-0", 
                                                activeSubModuleId === sub.id 
                                                  ? "text-white" 
                                                  : (sub.isModuleQuiz ? "text-[#B24531]" : "text-[#A855F7]")
                                              )} />
                                            ) : (
                                              <PlayCircle className={cn("w-4 h-4 shrink-0", activeSubModuleId === sub.id ? "text-white" : "text-white/40 group-hover/sub:text-white")} />
                                            )}
                                            
                                            {editingSubModuleId === sub.id && isEdit ? (
                                              <div className="flex items-center gap-2 flex-1 min-w-0">
                                                <input 
                                                  value={tempSubModuleTitle}
                                                  onChange={(e) => setTempSubModuleTitle(e.target.value)}
                                                  onKeyDown={(e) => {
                                                    if (e.key === "Enter") confirmEditingSubModule(sub.id);
                                                    if (e.key === "Escape") cancelEditingSubModule();
                                                  }}
                                                  autoFocus
                                                  className="bg-transparent text-[13px] font-bold text-white focus:outline-none w-full border-b border-white/30"
                                                />
                                              </div>
                                            ) : (
                                              <>
                                                <span className="truncate flex-1">{sub.title}</span>
                                                {isEdit && (
                                                  <div className="flex gap-1 opacity-100 md:opacity-0 group-hover/sub:opacity-100 transition-opacity">
                                                    <button 
                                                      onClick={(e) => {
                                                        e.stopPropagation();
                                                        startEditingSubModule(sub);
                                                      }}
                                                      className="p-1 hover:text-white text-white/20"
                                                    >
                                                       <Edit2 className="w-3 h-3" />
                                                    </button>
                                                    <button 
                                                      onClick={(e) => {
                                                        e.stopPropagation();
                                                        deleteSubModule(module.id, sub.id);
                                                      }} 
                                                      className="p-1 hover:text-red-400 text-white/20"
                                                    >
                                                       <Trash2 className="w-3 h-3" />
                                                    </button>
                                                  </div>
                                                )}
                                              </>
                                            )}
                                          </Reorder.Item>
                                        ))}
                                      </AnimatePresence>
                                    </Reorder.Group>

                                    {finalAssessment && (
                                      <div 
                                        className={cn(
                                          "flex items-center gap-2 px-2 py-3.5 rounded-2xl text-[13px] font-bold group/sub relative touch-none select-none transition-all",
                                          activeSubModuleId === finalAssessment.id 
                                            ? (isEdit ? "bg-[#B24531] text-white shadow-xl" : "bg-[#bf2f1f] text-white shadow-xl") 
                                            : "text-white/60 hover:text-white hover:bg-white/5"
                                        )}
                                        onClick={() => {
                                          if (editingSubModuleId !== finalAssessment.id) setActiveSubModuleId(finalAssessment.id);
                                        }}
                                      >
                                        {/* Spacer to align with draggable items which have a grip icon */}
                                        <div className="w-3.5 h-3.5 shrink-0" />
                                        
                                        <FileQuestion className={cn(
                                          "w-4 h-4 shrink-0", 
                                          activeSubModuleId === finalAssessment.id 
                                            ? "text-white" 
                                            : "text-[#B24531]"
                                        )} />
                                        
                                        {editingSubModuleId === finalAssessment.id && isEdit ? (
                                          <div className="flex items-center gap-2 flex-1 min-w-0">
                                            <input 
                                              value={tempSubModuleTitle}
                                              onChange={(e) => setTempSubModuleTitle(e.target.value)}
                                              onKeyDown={(e) => {
                                                if (e.key === "Enter") confirmEditingSubModule(finalAssessment.id);
                                                if (e.key === "Escape") cancelEditingSubModule();
                                              }}
                                              autoFocus
                                              className="bg-transparent text-[13px] font-bold text-white focus:outline-none w-full border-b border-white/30"
                                            />
                                          </div>
                                        ) : (
                                          <>
                                            <span className="truncate flex-1">{finalAssessment.title}</span>
                                            {isEdit && (
                                              <div className="flex gap-1 opacity-100 md:opacity-0 group-hover/sub:opacity-100 transition-opacity">
                                                <button 
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    startEditingSubModule(finalAssessment);
                                                  }}
                                                  className="p-1 hover:text-white text-white/20"
                                                >
                                                   <Edit2 className="w-3 h-3" />
                                                </button>
                                                <button 
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    deleteSubModule(module.id, finalAssessment.id);
                                                  }} 
                                                  className="p-1 hover:text-red-400 text-white/20"
                                                >
                                                   <Trash2 className="w-3 h-3" />
                                                </button>
                                              </div>
                                            )}
                                          </>
                                        )}
                                      </div>
                                    )}
                                  </>
                                );
                              })()}
                            </motion.div>
                          )}
                        </AnimatePresence>
                </div>
              </Reorder.Item>
            ))}
          </Reorder.Group>
          
          {isEdit && (
            <div className="px-6 py-4">
              <Button 
                variant="ghost" 
                onClick={addModule}
                className="w-full justify-start text-[10px] font-black uppercase tracking-widest text-[#B24531]/40 hover:text-[#B24531] hover:bg-[#B24531]/5 px-0"
              >
                <Plus className="w-3.5 h-3.5 mr-2" strokeWidth={3} />
                Add New Module Group
              </Button>
            </div>
          )}
        </ScrollArea>
    </div>
  );
}
