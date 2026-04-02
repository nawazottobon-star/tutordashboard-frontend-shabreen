import { useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Volume2, PlusCircle, Type, Layout as LayoutIcon, List, MonitorPlay, Trash2, Rocket } from "lucide-react";

export function SimulationEditor({ content, onUpdate, viewMode = "edit" }: { content: any; onUpdate: (content: any) => void; viewMode?: "edit" | "preview" }) {
  const isEdit = viewMode === "edit";
  const data = content || {
    blocks: [
      { id: "b1", type: "banner", title: "Simulation Exercise", subtitle: "Apply your knowledge in a real-world scenario." },
      { id: "i1", type: "info-grid", context: "Type context here...", goal: "Primary objective...", time: "30 Mins" },
      { id: "s1", type: "step-list", steps: [{ id: "step1", text: "First instruction..." }] }
    ]
  };

  const blocks = data.blocks || [];

  const updateBlocks = (newBlocks: any[]) => {
    if (!isEdit) return;
    onUpdate({ ...data, blocks: newBlocks });
  };

  const addBlock = (type: string) => {
    if (!isEdit) return;
    const newBlock: any = { id: Date.now().toString(), type };
    if (type === "banner") {
      newBlock.title = "New Banner Title";
      newBlock.subtitle = "Add a subtitle here...";
    } else if (type === "info-grid") {
      newBlock.context = "Scenario context...";
      newBlock.goal = "Success criteria...";
      newBlock.time = "15 Mins";
    } else if (type === "progression-note") {
      newBlock.text = "Important warning or progression rule...";
    } else if (type === "step-list") {
      newBlock.steps = [{ id: Date.now().toString() + "-s", text: "New step instruction..." }];
    } else if (type === "footer-grid") {
      newBlock.quadrants = [
        { id: "q1", title: "Constraints", items: ["Item 1"] },
        { id: "q2", title: "Deliverables", items: ["Item 1"] },
        { id: "q3", title: "Checklist", items: ["Item 1"] },
        { id: "q4", title: "Failure Modes", items: ["Item 1"] }
      ];
    }
    updateBlocks([...blocks, newBlock]);
  };

  const removeBlock = (id: string) => {
    if (!isEdit) return;
    updateBlocks(blocks.filter((b: any) => b.id !== id));
  };

  const updateBlockData = (id: string, updates: any) => {
    if (!isEdit) return;
    updateBlocks(blocks.map((b: any) => b.id === id ? { ...b, ...updates } : b));
  };

  const [isAddMenuOpen, setIsAddMenuOpen] = useState(false);

  const addBlockAndClose = (type: string) => {
    addBlock(type);
    setIsAddMenuOpen(false);
  };

  return (
    <div className={cn(
      "mt-8 transition-all animate-in fade-in slide-in-from-bottom-8 duration-700 relative group/sim",
      isEdit 
        ? "bg-[#FDFCFB] rounded-[3rem] border border-[#1E3A47]/10 shadow-2xl overflow-hidden min-h-[600px] flex flex-col" 
        : "shadow-none border-none mt-2 flex-1"
    )}>
      {/* Simulation Header / Toolbar */}
      {isEdit && (
        <div className="h-20 px-10 flex items-center justify-between border-b border-[#1E3A47]/5 bg-white/50 backdrop-blur-sm sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" className="w-10 h-10 rounded-xl bg-white text-[#1E3A47]/40 hover:text-[#1E3A47] shadow-sm">
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="w-px h-6 bg-[#1E3A47]/10" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[#B24531]">Simulation Document Builder</span>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="w-10 h-10 rounded-xl bg-white text-[#1E3A47]/40 hover:text-[#1E3A47] shadow-sm">
              <Volume2 className="w-5 h-5" />
            </Button>
            <div className="relative">
              <Button 
                onClick={() => setIsAddMenuOpen(!isAddMenuOpen)}
                className="w-10 h-10 rounded-xl bg-[#B24531] text-white hover:bg-[#B24531]/90 shadow-lg shadow-[#B24531]/20"
              >
                <PlusCircle className="w-5 h-5" />
              </Button>
              
              <div className={cn(
                 "absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-[#1E3A47]/5 p-2 transition-all origin-top-right z-50",
                 isAddMenuOpen ? "opacity-100 scale-100 pointer-events-auto" : "opacity-0 scale-95 pointer-events-none"
              )}>
                 {[
                   { type: "banner", label: "Banner Block", icon: Type },
                   { type: "info-grid", label: "Info Grid (3 Cols)", icon: LayoutIcon },
                   { type: "progression-note", label: "Progression Note", icon: Volume2 },
                   { type: "step-list", label: "Step List", icon: List },
                   { type: "footer-grid", label: "Footer Grid (2x2)", icon: MonitorPlay }
                 ].map((item) => (
                   <button 
                     key={item.type}
                     onClick={() => addBlockAndClose(item.type)}
                     className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-[#FDFCFB] hover:text-[#B24531] transition-colors text-[11px] font-bold text-[#1E3A47]/60"
                   >
                     <item.icon className="w-4 h-4" />
                     {item.label}
                   </button>
                 ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <div className={cn("p-12 space-y-16 flex-1", !isEdit && "p-6 space-y-12 pt-0")}>
        {blocks.map((block: any) => (
          <div key={block.id} className="relative group/section">
            {isEdit && (
              <button 
                onClick={() => removeBlock(block.id)}
                className="absolute -left-12 top-0 p-2 text-[#1E3A47]/10 hover:text-red-400 opacity-0 group-hover/section:opacity-100 transition-opacity"
              >
                 <Trash2 className="w-4 h-4" />
              </button>
            )}

            {block.type === "banner" && (
              <div className="text-center space-y-6 max-w-3xl mx-auto">
                <span className={cn(
                  "inline-block px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-[0.2em]",
                  !isEdit ? "bg-[#bf2f1f]/5 text-[#bf2f1f] border border-[#bf2f1f]/10" : "bg-[#B24531]/5 text-[#B24531] animate-bounce"
                )}>Simulation Exercise</span>
                {isEdit ? (
                  <>
                    <textarea 
                      value={block.title}
                      onChange={(e) => updateBlockData(block.id, { title: e.target.value })}
                      className="w-full text-6xl font-black text-[#1E3A47] bg-transparent text-center border-none focus:ring-0 resize-none h-auto p-0 leading-[0.9] tracking-tighter"
                      rows={2}
                    />
                    <textarea 
                      value={block.subtitle}
                      onChange={(e) => updateBlockData(block.id, { subtitle: e.target.value })}
                      className="w-full text-xl font-bold text-[#1E3A47]/40 bg-transparent text-center border-none focus:ring-0 resize-none h-auto p-0"
                      rows={1}
                    />
                  </>
                ) : (
                  <>
                    <h2 className="text-6xl font-black text-[#000000] text-center leading-[1.0] tracking-tighter uppercase">{block.title}</h2>
                    <p className="text-xl font-bold text-[#000000]/40 text-center">{block.subtitle}</p>
                  </>
                )}
              </div>
            )}

            {block.type === "info-grid" && (
              <div className="grid grid-cols-3 gap-px bg-[#1E3A47]/5 rounded-[2.5rem] overflow-hidden border border-[#1E3A47]/5 shadow-sm">
                <div className="bg-white p-10 space-y-4">
                  <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#B24531]">Context Story</h5>
                  {isEdit ? (
                    <textarea 
                      value={block.context}
                      onChange={(e) => updateBlockData(block.id, { context: e.target.value })}
                      className="w-full text-sm font-medium text-[#1E3A47]/70 bg-transparent border-none focus:ring-0 resize-none leading-relaxed p-0"
                      rows={4}
                    />
                  ) : (
                    <p className="text-sm font-medium text-[#1E3A47]/70 leading-relaxed">{block.context}</p>
                  )}
                </div>
                <div className="bg-white p-10 space-y-4 border-x border-[#1E3A47]/5">
                  <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#B24531]">Goal</h5>
                  {isEdit ? (
                    <textarea 
                      value={block.goal}
                      onChange={(e) => updateBlockData(block.id, { goal: e.target.value })}
                      className="w-full text-sm font-bold text-[#1E3A47] bg-transparent border-none focus:ring-0 resize-none leading-relaxed p-0"
                      rows={4}
                    />
                  ) : (
                    <p className="text-sm font-bold text-[#1E3A47] leading-relaxed">{block.goal}</p>
                  )}
                </div>
                <div className="bg-white p-10 space-y-4">
                  <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#B24531]">Metadata / ID</h5>
                  {isEdit ? (
                    <input 
                      value={block.time}
                      onChange={(e) => updateBlockData(block.id, { time: e.target.value })}
                      className="w-full text-2xl font-black text-[#1E3A47] bg-transparent border-none focus:ring-0 p-0"
                    />
                  ) : (
                    <p className="text-2xl font-black text-[#1E3A47]">{block.time}</p>
                  )}
                </div>
              </div>
            )}

            {block.type === "progression-note" && (
              <div className="p-10 bg-red-50 rounded-[2rem] border-l-[6px] border-[#B24531] flex items-start gap-8 shadow-sm">
                <div className="w-14 h-14 rounded-2xl bg-white flex items-center justify-center text-[#B24531] shadow-xl shadow-red-900/5 shrink-0">
                  <Volume2 className="w-7 h-7" />
                </div>
                <div className="flex-1 space-y-2">
                  <h5 className="text-[10px] font-black uppercase tracking-[0.2em] text-[#B24531]">Progression Note</h5>
                  {isEdit ? (
                    <textarea 
                      value={block.text}
                      onChange={(e) => updateBlockData(block.id, { text: e.target.value })}
                      className="w-full text-lg font-bold text-red-900 bg-transparent border-none focus:ring-0 resize-none p-0 leading-relaxed italic"
                      rows={2}
                    />
                  ) : (
                    <p className="text-lg font-bold text-red-900 leading-relaxed italic">{block.text}</p>
                  )}
                </div>
              </div>
            )}

            {block.type === "step-list" && (
              <div className="space-y-8">
                <div className="flex items-center justify-between">
                  <h4 className="text-2xl font-black text-[#1E3A47] tracking-tighter italic">The Progression Path</h4>
                  {isEdit && (
                    <Button 
                      onClick={() => updateBlockData(block.id, { steps: [...block.steps, { id: Date.now().toString(), text: "New step..." }] })}
                      variant="ghost" 
                      className="text-[#1E3A47]/40 hover:text-[#B24531] text-xs font-black uppercase"
                    >
                      + Add Step
                    </Button>
                  )}
                </div>
                <div className="space-y-6 pl-10 border-l border-[#1E3A47]/5">
                  {block.steps.map((step: any, idx: number) => (
                    <div key={step.id} className="relative group/step">
                      <div className="absolute -left-[53px] top-6 w-11 h-11 rounded-xl bg-[#FDFCFB] border border-[#1E3A47]/10 flex items-center justify-center text-[#1E3A47]/30 text-xs font-black shadow-sm group-hover/step:border-[#B24531] group-hover/step:text-[#B24531] transition-all">
                        {idx + 1}
                      </div>
                      <div className={cn(
                        "bg-white p-8 rounded-[2rem] border transition-all",
                        !isEdit ? "border-[#e8e1d8] shadow-lg shadow-black/5" : "border-[#1E3A47]/5 shadow-sm hover:shadow-xl hover:shadow-[#B24531]/5"
                      )}>
                        {isEdit ? (
                          <textarea 
                            value={step.text}
                            onChange={(e) => {
                              const newSteps = block.steps.map((s: any) => s.id === step.id ? { ...s, text: e.target.value } : s);
                              updateBlockData(block.id, { steps: newSteps });
                            }}
                            className="w-full text-base font-medium text-[#1E3A47]/80 bg-transparent border-none focus:ring-0 resize-none p-0 leading-relaxed"
                            rows={2}
                          />
                        ) : (
                          <p className="text-base font-medium text-[#000000]/70 leading-relaxed">{step.text}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {block.type === "footer-grid" && (
              <div className="grid grid-cols-2 gap-px bg-[#1E3A47]/5 rounded-[3rem] overflow-hidden border border-[#1E3A47]/5 shadow-sm mt-20">
                {block.quadrants.map((q: any) => (
                  <div key={q.id} className="bg-white p-12 space-y-6">
                    {isEdit ? (
                      <input 
                        value={q.title}
                        onChange={(e) => {
                          const newQuads = block.quadrants.map((quad: any) => quad.id === q.id ? { ...quad, title: e.target.value } : quad);
                          updateBlockData(block.id, { quadrants: newQuads });
                        }}
                        className="w-full text-xs font-black uppercase tracking-[0.3em] text-[#B24531] bg-transparent border-none focus:ring-0 p-0"
                      />
                    ) : (
                      <h6 className="text-xs font-black uppercase tracking-[0.3em] text-[#B24531]">{q.title}</h6>
                    )}
                    <div className="space-y-4">
                      {q.items.map((item: string, idx: number) => (
                        <div key={idx} className="flex items-start gap-4 group/item">
                          <div className="w-2 h-2 rounded-full bg-[#B24531]/20 mt-1.5 group-hover/item:scale-125 transition-transform" />
                          {isEdit ? (
                            <textarea 
                              value={item}
                              onChange={(e) => {
                                const newItems = [...q.items];
                                newItems[idx] = e.target.value;
                                const newQuads = block.quadrants.map((quad: any) => quad.id === q.id ? { ...quad, items: newItems } : quad);
                                updateBlockData(block.id, { quadrants: newQuads });
                              }}
                              className="flex-1 text-sm font-medium text-[#1E3A47]/70 bg-transparent border-none focus:ring-0 p-0 resize-none"
                              rows={1}
                            />
                          ) : (
                            <p className="flex-1 text-sm font-medium text-[#1E3A47]/70 leading-relaxed">{item}</p>
                          )}
                        </div>
                      ))}
                      {isEdit && (
                        <button 
                          onClick={() => {
                            const newQuads = block.quadrants.map((quad: any) => quad.id === q.id ? { ...quad, items: [...quad.items, "New Item"] } : quad);
                            updateBlockData(block.id, { quadrants: newQuads });
                          }}
                          className="text-[10px] font-black uppercase tracking-widest text-[#1E3A47]/20 hover:text-[#B24531] transition-colors"
                        >
                          + Add Detail
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="p-20 text-center space-y-12">
         {!isEdit && (
           <Button 
             className="px-16 h-16 rounded-[2rem] bg-[#B24531] hover:bg-[#B24531]/90 text-white font-black uppercase tracking-[0.3em] shadow-2xl shadow-[#B24531]/20 group/btn"
           >
             <Rocket className="w-5 h-5 mr-4 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
             Start Simulation
           </Button>
         )}
         
         <div className="pt-20">
            <div className="w-12 h-12 rounded-full bg-[#1E3A47]/5 mx-auto flex items-center justify-center text-[#1E3A47]/20 border border-[#1E3A47]/10">
               <Rocket className="w-6 h-6" />
            </div>
            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-[#1E3A47]/20 mt-6 italic">Simulation Document Footer</p>
         </div>
      </div>
    </div>
  );
}
