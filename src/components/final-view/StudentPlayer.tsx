import { useState } from "react";
import { Panel, PanelGroup, PanelResizeHandle } from "react-resizable-panels";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { cn } from "./utils/cn";
import { getYouTubeEmbedUrl } from "@/lib/utils";
import { StudentSidebar } from "./StudentSidebar";
import { MaterialViewer } from "./MaterialViewer";
import { SlideViewer } from "./SlideViewer";
import { QuizModuleEditor } from "@/components/content-management/QuizModuleEditor";
import { SimulationEditor } from "@/components/content-management/SimulationEditor";
import { Video, PlayCircle, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

interface StudentPlayerProps {
  courseData: {
    title: string;
    modules: any[];
    assets: any[];
  };
  initialSubModuleId?: string;
}

export default function StudentPlayer({ courseData, initialSubModuleId }: StudentPlayerProps) {
  const [activeSubModuleId, setActiveSubModuleId] = useState<string | null>(
    initialSubModuleId || courseData.modules[0]?.subModules[0]?.id || null
  );
  const [isPlayerActive, setIsPlayerActive] = useState(false);

  const allSubModules = (courseData?.modules || []).flatMap((m) => m?.subModules || []);
  let activeSubModule = allSubModules.find((s) => s && s.id === activeSubModuleId);

  // If the activeSubModuleId from state/props wasn't found in current courseData, fallback to first available
  if (!activeSubModule && allSubModules.length > 0) {
    activeSubModule = allSubModules[0];
  }

  const effectiveSubModuleId = activeSubModule?.id || null;
  
  const activeModule = (courseData?.modules || []).find((m) => 
    (m?.subModules || []).some((s: any) => s && s.id === effectiveSubModuleId)
  );

  // If absolutely no submodules exist
  if (!activeSubModule) {
    return (
      <div className="h-screen w-full bg-[#f8f1e6] overflow-hidden font-sans">
        <PanelGroup direction="horizontal">
          <Panel defaultSize={22} minSize={15} maxSize={35}>
            <StudentSidebar 
              modules={courseData.modules} 
              activeSubModuleId={null}
              setActiveSubModuleId={setActiveSubModuleId}
            />
          </Panel>
          <PanelResizeHandle className="w-px bg-[#4a4845]/20 hover:bg-[#bf2f1f] transition-colors" />
          <Panel>
            <div className="h-full w-full flex items-center justify-center bg-[#FCF9F5] text-[#1E3A47]/20 font-black uppercase tracking-widest text-sm">
              Selection Required
            </div>
          </Panel>
        </PanelGroup>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-[#f8f1e6] overflow-hidden font-sans">
      <PanelGroup direction="horizontal">
        {/* 1. Navigation Sidebar */}
        <Panel defaultSize={22} minSize={15} maxSize={35}>
          <StudentSidebar 
            modules={courseData.modules} 
            activeSubModuleId={effectiveSubModuleId}
            setActiveSubModuleId={setActiveSubModuleId}
          />
        </Panel>

        <PanelResizeHandle className="w-px bg-[#4a4845]/20 hover:bg-[#bf2f1f] transition-colors" />

        {/* 2. Content Canvas */}
        <Panel>
          <div className="h-full flex flex-col bg-[#f8f1e6]">
            <ScrollArea className="flex-1">
              <div className="flex flex-col h-full">
                
                {/* Optional Media Header (Video/Slides) */}
                {activeSubModule.videoAssetId && (
                  <div className="w-full aspect-video bg-black relative flex items-center justify-center overflow-hidden border-b border-black/10 group">
                    {isPlayerActive ? (
                      <div className="w-full h-full relative z-20 animate-in fade-in duration-500">
                        {(() => {
                          const url = courseData.assets.find((a) => a.id === activeSubModule.videoAssetId)?.url || "";
                          const youtubeUrl = getYouTubeEmbedUrl(url);

                          if (youtubeUrl) {
                            return (
                              <iframe
                                src={youtubeUrl}
                                className="w-full h-full border-none"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                              />
                            );
                          }

                          return (
                            <video
                              src={url}
                              controls
                              autoPlay
                              playsInline
                              crossOrigin="anonymous"
                              className="w-full h-full object-contain"
                            />
                          );
                        })()}
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setIsPlayerActive(false)}
                          className="absolute top-4 left-4 z-50 bg-black/40 hover:bg-black/60 text-white border-none rounded-full px-4"
                        >
                          <ArrowLeft className="w-4 h-4 mr-2" />
                          Back
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10" />
                        <div className="absolute inset-0 bg-black opacity-40 group-hover:scale-105 transition-transform duration-1000" />
                        <div
                          onClick={() => setIsPlayerActive(true)}
                          className="w-20 h-20 bg-[#bf2f1f] rounded-3xl flex items-center justify-center shadow-2xl relative z-20 cursor-pointer hover:bg-[#d63a2a] transition-all active:scale-95 group-hover:scale-110"
                        >
                          <div className="w-0 h-0 border-t-[12px] border-t-transparent border-l-[18px] border-l-white border-b-[12px] border-b-transparent ml-1" />
                        </div>
                        <div className="absolute bottom-8 left-8 z-20 space-y-2">
                           <span className="text-[10px] font-black text-white px-3 py-1 bg-[#bf2f1f] rounded-full">LECTURE VIDEO</span>
                           <h3 className="text-white text-3xl font-black">{courseData.assets.find(a => a.id === activeSubModule.videoAssetId)?.title}</h3>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {activeSubModule.slidesAssetId && (
                  <SlideViewer asset={courseData.assets.find(a => a.id === activeSubModule.slidesAssetId)} />
                )}

                {/* Main Content Area */}
                <div className="p-6 lg:p-12">
                   <div className="max-w-5xl mx-auto space-y-12 pb-24">
                      
                      {/* Submodule Header */}
                      <div className="space-y-4 mb-4">
                        <span className="text-[11px] font-black uppercase text-[#1E3A47]/40">
                          {activeModule?.title}
                        </span>
                        <h1 className="text-6xl font-black tracking-tighter text-black leading-tight">
                          {activeSubModule.title}
                        </h1>
                      </div>

                      <div className="h-px bg-black/5" />

                      {/* Content Blocks */}
                      <div className="space-y-12 pb-32">
                         {(activeSubModule?.content || []).map((block: any) => {
                           const asset = courseData.assets.find(a => a.id === block.assetId);
                           
                           return (
                             <div key={block.id} className="animate-in fade-in slide-in-from-bottom-6 duration-700">
                               
                               {/* Common Block Header (for non-material/non-quiz) */}
                               {block.type !== "material" && block.type !== "quiz" && block.type !== "simulation" && (
                                 <div className="mb-6">
                                   <h4 className="font-black text-black text-3xl tracking-tighter">{block.title}</h4>
                                 </div>
                               )}

                               {block.type === "material" && (
                                 <MaterialViewer content={block.content} allAssets={courseData.assets} />
                               )}

                               {block.type === "quiz" && (
                                 <div className="bg-white rounded-[3rem] p-10 lg:p-14 shadow-[0_30px_70px_rgba(0,0,0,0.06)] border border-[#1E3A47]/5">
                                   <QuizModuleEditor 
                                     viewMode="preview" 
                                     data={JSON.parse(block.content)} 
                                     onUpdate={() => {}} 
                                   />
                                 </div>
                               )}

                               {block.type === "simulation" && (
                                 <div className="bg-white rounded-[3rem] p-10 lg:p-14 shadow-[0_30px_70px_rgba(0,0,0,0.06)] border border-purple-100/50">
                                   <SimulationEditor 
                                     content={JSON.parse(block.content)} 
                                     onUpdate={() => {}} 
                                   />
                                 </div>
                               )}

                               {block.type === "video" && (
                                  <div className="aspect-video bg-black rounded-[2.5rem] overflow-hidden shadow-2xl shadow-black/10 border border-black/5 relative group/v">
                                     {asset ? (
                                       <>
                                         {(() => {
                                           const url = asset.url || "";
                                           const youtubeUrl = getYouTubeEmbedUrl(url);

                                           if (youtubeUrl) {
                                             return (
                                               <iframe
                                                 src={youtubeUrl}
                                                 className="w-full h-full border-none"
                                                 allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                 allowFullScreen
                                               />
                                             );
                                           }

                                           return (
                                             <video 
                                               src={url} 
                                               controls 
                                               playsInline
                                               crossOrigin="anonymous"
                                               className="w-full h-full object-contain" 
                                             />
                                           );
                                         })()}
                                         <div className="absolute bottom-4 right-4 opacity-0 group-hover/v:opacity-100 transition-opacity">
                                           <Button 
                                             variant="outline" 
                                             size="sm" 
                                             className="bg-white/10 border-white/20 text-white text-[10px] h-7 backdrop-blur-md"
                                             onClick={() => window.open(asset.url, '_blank')}
                                           >
                                             Source Link
                                           </Button>
                                         </div>
                                       </>
                                     ) : (
                                       <div className="w-full h-full flex flex-col items-center justify-center text-white/20 gap-4">
                                         <Video className="w-12 h-12" />
                                         <span className="text-[10px] font-black uppercase tracking-widest">Video Missing or Not Linked</span>
                                       </div>
                                     )}
                                  </div>
                               )}

                               {block.type === "slides" && (
                                 <div className="bg-white rounded-[2.5rem] overflow-hidden shadow-2xl border border-black/5 ring-1 ring-black/5">
                                    <SlideViewer asset={asset || { id: block.assetId, title: block.title, type: 'slides', url: '', size: '', createdAt: '', source: 'local' }} />
                                 </div>
                               )}

                               {block.type === "image" && (
                                 <div className="rounded-[2.5rem] overflow-hidden shadow-2xl border border-black/5 bg-white group/img">
                                    {asset ? (
                                      <img src={asset.url} alt={block.title} className="w-full h-auto max-h-[800px] object-contain transition-transform duration-700 hover:scale-105" />
                                    ) : (
                                      <div className="h-48 flex flex-col items-center justify-center text-[#1E3A47]/10 gap-3">
                                        <Video className="w-10 h-10" />
                                        <span className="text-[10px] font-black uppercase tracking-widest">Image Missing</span>
                                      </div>
                                    )}
                                 </div>
                               )}

                             </div>
                           );
                         })}
                      </div>
                   </div>
                </div>

              </div>
            </ScrollArea>
          </div>
        </Panel>
      </PanelGroup>
    </div>
  );
}
