import { useState, useRef, useMemo } from "react";
import { useDroppable } from "@dnd-kit/core";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Video, Presentation, HelpCircle, FileVideo, Type, Layout as LayoutIcon, FileText as FileTextIcon, Trash2, CheckCircle2, X as XIcon, Bold, Italic, Heading1, List, Dna, Edit2, Check, AlertCircle, ArrowLeft, ArrowRight, ChevronRight, CheckSquare, Plus, PlusCircle, Image as ImageIcon } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";

import { ContentBlock, Asset, MaterialSection, MaterialSectionType } from "./types";
import { colorSchema, MOCK_ASSETS } from "./mockData";
import { SwiperSlider } from "@/components/ui/SwiperSlider";
import { QuizModuleEditor } from "@/components/content-management/QuizModuleEditor";
import { SimulationEditor } from "@/components/content-management/SimulationEditor";
import { useToast } from "@/hooks/use-toast";

const studyMarkdownComponents: any = {
  h1: (props: any) => (
    <h1 className="text-3xl font-black text-[#1c242c] mb-6 tracking-tight uppercase" {...props} />
  ),
  h2: (props: any) => (
    <h2
      className="text-2xl font-bold text-[#bf2f1f] mt-8 mb-4 border-l-4 border-[#bf2f1f] pl-3"
      {...props}
    />
  ),
  h3: (props: any) => (
    <h3 className="text-xl font-semibold text-[#1e3a47] mt-6 mb-3 uppercase tracking-wide" {...props} />
  ),
  p: (props: any) => (
    <p className="text-base sm:text-lg leading-7 text-[#2c3e50] mb-4" {...props} />
  ),
  ul: (props: any) => (
    <ul className="list-disc marker:text-[#bf2f1f] pl-6 space-y-2 text-[#2c3e50]" {...props} />
  ),
  ol: (props: any) => (
    <ol className="list-decimal pl-6 space-y-2 text-[#2c3e50]" {...props} />
  ),
  li: (props: any) => <li className="leading-relaxed" {...props} />,
  blockquote: (props: any) => (
    <blockquote
      className="border-l-4 border-[#bf2f1f]/60 bg-white/80 rounded-r-2xl px-4 py-3 text-[#4a4845] italic shadow-sm"
      {...props}
    />
  ),
  strong: (props: any) => <strong className="font-semibold text-[#111827]" {...props} />,
  em: (props: any) => <em className="italic text-[#374151]" {...props} />,
};

function MaterialEditor({ block, updateBlockContent, blockModes, setBlockModes, viewMode = "edit", allAssets, setLocalAssets, linkAsset }: any) {
  const isPreview = viewMode === "preview" || blockModes[block.id] === "preview";

  const sections: MaterialSection[] = useMemo(() => {
    if (!block.content) return [];
    try {
      const parsed = JSON.parse(block.content);
      if (Array.isArray(parsed)) return parsed;
      return [{ id: "legacy-text", type: "text", value: block.content }];
    } catch (e) {
      return [{ id: "legacy-text", type: "text", value: block.content }];
    }
  }, [block.content]);

  const saveSections = (newSections: MaterialSection[]) => {
    updateBlockContent(block.id, JSON.stringify(newSections));
  };

  const addSection = (type: MaterialSectionType) => {
    const newSection: MaterialSection = {
      id: Math.random().toString(36).substring(2, 9),
      type,
      value: type === "text" ? "" : undefined,
      assetId: null
    };
    saveSections([...sections, newSection]);
  };

  const updateSection = (id: string, updates: Partial<MaterialSection>) => {
    saveSections(sections.map(s => s.id === id ? { ...s, ...updates } : s));
  };

  const deleteSection = (id: string) => {
    saveSections(sections.filter(s => s.id !== id));
  };

  const moveSection = (index: number, direction: 'up' | 'down') => {
    const newSections = [...sections];
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= newSections.length) return;
    [newSections[index], newSections[targetIndex]] = [newSections[targetIndex], newSections[index]];
    saveSections(newSections);
  };

  return (
    <div className={cn("space-y-6", viewMode === "edit" ? "mt-6" : "mt-0")}>
      {!isPreview ? (
        <>
          {sections.map((section, idx) => (
            <div key={section.id} className="group/section relative bg-white/40 border border-[#1E3A47]/10 rounded-[2rem] p-6 transition-all hover:border-[#B24531]/20 hover:shadow-xl hover:shadow-[#B24531]/5">
              <div className="absolute -left-3 top-1/2 -translate-y-1/2 flex flex-col gap-1 opacity-0 group-hover/section:opacity-100 transition-opacity">
                <button onClick={() => moveSection(idx, 'up')} disabled={idx === 0} className="w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center text-[#1E3A47]/40 hover:text-[#B24531] disabled:opacity-30">
                  <ArrowLeft className="w-4 h-4 rotate-90" />
                </button>
                <button onClick={() => moveSection(idx, 'down')} disabled={idx === sections.length - 1} className="w-8 h-8 rounded-full bg-white shadow-md flex items-center justify-center text-[#1E3A47]/40 hover:text-[#B24531] disabled:opacity-30">
                  <ArrowRight className="w-4 h-4 rotate-90" />
                </button>
              </div>

              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center",
                    section.type === "text" ? "bg-blue-50 text-blue-500" : "bg-indigo-50 text-indigo-500"
                  )}>
                    {section.type === "text" ? <Type className="w-4 h-4" /> : <ImageIcon className="w-4 h-4" />}
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-[#1E3A47]/40">{section.type} Section</span>
                </div>
                <button onClick={() => deleteSection(section.id)} className="p-2 text-red-300 hover:text-red-500 transition-colors opacity-0 group-hover/section:opacity-100">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              {section.type === "text" ? (
                <textarea
                  value={section.value || ""}
                  onChange={(e) => updateSection(section.id, { value: e.target.value })}
                  placeholder="Unleash the knowledge..."
                  className="w-full min-h-[200px] p-0 bg-transparent border-none focus:ring-0 text-base font-medium resize-none leading-relaxed text-[#1E3A47]"
                />
              ) : (
                <div className="space-y-4">
                  {!section.assetId ? (
                    <label className="h-40 bg-white/60 border-2 border-dashed border-[#1E3A47]/10 rounded-2xl flex flex-col items-center justify-center gap-3 cursor-pointer hover:border-[#B24531]/40 hover:bg-[#B24531]/5 transition-all group/sub-upload">
                      <ImageIcon className="w-8 h-8 text-[#1E3A47]/20 group-hover/sub-upload:text-[#B24531] transition-colors" />
                      <p className="text-[10px] font-black text-[#1E3A47]/40 uppercase tracking-widest">Click to upload or drag image here</p>
                      <input
                        type="file"
                        className="hidden"
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files?.[0]) {
                            const file = e.target.files[0];
                            const newAsset: Asset = {
                              id: `native-${Date.now()}`,
                              title: file.name,
                              type: 'image',
                              size: `${(file.size / (1024 * 1024)).toFixed(1)}MB`,
                              url: URL.createObjectURL(file),
                              source: 'local',
                              createdAt: new Date().toISOString()
                            };
                            setLocalAssets((prev: Asset[]) => [...prev, newAsset]);
                            updateSection(section.id, { assetId: newAsset.id });
                          }
                        }}
                      />
                    </label>
                  ) : (
                    <div className="relative rounded-2xl overflow-hidden group/internal-img border border-[#1E3A47]/5">
                      <img
                        src={allAssets.find((a: Asset) => a.id === section.assetId)?.url}
                        className="w-full h-auto max-h-[400px] object-contain bg-white"
                        alt="Section Image"
                      />
                      <button
                        onClick={() => updateSection(section.id, { assetId: null })}
                        className="absolute top-4 right-4 w-8 h-8 rounded-full bg-black/40 text-white flex items-center justify-center opacity-0 group-hover/internal-img:opacity-100 hover:bg-black/60 transition-all"
                      >
                        <XIcon className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}

          <div className="flex items-center gap-4 p-4 border-2 border-dashed border-[#1E3A47]/5 rounded-[2rem] bg-[#1E3A47]/[0.02] justify-center transition-all hover:bg-[#1E3A47]/[0.05] hover:border-[#1E3A47]/10">
            <button onClick={() => addSection('text')} className="flex items-center gap-2 px-6 py-3 bg-white rounded-2xl shadow-sm text-[#1E3A47] hover:text-[#B24531] transition-all hover:shadow-md active:scale-95">
              <PlusCircle className="w-4 h-4" />
              <span className="text-[10px] font-black uppercase tracking-widest">Add Text Section</span>
            </button>
            <button onClick={() => addSection('image')} className="flex items-center gap-2 px-6 py-3 bg-white rounded-2xl shadow-sm text-[#1E3A47] hover:text-[#B24531] transition-all hover:shadow-md active:scale-95">
              <PlusCircle className="w-4 h-4" />
              <span className="text-[10px] font-black uppercase tracking-widest">Add Image Section</span>
            </button>
          </div>

          <div className="flex justify-center mt-8">
            <div className="flex bg-[#1E3A47]/5 p-1 rounded-xl">
              <button
                onClick={() => setBlockModes((prev: any) => ({ ...prev, [block.id]: "preview" }))}
                className="px-8 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest text-[#B24531] hover:bg-[#B24531] hover:text-white transition-all outline outline-2 outline-[#B24531]/20"
              >
                Preview Compound Block
              </button>
            </div>
          </div>
        </>
      ) : (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {sections.map(section => (
            <div key={section.id} className="last:mb-0">
              {section.type === "text" ? (
                <div className="prose prose-slate prose-headings:font-black prose-headings:tracking-tighter prose-p:text-[#1E3A47]/80 prose-p:leading-[1.8] max-w-none transition-all">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    rehypePlugins={[rehypeRaw, rehypeSanitize]}
                    components={studyMarkdownComponents}
                  >
                    {section.value || ""}
                  </ReactMarkdown>
                </div>
              ) : section.assetId && (
                <div className="rounded-[2.5rem] overflow-hidden shadow-2xl shadow-[#1E3A47]/10 border border-[#1E3A47]/5 bg-white">
                  <img
                    src={allAssets?.find((a: Asset) => a.id === section.assetId)?.url}
                    className="w-full h-auto object-contain max-h-[800px]"
                    alt="Lesson Media"
                  />
                </div>
              )}
            </div>
          ))}
          {viewMode === "edit" && (
            <div className="flex justify-center pt-8 border-t border-[#1E3A47]/5">
              <Button
                variant="ghost"
                onClick={() => setBlockModes((prev: any) => ({ ...prev, [block.id]: "edit" }))}
                className="text-[10px] font-black uppercase tracking-widest text-[#1E3A47]/40 hover:text-[#B24531]"
              >
                <Edit2 className="w-3 h-3 mr-2" />
                Back to Editor
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SlidePlayer({ asset, viewMode = "edit" }: { asset: Asset; viewMode?: "edit" | "preview" }) {
  // Simulation Mock Data
  const mockSlides = [
    { title: "Executive Overview", subtitle: "Q2 Performance Analysis", accent: "bg-[#B24531]" },
    { title: "Core Architecture", subtitle: "System Scalability and Flow", accent: "bg-[#1E3A47]" },
    { title: "Market Strategy", subtitle: "Engagement & Retention Model", accent: "bg-[#1E3A47]" },
    { title: "Future Roadmap", subtitle: "H2 Features & Integration", accent: "bg-[#B24531]" },
    { title: "Financial Impact", subtitle: "Revenue & Growth Projections", accent: "bg-[#1E3A47]" }
  ];

  const [currentPage, setCurrentPage] = useState(1);
  const totalPages = mockSlides.length;

  const url = asset.url || "";
  const name = (asset.title || "").toLowerCase();

  const isPDF = url.toLowerCase().endsWith(".pdf") || name.endsWith(".pdf");
  const isPPT = url.toLowerCase().endsWith(".ppt") || url.toLowerCase().endsWith(".pptx") || name.endsWith(".ppt") || name.endsWith(".pptx");

  const isExternal = url.startsWith("http") && !url.includes("localhost");
  const isLocal = url.startsWith("blob:");

  const nextSlide = () => setCurrentPage(prev => Math.min(prev + 1, totalPages));
  const prevSlide = () => setCurrentPage(prev => Math.max(prev - 1, 1));

  return (
    <div className="w-full aspect-video bg-[#0D0D0D] relative flex flex-col overflow-hidden transition-all border border-[#1E3A47]/10 rounded-xl shadow-2xl group/slides">
      {/* 1. Header Bar */}
      <div className="h-9 bg-white border-b border-[#1E3A47]/10 flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-4 h-4 bg-[#B24531] rounded-[2px] flex items-center justify-center">
            <FileTextIcon className="w-2.5 h-2.5 text-white" />
          </div>
          <span className="text-[11px] font-bold text-[#1E3A47] tracking-tight truncate max-w-[200px]">
            {asset.title}
          </span>
          {isLocal && (
            <span className="px-1.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[8px] font-black uppercase tracking-widest border border-emerald-200">
              Live Offline Session
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isLocal ? 'bg-emerald-500 animate-pulse' : 'bg-blue-500'}`} />
          <span className="text-[9px] font-bold text-[#1E3A47]/40 uppercase tracking-widest">{isLocal ? 'Local' : 'Cloud'}</span>
        </div>
      </div>

      {/* 2. Content Area */}
      <div className="flex-1 relative flex items-center justify-center bg-[#0d0d0d] overflow-hidden">
        {!url ? (
          <div className="flex flex-col items-center justify-center gap-4 text-white/40">
            <div className="w-16 h-16 rounded-3xl bg-white/5 flex items-center justify-center animate-pulse">
              <Presentation className="w-8 h-8" />
            </div>
            <div className="text-center space-y-1">
              <p className="text-xs font-black uppercase tracking-[0.2em]">Preparing Presentation</p>
              <p className="text-[10px] font-medium opacity-50 tracking-tight">Syncing your local assets to the workspace...</p>
            </div>
          </div>
        ) : isPDF ? (
          <iframe
            src={url}
            className="w-full h-full border-none bg-[#525659]"
            title="PDF Viewer"
          />
        ) : isPPT && isExternal ? (
          <iframe
            src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(url)}`}
            className="w-full h-full border-none bg-white"
            title="Microsoft Office Online Viewer"
          />
        ) : (
          /* Swiper-Powered Premium PPTX Simulation Fallback */
          <div className="w-full h-full relative bg-[#0D0D0D]">
            <SwiperSlider
              slides={mockSlides.map(s => ({
                title: s.title,
                description: `${s.subtitle}. Optimized for Tutor Simulation environment.`,
                image: "https://images.unsplash.com/photo-1557804506-669a67965ba0?q=80&w=1974&auto=format&fit=crop"
              }))}
              autoplay={false}
            />

            {/* Simulation Overlay Hint */}
            <div className="absolute top-4 right-4 z-50 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 backdrop-blur-md border border-white/10 opacity-0 group-hover/slides:opacity-100 transition-opacity duration-500 pointer-events-none">
              <span className="w-1.5 h-1.5 rounded-full bg-[#B24531] animate-pulse" />
              <span className="text-[9px] font-black text-white/90 uppercase tracking-widest">Live PPTX Simulation Active</span>
            </div>
          </div>
        )}
      </div>

      {/* 3. Navigation Footer */}
      {(!isPDF && !isExternal) && (
        <div className="h-10 bg-[#333333] flex items-center justify-between px-4 shrink-0 shadow-[0_-4px_10px_rgba(0,0,0,0.3)]">
          {/* Left Section: Brand Icon */}
          <div className="flex items-center">
            <div className="w-5 h-5 text-[#B24531] flex items-center justify-center">
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                <path d="M7 18h10V6H7v12zm0 1c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2v11c0 1.1-.9 2-2 2H7zm0-15h10v1H7V4zm0 14h10v1H7v-1z" />
              </svg>
            </div>
          </div>

          {/* Center Section: Controls */}
          <div className="flex items-center gap-8">
            <button
              onClick={prevSlide}
              disabled={currentPage === 1}
              className="text-white/40 hover:text-white disabled:opacity-10 transition-all active:scale-90"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </button>

            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/90 drop-shadow-sm min-w-[100px] text-center">
              SLIDE {currentPage} OF {totalPages}
            </span>

            <button
              onClick={nextSlide}
              disabled={currentPage === totalPages}
              className="text-white/40 hover:text-white disabled:opacity-10 transition-all active:scale-90"
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Right Section: Tools */}
          <div className="flex items-center gap-3">
            <LayoutIcon className="w-3.5 h-3.5 text-white/40 hover:text-[#B24531] cursor-pointer transition-colors" />
            <div className="w-px h-3 bg-white/10" />
            <div className="rotate-90">
              <ChevronRight className="w-3.5 h-3.5 text-white/40 hover:text-[#B24531] cursor-pointer transition-colors" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DroppableContentBlock({ block, children, onNativeDrop }: { block: ContentBlock, children: React.ReactNode, onNativeDrop: (e: React.DragEvent, block: ContentBlock) => void }) {
  const { setNodeRef, isOver } = useDroppable({
    id: `block-${block.id}`,
    data: { type: "block", block }
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "group/block relative transition-all rounded-3xl",
        isOver && "ring-4 ring-[#B24531] ring-inset"
      )}
      onDragOver={(e) => { e.preventDefault(); e.stopPropagation(); }}
      onDrop={(e) => onNativeDrop(e, block)}
    >
      {children}
    </div>
  );
}

export function CanvasWorkspace({
  activeModule,
  activeSubModule,
  activeSubModuleId,
  isDraggingOverCanvas,
  setCanvasRef,
  isCanvasOver,
  linkVideoToSubModule,
  removeBlock,
  linkAsset,
  updateBlockContent,
  updateQuizData,
  addContentBlock,
  updateBlockTitle,
  linkSlidesToSubModule,
  moveBlock,
  viewMode = "edit",
  allAssets,
  setLocalAssets
}: any) {
  const { toast } = useToast();
  const [blockModes, setBlockModes] = useState<Record<string, "edit" | "preview">>({});
  const [isPlayerActive, setIsPlayerActive] = useState(false);
  const [editingBlockId, setEditingBlockId] = useState<string | null>(null);
  const [tempBlockTitle, setTempBlockTitle] = useState("");

  const startEditingBlock = (block: ContentBlock) => {
    setEditingBlockId(block.id);
    setTempBlockTitle(block.title);
  };
  const confirmEditingBlock = (id: string) => {
    updateBlockTitle(id, tempBlockTitle);
    setEditingBlockId(null);
  };
  const cancelEditingBlock = () => {
    setEditingBlockId(null);
    setTempBlockTitle("");
  };

  const { setNodeRef: setVideoRef, isOver: isVideoOver } = useDroppable({
    id: "video-dropzone",
  });

  const { setNodeRef: setSlidesRef, isOver: isSlidesOver } = useDroppable({
    id: "slides-dropzone",
  });

  if (!activeSubModule) {
    return (
      <div
        ref={setCanvasRef}
        id="canvas-dropzone"
        className={cn(
          "flex-1 flex flex-col h-full bg-[#FCF9F5] transition-all duration-300",
          (isDraggingOverCanvas || isCanvasOver) && "border-dashed border-4 border-[#B24531]/40 bg-[#B24531]/5"
        )}
      >
        <div className="flex-1 flex items-center justify-center text-[#1E3A47]/20 font-black uppercase tracking-[0.2em] text-sm">
          Select a sub-module to begin editing
        </div>
      </div>
    );
  }

  const handleNativeDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleNativeDrop = (e: React.DragEvent, dropzoneType: "video" | "slides" | "canvas" | "image") => {
    e.preventDefault();
    e.stopPropagation();

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      if (!activeSubModuleId) {
        toast({
          title: "Selection Required",
          description: "Please select a submodule first before adding content.",
          variant: "destructive"
        });
        return;
      }
      const file = e.dataTransfer.files[0];

      let assetType: "video" | "slides" | "document" | "image" = "document";
      const name = file.name.toLowerCase();
      if (file.type.includes("video") || name.endsWith(".mp4") || name.endsWith(".webm") || name.endsWith(".mov")) {
        assetType = "video";
      } else if (name.endsWith(".pdf") || name.endsWith(".ppt") || name.endsWith(".pptx")) {
        assetType = "slides";
      } else if (file.type.includes("image") || name.endsWith(".png") || name.endsWith(".jpg") || name.endsWith(".jpeg") || name.endsWith(".gif") || name.endsWith(".svg")) {
        assetType = "image";
      }

      const newAsset: Asset = {
        id: `native-${Date.now()}`,
        title: file.name,
        type: assetType,
        size: "Local File",
        url: URL.createObjectURL(file),
        source: "local",
        createdAt: new Date().toISOString()
      };

      setLocalAssets((prev: Asset[]) => [...prev, newAsset]);

      if (dropzoneType === "video") {
        if (newAsset.type !== "video") {
          toast({
            title: "Incompatible File",
            description: "The top video player only accepts video files.",
            variant: "destructive"
          });
          return;
        }
        linkVideoToSubModule(newAsset);
      } else if (dropzoneType === "slides") {
        if (newAsset.type !== "slides") {
          toast({
            title: "Incompatible File",
            description: "The top slide viewer only accepts PDF/Slide files.",
            variant: "destructive"
          });
          return;
        }
        linkSlidesToSubModule(newAsset);
      } else {
        const blockType = newAsset.type === "video" ? "video" : (newAsset.type === "document" ? "material" : (newAsset.type === "image" ? "image" : "slides"));
        addContentBlock(blockType, newAsset);
      }
    }
  };

  const handleBlockNativeDrop = (e: React.DragEvent, block: ContentBlock) => {
    e.preventDefault();
    e.stopPropagation();

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];

      let assetType: "video" | "slides" | "document" | "image" = "document";
      const name = file.name.toLowerCase();
      if (file.type.includes("video") || name.endsWith(".mp4") || name.endsWith(".webm") || name.endsWith(".mov")) {
        assetType = "video";
      } else if (name.endsWith(".pdf") || name.endsWith(".ppt") || name.endsWith(".pptx")) {
        assetType = "slides";
      } else if (name.endsWith(".doc") || name.endsWith(".docx") || name.endsWith(".txt")) {
        assetType = "document";
      } else if (file.type.includes("image") || name.endsWith(".png") || name.endsWith(".jpg") || name.endsWith(".jpeg") || name.endsWith(".gif") || name.endsWith(".svg")) {
        assetType = "image";
      }

      if (block.type === "video" && assetType !== "video") {
        toast({
          title: "Type Mismatch",
          description: "A Video block only accepts mp4/video files.",
          variant: "destructive"
        });
        return;
      }
      if (block.type === "slides" && assetType !== "slides") {
        toast({
          title: "Type Mismatch",
          description: "A Slides block only accepts ppt/pdf slide files.",
          variant: "destructive"
        });
        return;
      }
      if (block.type === "material" && assetType !== "document" && assetType !== "image") {
        toast({
          title: "Type Mismatch",
          description: "A Material block only accepts document or image files.",
          variant: "destructive"
        });
        return;
      }
      if (block.type === "image" && assetType !== "image") {
        toast({
          title: "Type Mismatch",
          description: "An Image block only accepts image files (PNG, JPG, SVG, GIF).",
          variant: "destructive"
        });
        return;
      }

      const newAsset: Asset = {
        id: `native-${Date.now()}`,
        title: file.name,
        type: assetType,
        size: "Local File",
        url: URL.createObjectURL(file),
        source: "local",
        createdAt: new Date().toISOString()
      };

      setLocalAssets((prev: Asset[]) => [...prev, newAsset]);
      linkAsset(block.id, newAsset);
    }
  };

  return (
    <div
      ref={setCanvasRef}
      id="canvas-dropzone"
      onDragOver={handleNativeDragOver}
      onDrop={(e) => handleNativeDrop(e, "canvas")}
      className={cn(
        "flex-1 flex flex-col h-full transition-all duration-300",
        viewMode === "preview" ? "bg-[#f8f1e6]" : "bg-[#FCF9F5]",
        (isDraggingOverCanvas || isCanvasOver) && "border-dashed border-4 border-[#B24531]/40 bg-[#B24531]/5"
      )}
    >
      <div className="flex flex-col h-full">
        <ScrollArea className="flex-1">
          {/* 1. Optional Video Player */}
          {activeSubModule.type === 'learning' && !activeSubModule.isModuleQuiz && (
            activeSubModule.videoAssetId ? (
              <div
                ref={setVideoRef}
                id="video-dropzone"
                className={cn(
                  "w-full aspect-video bg-[#0D0D0D] relative flex flex-col items-center justify-center group/player overflow-hidden transition-all border-b border-black/10",
                  isVideoOver && "ring-4 ring-inset ring-[#B24531]"
                )}
              >
                {isPlayerActive ? (
                  <div className="w-full h-full relative z-20 bg-black animate-in fade-in duration-500">
                    <video
                      src={allAssets.find((a: Asset) => a.id === activeSubModule.videoAssetId)?.url}
                      controls
                      autoPlay
                      className="w-full h-full object-contain"
                    />
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setIsPlayerActive(false)}
                      className="absolute top-4 left-4 z-50 bg-black/40 hover:bg-black/60 text-white border-none rounded-full px-4 h-9 backdrop-blur-md"
                    >
                      <ArrowLeft className="w-4 h-4 mr-2" />
                      Close Player
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10" />
                    <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1633356122544-f134324a6cee?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center opacity-30 group-hover:scale-105 transition-transform duration-1000" />
                    <div
                      onClick={() => setIsPlayerActive(true)}
                      className="w-20 h-20 bg-[#B24531] rounded-3xl flex items-center justify-center shadow-2xl relative z-20 cursor-pointer hover:bg-orange-500 transition-all active:scale-95 group-hover/player:scale-110"
                    >
                      <div className="w-0 h-0 border-t-[12px] border-t-transparent border-l-[18px] border-l-white border-b-[12px] border-b-transparent ml-1" />
                    </div>
                    <div className="absolute bottom-8 left-8 z-20 space-y-2">
                      <Badge className="bg-[#B24531]/10 text-white border-[#B24531] backdrop-blur-md font-black uppercase tracking-widest text-[10px]">VIDEO LINKED</Badge>
                      <h3 className="text-white text-3xl font-black tracking-tight drop-shadow-lg">
                        {allAssets.find((a: Asset) => a.id === activeSubModule.videoAssetId)?.title || "Developing Lesson..."}
                      </h3>
                    </div>
                  </>
                )}
                {viewMode === "edit" && (
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      setIsPlayerActive(false);
                      linkVideoToSubModule(null);
                    }}
                    className="!absolute top-4 right-4 !z-[100] no-default-hover-elevate rounded-full shadow-2xl bg-red-600 hover:bg-red-700 text-white border-2 border-white/40 hover:scale-110 active:scale-95 transition-all w-11 h-11"
                  >
                    <Trash2 className="w-5 h-5 fill-white/10" />
                  </Button>
                )}
              </div>
            ) : (
              viewMode === "edit" && (
                <div
                  ref={setVideoRef}
                  id="video-dropzone"
                  onDragOver={handleNativeDragOver}
                  onDrop={(e) => handleNativeDrop(e, "video")}
                  className={cn(
                    "mx-12 mt-8 p-12 rounded-[2.5rem] border-2 border-dashed border-[#1E3A47]/10 flex flex-col items-center justify-center gap-4 group/drop transition-all hover:border-[#B24531]/40 hover:bg-[#B24531]/5 bg-white/40 shadow-sm",
                    isVideoOver && "border-[#B24531] bg-[#B24531]/10"
                  )}
                >
                  <div className="w-16 h-16 rounded-2xl bg-[#1E3A47]/5 flex items-center justify-center text-[#1E3A47]/10 group-hover/drop:text-[#B24531]/40 transition-colors">
                    <Video className="w-8 h-8" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-black text-[#1E3A47]">Drop Lesson Video (Optional)</p>
                    <p className="text-[10px] uppercase font-bold text-[#1E3A47]/30 tracking-widest mt-1">Drag here to link a video to this submodule</p>
                  </div>
                </div>
              )
            )
          )}

          {/* 1.5. Primary Slide Player */}
          {activeSubModule.type === 'learning' && !activeSubModule.isModuleQuiz && (
            activeSubModule.slidesAssetId ? (
              <div
                ref={setSlidesRef}
                id="slides-dropzone"
                className={cn(
                  "relative",
                  isSlidesOver && "ring-4 ring-inset ring-[#B24531]"
                )}
              >
                <SlidePlayer
                  asset={allAssets.find((a: Asset) => a.id === activeSubModule.slidesAssetId) || { id: activeSubModule.slidesAssetId, title: "Preparing Slide Deck...", type: 'slides', url: '', size: '', createdAt: '', source: 'local' }}
                  viewMode={viewMode}
                />
                {viewMode === "edit" && (
                  <Button
                    variant="destructive"
                    size="icon"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      linkSlidesToSubModule(null);
                    }}
                    className="!absolute top-4 right-4 !z-[100] no-default-hover-elevate rounded-full shadow-2xl bg-red-600 hover:bg-red-700 text-white border-2 border-white/40 hover:scale-110 active:scale-95 transition-all w-11 h-11"
                  >
                    <Trash2 className="w-5 h-5 fill-white/10" />
                  </Button>
                )}
              </div>
            ) : (
              viewMode === "edit" && (
                <div
                  ref={setSlidesRef}
                  id="slides-dropzone"
                  onDragOver={handleNativeDragOver}
                  onDrop={(e) => handleNativeDrop(e, "slides")}
                  className={cn(
                    "mx-12 mt-8 p-12 rounded-[2.5rem] border-2 border-dashed border-[#1E3A47]/10 flex flex-col items-center justify-center gap-4 group/drop transition-all hover:border-[#B24531]/40 hover:bg-[#B24531]/5 bg-white/40 shadow-sm",
                    isSlidesOver && "border-[#B24531] bg-[#B24531]/10"
                  )}
                >
                  <div className="w-16 h-16 rounded-2xl bg-[#1E3A47]/5 flex items-center justify-center text-[#1E3A47]/10 group-hover/drop:text-[#B24531]/40 transition-colors">
                    <Presentation className="w-8 h-8" />
                  </div>
                  <div className="text-center">
                    <p className="text-sm font-black text-[#1E3A47]">Drop Lesson Slide Deck (Optional)</p>
                    <p className="text-[10px] uppercase font-bold text-[#1E3A47]/30 tracking-widest mt-1">Drag here to link a PDF/PPT to this submodule</p>
                  </div>
                </div>
              )
            )
          )}

          {/* 2. Content Area */}
          <div className={cn(
            "p-6 lg:p-12 relative z-30",
            viewMode === "preview" && "pt-4"
          )}>
            <div className="w-full space-y-12 pb-24 px-8 pt-8">
              <Card className={cn(
                "p-10 lg:p-14 rounded-[3rem] border-none shadow-[0_30px_70px_rgba(0,0,0,0.06)] overflow-hidden relative group",
                viewMode === "preview" ? "bg-transparent shadow-none p-4 lg:p-8" : "bg-white"
              )}>
                <div className="flex flex-col md:flex-row items-start justify-between gap-6 mb-12">
                  <div className="space-y-4 flex-1">
                    <span className="text-[11px] font-black uppercase tracking-[0.3em] text-[#1E3A47]/40">
                      {activeModule?.title}
                    </span>
                    <h2 className={cn(
                      "font-black tracking-tighter leading-tight drop-shadow-sm",
                      viewMode === "preview" ? "text-6xl text-[#000000]" : "text-5xl text-[#1E3A47]"
                    )}>
                      {activeSubModule.title}
                    </h2>
                  </div>
                </div>

                <div className={cn(
                  "space-y-12 pt-12 border-t border-[#1E3A47]/5",
                  viewMode === "preview" && "pt-4 border-none space-y-8"
                )}>
                  {/* Learning Content Rendering */}
                  {activeSubModule.type === "learning" && activeSubModule.content.map((block: ContentBlock, idx: number) => (
                    <div key={block.id} className="relative group/global-block">
                      {/* Left Reordering Rail */}
                      {viewMode === "edit" && !activeSubModule.isModuleQuiz && (
                        <div className="absolute -left-12 top-0 bottom-0 w-8 flex flex-col items-center py-8 opacity-0 group-hover/global-block:opacity-100 transition-opacity">
                          <div className="w-px h-full bg-gradient-to-b from-transparent via-[#B24531]/20 to-transparent absolute left-1/2 -translate-x-1/2" />
                          <div className="flex flex-col gap-2 relative z-10">
                            <button
                              onClick={() => moveBlock(activeSubModule.id, block.id, "up")}
                              disabled={idx === 0}
                              className="w-8 h-8 rounded-full bg-white shadow-lg border border-[#1E3A47]/5 flex items-center justify-center text-[#1E3A47]/40 hover:text-[#B24531] disabled:opacity-20 transition-all hover:scale-110 active:scale-95"
                            >
                              <ArrowLeft className="w-4 h-4 rotate-90" />
                            </button>
                            <button
                              onClick={() => moveBlock(activeSubModule.id, block.id, "down")}
                              disabled={idx === activeSubModule.content.length - 1}
                              className="w-8 h-8 rounded-full bg-white shadow-lg border border-[#1E3A47]/5 flex items-center justify-center text-[#1E3A47]/40 hover:text-[#B24531] disabled:opacity-20 transition-all hover:scale-110 active:scale-95"
                            >
                              <ArrowRight className="w-4 h-4 rotate-90" />
                            </button>
                          </div>
                        </div>
                      )}

                      <DroppableContentBlock
                        block={block}
                        onNativeDrop={handleBlockNativeDrop}
                      >
                        {viewMode === "preview" ? (
                          <div className={cn(
                            "transition-all",
                            block.type === "material" ? "prose prose-base max-w-none text-[#2c3e50] bg-white p-8 sm:p-12 rounded-[3rem] border border-[#e8e1d8] shadow-[0_20px_60px_rgba(0,0,0,0.08)]" : "space-y-4"
                          )}>
                            {block.type === "material" ? (
                              <div className="space-y-8">
                                {((): MaterialSection[] => {
                                  if (!block.content) return [];
                                  try {
                                    const parsed = JSON.parse(block.content);
                                    return Array.isArray(parsed) ? parsed : [{ id: 'legacy', type: 'text', value: block.content }];
                                  } catch (e) {
                                    return [{ id: 'legacy', type: 'text', value: block.content }];
                                  }
                                })().map(section => (
                                  <div key={section.id}>
                                    {section.type === "text" ? (
                                      <ReactMarkdown
                                        remarkPlugins={[remarkGfm]}
                                        rehypePlugins={[rehypeRaw, rehypeSanitize]}
                                        components={studyMarkdownComponents}
                                      >
                                        {section.value || ""}
                                      </ReactMarkdown>
                                    ) : section.assetId && (
                                      <div className="rounded-[2.5rem] overflow-hidden shadow-2xl shadow-[#1E3A47]/10 border border-[#1E3A47]/5 bg-white">
                                        <img
                                          src={allAssets?.find((a: Asset) => a.id === section.assetId)?.url}
                                          className="w-full h-auto object-contain max-h-[800px]"
                                          alt="Lesson Media"
                                        />
                                      </div>
                                    )}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="space-y-4">
                                <h4 className="font-black text-[#1E3A47] text-xl tracking-tight mb-4">{block.title}</h4>

                                {block.assetId && block.type === "video" && (
                                  <div className="aspect-video bg-black rounded-[2rem] overflow-hidden relative group/v shadow-lg border border-[#1E3A47]/5">
                                    <video
                                      key={block.assetId}
                                      src={allAssets.find((a: Asset) => a.id === block.assetId)?.url}
                                      controls
                                      className="w-full h-full object-contain"
                                    />
                                  </div>
                                )}

                                {block.type === "quiz" && (
                                  <div className="mt-8">
                                    <QuizModuleEditor
                                      data={block.content ? JSON.parse(block.content) : { questions: [] }}
                                      viewMode={viewMode}
                                      onUpdate={(newData: any) => updateBlockContent(block.id, JSON.stringify(newData))}
                                    />
                                  </div>
                                )}

                                {block.assetId && block.type === "slides" && (
                                  <SlidePlayer
                                    asset={allAssets.find((a: Asset) => a.id === block.assetId) || { id: block.assetId, title: block.title, type: 'slides', url: '', size: '', createdAt: '', source: 'local' }}
                                    viewMode={viewMode}
                                  />
                                )}

                                {block.assetId && block.type === "image" && (
                                  <div className="mt-6 rounded-[2rem] overflow-hidden shadow-lg border border-[#1E3A47]/5 bg-white relative group/img">
                                    <img
                                      src={allAssets.find((a: Asset) => a.id === block.assetId)?.url}
                                      alt={block.title}
                                      className={cn(
                                        "w-full h-auto object-contain max-h-[600px] transition-transform duration-500",
                                        viewMode === 'preview' ? "hover:scale-105" : ""
                                      )}
                                    />
                                    {viewMode === 'edit' && (
                                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                                        <Button variant="outline" className="bg-white border-none text-[10px] font-black uppercase tracking-widest px-6" onClick={() => (window as any).setPreviewAsset(allAssets.find((a: Asset) => a.id === block.assetId))}>
                                          Full Screen Preview
                                        </Button>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {block.type === "simulation" && (
                                  <SimulationEditor
                                    content={block.content ? JSON.parse(block.content) : null}
                                    onUpdate={(newContent: any) => updateBlockContent(block.id, JSON.stringify(newContent))}
                                    viewMode={viewMode}
                                  />
                                )}
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-col gap-4 p-8 rounded-[2rem] border border-[#1E3A47]/5 hover:border-[#B24531]/20 bg-[#FFF5EC]/30 transition-all hover:shadow-xl hover:shadow-[#B24531]/5 group/item">
                            <div className="flex items-start gap-6">
                              <div className={cn(
                                "w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 shadow-lg",
                                block.type === "video" && "bg-amber-100 text-amber-600 shadow-amber-900/5",
                                block.type === "material" && "bg-blue-100 text-blue-600 shadow-blue-900/5",
                                block.type === "slides" && "bg-emerald-100 text-emerald-600 shadow-emerald-900/5",
                                block.type === "simulation" && "bg-purple-100 text-purple-600 shadow-purple-900/5",
                                block.type === "image" && "bg-indigo-100 text-indigo-600 shadow-indigo-900/5"
                              )}>
                                {block.type === "video" && <FileVideo className="w-6 h-6" />}
                                {block.type === "material" && <Type className="w-6 h-6" />}
                                {block.type === "slides" && <Presentation className="w-6 h-6" />}
                                {block.type === "simulation" && <HelpCircle className="w-6 h-6" />}
                                {block.type === "image" && <ImageIcon className="w-6 h-6" />}
                              </div>

                              <div className="flex-1 space-y-1">
                                <div className="flex items-center justify-between">
                                  {editingBlockId === block.id ? (
                                    <div className="flex items-center gap-2 flex-1 mr-4">
                                      <input
                                        value={tempBlockTitle}
                                        onChange={(e) => setTempBlockTitle(e.target.value)}
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter") confirmEditingBlock(block.id);
                                          if (e.key === "Escape") cancelEditingBlock();
                                        }}
                                        autoFocus
                                        className="bg-transparent font-black text-[#1E3A47] text-xl focus:outline-none w-full border-b-2 border-[#B24531] pb-1"
                                      />
                                    </div>
                                  ) : (
                                    <div className="flex items-center gap-2 group/title">
                                      <h4 className="font-black text-[#1E3A47] text-xl tracking-tight">{block.title}</h4>
                                      <button onClick={() => startEditingBlock(block)} className="opacity-0 group-hover/item:opacity-100 text-[#1E3A47]/20 hover:text-[#B24531] transition-all p-1">
                                        <Edit2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  )}
                                  {!activeSubModule.isModuleQuiz && (
                                    <button onClick={() => removeBlock(block.id)} className="opacity-0 group-hover/item:opacity-40 hover:text-red-500 transition-all">
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  )}
                                </div>
                                <p className="text-[10px] font-black uppercase text-[#1E3A47]/30 tracking-widest">{block.type}</p>

                                {block.assetId && (
                                  <div className="flex items-center gap-3 mt-3">
                                    <div className="flex items-center gap-2 py-1.5 px-4 bg-emerald-50 rounded-xl w-fit group/linked border border-emerald-100">
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                      <span className="text-[10px] font-black text-emerald-700 uppercase tracking-widest">
                                        {allAssets.find((a: Asset) => a.id === block.assetId)?.title || "File Linked"}
                                      </span>
                                    </div>
                                    <button
                                      onClick={() => linkAsset(block.id, null)}
                                      className="text-red-400 hover:text-red-600 transition-colors p-1 bg-red-50 rounded-lg opacity-0 group-hover/item:opacity-100"
                                    >
                                      <XIcon className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Material Editor */}
                            {block.type === "material" && (
                              <MaterialEditor
                                block={block}
                                updateBlockContent={updateBlockContent}
                                blockModes={blockModes}
                                setBlockModes={setBlockModes}
                                viewMode={viewMode}
                                allAssets={allAssets}
                                setLocalAssets={setLocalAssets}
                                linkAsset={linkAsset}
                              />
                            )}

                            {/* Quiz Block Editor */}
                            {block.type === "quiz" && (
                              <div className="mt-6">
                                <QuizModuleEditor
                                  data={block.content ? JSON.parse(block.content) : { questions: [] }}
                                  viewMode={viewMode}
                                  onUpdate={(newData: any) => updateBlockContent(block.id, JSON.stringify(newData))}
                                />
                              </div>
                            )}

                            {/* Simulation / Specialized Editor */}
                            {block.type === "simulation" && (
                              <SimulationEditor
                                content={block.content ? JSON.parse(block.content) : null}
                                onUpdate={(newContent: any) => updateBlockContent(block.id, JSON.stringify(newContent))}
                              />
                            )}

                            {/* Media Blocks Visualization */}
                            {(block.type === "video" || block.type === "slides" || block.type === "image") && !block.assetId && (
                              <label className="mt-6 h-48 bg-white/40 border-2 border-dashed border-[#1E3A47]/10 rounded-3xl flex flex-col items-center justify-center gap-4 cursor-pointer hover:border-[#B24531]/40 hover:bg-[#B24531]/5 transition-all group/upload">
                                <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-[#1E3A47]/20 group-hover/upload:text-[#B24531] transition-colors shadow-sm">
                                  {block.type === "video" ? <Video className="w-6 h-6" /> : block.type === "image" ? <ImageIcon className="w-6 h-6" /> : <Presentation className="w-6 h-6" />}
                                </div>
                                <div className="text-center">
                                  <p className="text-sm font-black text-[#1E3A47]">Click or Drop {block.type.toUpperCase()}</p>
                                  <p className="text-[9px] font-bold text-[#1E3A47]/30 uppercase tracking-[0.2em] mt-1">{block.type === "video" ? "MP4, WebM (Max 5G)" : block.type === "image" ? "PNG, JPG, SVG, GIF" : "PDF, PPTX"}</p>
                                </div>
                                <input
                                  type="file"
                                  className="hidden"
                                  accept={block.type === "video" ? "video/*" : block.type === "image" ? "image/*" : ".pdf,.ppt,.pptx"}
                                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                    if (e.target.files?.[0]) {
                                      const file = e.target.files[0];
                                      if (block.type === 'slides' && (!file.name.toLowerCase().endsWith('.ppt') && !file.name.toLowerCase().endsWith('.pptx') && !file.name.toLowerCase().endsWith('.pdf'))) {
                                        toast({ title: "Invalid File", description: "This block only accepts PPT, PPTX or PDF files.", variant: "destructive" });
                                        return;
                                      }
                                      if (block.type === 'image' && !file.type.includes('image')) {
                                        toast({ title: "Invalid File", description: "This block only accepts image files.", variant: "destructive" });
                                        return;
                                      }
                                      const newAsset: Asset = {
                                        id: `native-${Date.now()}`,
                                        title: file.name,
                                        type: block.type === 'video' ? 'video' : (block.type === 'material' ? 'document' : (block.type === 'image' ? 'image' : 'slides')),
                                        size: `${(file.size / (1024 * 1024)).toFixed(1)}MB`,
                                        url: URL.createObjectURL(file),
                                        source: 'local',
                                        createdAt: new Date().toISOString()
                                      };
                                      setLocalAssets((prev: Asset[]) => [...prev, newAsset]);
                                      linkAsset(block.id, newAsset);
                                    }
                                  }}
                                />
                              </label>
                            )}

                            {block.assetId && block.type === "video" && (
                              <div className="mt-6 aspect-video bg-black rounded-[2rem] overflow-hidden relative group/v shadow-lg border border-[#1E3A47]/5">
                                <video
                                  key={block.assetId}
                                  src={allAssets.find((a: Asset) => a.id === block.assetId)?.url}
                                  controls
                                  className="w-full h-full object-contain"
                                />
                              </div>
                            )}

                            {block.assetId && block.type === "slides" && (
                              <div className="mt-6">
                                <SlidePlayer
                                  asset={allAssets.find((a: Asset) => a.id === block.assetId) || { id: block.assetId, title: block.title, type: 'slides', url: '', size: '', createdAt: '', source: 'local' }}
                                  viewMode={viewMode}
                                />
                              </div>
                            )}

                            {block.assetId && block.type === "image" && (
                              <div className="mt-6 rounded-[2rem] overflow-hidden shadow-lg border border-[#1E3A47]/5 bg-white relative group/img">
                                <img
                                  src={allAssets.find((a: Asset) => a.id === block.assetId)?.url}
                                  alt={block.title}
                                  className={cn(
                                    "w-full h-auto object-contain max-h-[600px] transition-transform duration-500",
                                    viewMode === 'preview' ? "hover:scale-105" : ""
                                  )}
                                />
                                {viewMode === 'edit' && (
                                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                                    <Button variant="outline" className="bg-white border-none text-[10px] font-black uppercase tracking-widest px-6" onClick={() => (window as any).setPreviewAsset(allAssets.find((a: Asset) => a.id === block.assetId))}>
                                      Full Screen Preview
                                    </Button>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </DroppableContentBlock>
                    </div>
                  ))}

                  {/* Block Inserter */}
                  {activeSubModule.type === "learning" && !activeSubModule.isModuleQuiz && viewMode === "edit" && (
                    <div className="flex flex-col items-center gap-8 py-12 group/inserter">
                      <div className="w-px h-16 bg-gradient-to-b from-transparent via-[#1E3A47]/10 to-transparent" />
                      <div className="flex flex-wrap justify-center gap-4">
                        {[
                          { type: "video" as const, label: "Add Video", icon: Video, color: "hover:text-amber-600 hover:bg-amber-50" },
                          { type: "material" as const, label: "Add Material", icon: Type, color: "hover:text-blue-600 hover:bg-blue-50" },
                          { type: "slides" as const, label: "Add slides", icon: LayoutIcon, color: "hover:text-emerald-600 hover:bg-emerald-50" },
                          { type: "image" as const, label: "Add Image", icon: ImageIcon, color: "hover:text-amber-600 hover:bg-amber-50" },
                          { type: "quiz" as const, label: "Add Quiz", icon: CheckSquare, color: "hover:text-amber-600 hover:bg-amber-50" },
                          { type: "simulation" as const, label: "Simulation", icon: Dna, color: "hover:text-purple-600 hover:bg-purple-50" },
                        ].filter(item => {
                          // In final assessment modules, we only allow one primary quiz block
                          if (activeSubModule.isModuleQuiz && item.type === "quiz") {
                            return !activeSubModule.content.some((b: ContentBlock) => b.type === "quiz");
                          }
                          return true;
                        }).map((item) => (
                          <Button
                            key={item.label}
                            variant="outline"
                            onClick={() => addContentBlock(item.type)}
                            className={cn(
                              "rounded-2xl border-[#1E3A47]/10 text-[#1E3A47]/40 bg-white h-14 px-8 shadow-sm transition-all text-xs font-black uppercase tracking-widest",
                              item.color,
                              "hover:border-current hover:scale-105 active:scale-95"
                            )}
                          >
                            <item.icon className="w-4 h-4 mr-3" />
                            {item.label}
                          </Button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </Card>
            </div>
          </div>
        </ScrollArea>
      </div>
    </div>
  );
}
