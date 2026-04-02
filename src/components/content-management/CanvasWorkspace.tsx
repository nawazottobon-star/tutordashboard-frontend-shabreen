import { useState, useRef } from "react";
import { useDroppable } from "@dnd-kit/core";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Video, Presentation, HelpCircle, FileVideo, Type, Layout as LayoutIcon, FileText as FileTextIcon, Trash2, CheckCircle2, X as XIcon, Bold, Italic, Heading1, List, Dna, Edit2, Check, AlertCircle, ArrowLeft, ArrowRight, ChevronRight } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";

import { ContentBlock, Asset } from "./types";
import { colorSchema, MOCK_ASSETS } from "./mockData";
import { SwiperSlider } from "@/components/ui/SwiperSlider";
import { QuizModuleEditor } from "./QuizModuleEditor";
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

function MaterialEditor({ block, updateBlockContent, blockModes, setBlockModes, viewMode = "edit" }: any) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isPreview = viewMode === "preview" || blockModes[block.id] === "preview";

  const applyFormat = (prefix: string, suffix: string = "", placeholder: string = "text") => {
    if (viewMode === "preview") return;
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const currentText = block.content || "";
    const selectedText = currentText.substring(start, end) || placeholder;

    const newText =
      currentText.substring(0, start) +
      prefix + selectedText + suffix +
      currentText.substring(end);

    updateBlockContent(block.id, newText);

    // Restore focus and selection
    setTimeout(() => {
      textarea.focus();
      const newSelectionStart = start + prefix.length;
      const newSelectionEnd = newSelectionStart + selectedText.length;
      textarea.setSelectionRange(newSelectionStart, newSelectionEnd);
    }, 0);
  };

  return (
    <div className={cn("space-y-4", viewMode === "edit" ? "mt-6" : "mt-0")}>
      {viewMode === "edit" && (
        <div className="flex items-center justify-between bg-white/60 backdrop-blur-sm p-2 rounded-2xl border border-[#1E3A47]/5">
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" className="w-9 h-9 rounded-xl hover:bg-white text-[#1E3A47]" onClick={() => applyFormat("**", "**", "bold")}>
              <Bold className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" className="w-9 h-9 rounded-xl hover:bg-white text-[#1E3A47]" onClick={() => applyFormat("*", "*", "italic")}>
              <Italic className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" className="w-9 h-9 rounded-xl hover:bg-white text-[#1E3A47]" onClick={() => applyFormat("\n# ", "", "Heading")}>
              <Heading1 className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" className="w-9 h-9 rounded-xl hover:bg-white text-[#1E3A47]" onClick={() => applyFormat("\n- ", "", "list item")}>
              <List className="w-4 h-4" />
            </Button>
            <div className="w-px h-5 bg-[#1E3A47]/10 mx-2" />
            {["#B24531", "#1E3A47", "#D97706", "#059669"].map(cp => (
              <button
                key={cp}
                onClick={() => applyFormat(`<span style="color: ${cp}">`, '</span>', 'colored text')}
                className="w-5 h-5 rounded-full border-2 border-white hover:scale-125 transition-all shadow-sm"
                style={{ backgroundColor: cp }}
              />
            ))}
          </div>
          <div className="flex bg-[#1E3A47]/5 p-1 rounded-xl">
            <button
              onClick={() => setBlockModes((prev: any) => ({ ...prev, [block.id]: "edit" }))}
              className={cn(
                "px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all",
                (blockModes[block.id] || "edit") === "edit" ? "bg-white text-[#1E3A47] shadow-lg shadow-[#1E3A47]/5" : "text-[#1E3A47]/40 hover:text-[#1E3A47]"
              )}
            >
              Draft
            </button>
            <button
              onClick={() => setBlockModes((prev: any) => ({ ...prev, [block.id]: "preview" }))}
              className={cn(
                "px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all",
                blockModes[block.id] === "preview" ? "bg-white text-[#1E3A47] shadow-lg shadow-[#1E3A47]/5" : "text-[#1E3A47]/40 hover:text-[#1E3A47]"
              )}
            >
              Final
            </button>
          </div>
        </div>
      )}

      <div className={cn("relative", !isPreview ? "min-h-[250px]" : "min-h-0")}>
        {!isPreview ? (
          <textarea
            ref={textareaRef}
            value={block.content || ""}
            onChange={(e) => updateBlockContent(block.id, e.target.value)}
            placeholder="Unleash the knowledge..."
            className="w-full min-h-[350px] p-8 bg-white/80 rounded-3xl border-none focus:ring-2 focus:ring-[#B24531]/20 text-base font-medium resize-none shadow-inner leading-relaxed text-[#1E3A47]"
          />
        ) : (
          <div className={cn(
            "w-full overflow-auto prose prose-slate prose-headings:font-black prose-headings:tracking-tighter prose-p:text-[#1E3A47]/80 prose-p:leading-[1.8] max-w-none transition-all rounded-3xl",
            viewMode === "preview"
              ? "p-6 border-none shadow-none bg-white min-h-0 mt-4"
              : "p-10 lg:p-14 bg-white border border-[#1E3A47]/5 shadow-sm min-h-[350px]"
          )}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              rehypePlugins={[rehypeRaw, [rehypeSanitize, colorSchema] as any]}
            >
              {block.content || "_Start typing to see the magic..._"}
            </ReactMarkdown>
          </div>
        )}
      </div>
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
  
  const isPDF = asset.url && (
    asset.url.toLowerCase().endsWith(".pdf") || 
    (asset.url.startsWith("blob:") && asset.title.toLowerCase().endsWith(".pdf")) ||
    (asset.type === 'slides' && asset.title.toLowerCase().endsWith('.pdf'))
  );
  
  const isPPT = asset.url && (
    asset.url.toLowerCase().endsWith(".ppt") || 
    asset.url.toLowerCase().endsWith(".pptx") ||
    (asset.url.startsWith("blob:") && (asset.title.toLowerCase().endsWith(".ppt") || asset.title.toLowerCase().endsWith(".pptx")))
  );
  
  const isExternal = asset.url && asset.url.startsWith("http") && !asset.url.includes("localhost");
  const isLocal = asset.url && asset.url.startsWith("blob:");
  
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
        {!asset.url ? (
          <div className="flex flex-col items-center justify-center gap-4 text-white/40">
             <div className="w-16 h-16 rounded-3xl bg-white/5 flex items-center justify-center animate-pulse">
                <Presentation className="w-8 h-8" />
             </div>
             <div className="text-center space-y-1">
                <p className="text-xs font-black uppercase tracking-[0.2em]">Preparing Presentation</p>
                <p className="text-[10px] font-medium opacity-50 tracking-tight">Syncing your local assets to the workspace...</p>
             </div>
          </div>
        ) : (isPDF && isLocal) ? (
          <iframe 
            key={`${asset.id}-${currentPage}`}
            src={asset.url} 
            className="w-full h-full border-none bg-white"
            title="Local PDF Viewer"
          />
        ) : isExternal ? (
          <iframe 
            key={`${asset.id}-${currentPage}`}
            src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(asset.url)}`} 
            className="w-full h-full border-none bg-white"
            title="Microsoft Office Online Viewer"
          />
        ) : (
          /* Swiper-Powered Premium PPTX Simulation */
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
      <div className="h-10 bg-[#333333] flex items-center justify-between px-4 shrink-0 shadow-[0_-4px_10px_rgba(0,0,0,0.3)]">
        {/* Left Section: Brand Icon */}
        <div className="flex items-center">
          <div className="w-5 h-5 text-[#B24531] flex items-center justify-center">
             <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                <path d="M7 18h10V6H7v12zm0 1c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2v11c0 1.1-.9 2-2 2H7zm0-15h10v1H7V4zm0 14h10v1H7v-1z"/>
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
  viewMode = "edit",
  allAssets,
  setLocalAssets
}: any) {
  const { toast } = useToast();
  const [blockModes, setBlockModes] = useState<Record<string, "edit" | "preview">>({});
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

  const handleNativeDrop = (e: React.DragEvent, dropzoneType: "video" | "slides" | "canvas") => {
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

      let assetType: "video" | "slides" | "document" = "document";
      const name = file.name.toLowerCase();
      if (file.type.includes("video") || name.endsWith(".mp4") || name.endsWith(".webm") || name.endsWith(".mov")) {
        assetType = "video";
      } else if (name.endsWith(".pdf") || name.endsWith(".ppt") || name.endsWith(".pptx")) {
        assetType = "slides";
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
        const blockType = newAsset.type === "video" ? "video" : (newAsset.type === "document" ? "material" : "slides");
        addContentBlock(blockType, newAsset);
      }
    }
  };

  const handleBlockNativeDrop = (e: React.DragEvent, block: ContentBlock) => {
    e.preventDefault();
    e.stopPropagation();

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];

      let assetType: "video" | "slides" | "document" = "document";
      const name = file.name.toLowerCase();
      if (file.type.includes("video") || name.endsWith(".mp4") || name.endsWith(".webm") || name.endsWith(".mov")) {
        assetType = "video";
      } else if (name.endsWith(".pdf") || name.endsWith(".ppt") || name.endsWith(".pptx")) {
        assetType = "slides";
      } else if (name.endsWith(".doc") || name.endsWith(".docx") || name.endsWith(".txt")) {
        assetType = "document";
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
      if (block.type === "material" && assetType !== "document") {
        toast({
          title: "Type Mismatch",
          description: "A Material block only accepts document files.",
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
          {activeSubModule.type === 'learning' && (
            activeSubModule.videoAssetId ? (
              <div
                ref={setVideoRef}
                id="video-dropzone"
                className={cn(
                  "w-full aspect-video bg-[#0D0D0D] relative flex flex-col items-center justify-center group/player overflow-hidden transition-all border-b border-black/10",
                  isVideoOver && "ring-4 ring-inset ring-[#B24531]"
                )}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent z-10" />
                <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1633356122544-f134324a6cee?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center opacity-30 group-hover:scale-105 transition-transform duration-1000" />
                <div className="w-20 h-20 bg-[#B24531] rounded-3xl flex items-center justify-center shadow-2xl relative z-20 cursor-pointer hover:bg-orange-500 transition-all active:scale-95">
                  <div className="w-0 h-0 border-t-[12px] border-t-transparent border-l-[18px] border-l-white border-b-[12px] border-b-transparent ml-1" />
                </div>
                <div className="absolute bottom-8 left-8 z-20 space-y-2">
                  <Badge className="bg-[#B24531]/10 text-white border-[#B24531] backdrop-blur-md font-black uppercase tracking-widest text-[10px]">VIDEO LINKED</Badge>
                  <h3 className="text-white text-3xl font-black tracking-tight drop-shadow-lg">
                    {allAssets.find((a: Asset) => a.id === activeSubModule.videoAssetId)?.title || "Developing Lesson..."}
                  </h3>
                </div>
                {viewMode === "edit" && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => linkVideoToSubModule({ id: "", title: "", type: "video", size: "", url: "" } as any)}
                    className="absolute top-6 right-6 z-20 text-white/40 hover:text-white hover:bg-white/10 rounded-xl"
                  >
                    <XIcon className="w-5 h-5" />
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
          {activeSubModule.type === 'learning' && (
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
                    variant="ghost"
                    size="icon"
                    onClick={() => linkSlidesToSubModule({ id: "", title: "", type: "slides", size: "", url: "" } as any)}
                    className="absolute top-6 right-6 z-30 text-white/40 hover:text-white hover:bg-white/10 rounded-xl"
                  >
                    <XIcon className="w-5 h-5" />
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
                  {activeSubModule.type === "learning" && activeSubModule.content.map((block: ContentBlock) => (
                    <DroppableContentBlock
                      key={block.id}
                      block={block}
                      onNativeDrop={handleBlockNativeDrop}
                    >
                      {viewMode === "preview" ? (
                        <div className={cn(
                          "transition-all",
                          block.type === "material" ? "prose prose-base max-w-none text-[#2c3e50] bg-white p-8 sm:p-12 rounded-[3rem] border border-[#e8e1d8] shadow-[0_20px_60px_rgba(0,0,0,0.08)]" : "space-y-4"
                        )}>
                          {block.type === "material" ? (
                             <ReactMarkdown
                               remarkPlugins={[remarkGfm]}
                               rehypePlugins={[rehypeRaw, rehypeSanitize]}
                               components={studyMarkdownComponents}
                             >
                               {block.content || ""}
                             </ReactMarkdown>
                          ) : (
                            <div className="space-y-4">
                               {block.type !== "material" && (
                                 <h4 className="font-black text-[#1E3A47] text-xl tracking-tight mb-4">{block.title}</h4>
                               )}
                               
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

                               {block.assetId && block.type === "slides" && (
                                  <SlidePlayer 
                                    asset={allAssets.find((a: Asset) => a.id === block.assetId) || { id: block.assetId, title: block.title, type: 'slides', url: '', size: '', createdAt: '', source: 'local' }} 
                                    viewMode={viewMode}
                                  />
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
                              block.type === "simulation" && "bg-purple-100 text-purple-600 shadow-purple-900/5"
                            )}>
                              {block.type === "video" && <FileVideo className="w-6 h-6" />}
                              {block.type === "material" && <Type className="w-6 h-6" />}
                              {block.type === "slides" && <Presentation className="w-6 h-6" />}
                              {block.type === "simulation" && <HelpCircle className="w-6 h-6" />}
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
                                <button onClick={() => removeBlock(block.id)} className="opacity-0 group-hover/item:opacity-40 hover:text-red-500 transition-all">
                                  <Trash2 className="w-4 h-4" />
                                </button>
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
                            />
                          )}

                          {/* Simulation / Specialized Editor */}
                          {block.type === "simulation" && (
                            <SimulationEditor
                              content={block.content ? JSON.parse(block.content) : null}
                              onUpdate={(newContent: any) => updateBlockContent(block.id, JSON.stringify(newContent))}
                            />
                          )}

                          {/* Media Blocks Visualization */}
                          {(block.type === "video" || block.type === "slides") && !block.assetId && (
                            <label className="mt-6 h-48 bg-white/40 border-2 border-dashed border-[#1E3A47]/10 rounded-3xl flex flex-col items-center justify-center gap-4 cursor-pointer hover:border-[#B24531]/40 hover:bg-[#B24531]/5 transition-all group/upload">
                              <div className="w-12 h-12 rounded-2xl bg-white flex items-center justify-center text-[#1E3A47]/20 group-hover/upload:text-[#B24531] transition-colors shadow-sm">
                                {block.type === "video" ? <Video className="w-6 h-6" /> : <Presentation className="w-6 h-6" />}
                              </div>
                              <div className="text-center">
                                <p className="text-sm font-black text-[#1E3A47]">Click or Drop {block.type.toUpperCase()}</p>
                                <p className="text-[9px] font-bold text-[#1E3A47]/30 uppercase tracking-[0.2em] mt-1">{block.type === "video" ? "MP4, WebM (Max 5G)" : "PDF, PPTX"}</p>
                              </div>
                              <input
                                type="file"
                                className="hidden"
                                accept={block.type === "video" ? "video/*" : ".pdf,.ppt,.pptx"}
                                onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
                                  if (e.target.files?.[0]) {
                                    const file = e.target.files[0];
                                    if (block.type === 'slides' && (!file.name.toLowerCase().endsWith('.ppt') && !file.name.toLowerCase().endsWith('.pptx') && !file.name.toLowerCase().endsWith('.pdf'))) {
                                      toast({ title: "Invalid File", description: "This block only accepts PPT, PPTX or PDF files.", variant: "destructive" });
                                      return;
                                    }
                                    const newAsset: Asset = { 
                                      id: `native-${Date.now()}`, 
                                      title: file.name, 
                                      type: block.type === 'video' ? 'video' : (block.type === 'material' ? 'document' : 'slides'), 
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
                        </div>
                      )}
                    </DroppableContentBlock>
                  ))}

                  {/* Quiz Module Editor (Dedicated View) */}
                  {activeSubModule.type === "quiz" && (
                    <QuizModuleEditor
                      data={activeSubModule.quizData || { questions: [] }}
                      viewMode={viewMode}
                      onUpdate={(newData) => updateQuizData(activeSubModule.id, newData)}
                    />
                  )}

                  {/* Block Inserter */}
                  {activeSubModule.type === "learning" && viewMode === "edit" && (
                    <div className="flex flex-col items-center gap-8 py-12 group/inserter">
                      <div className="w-px h-16 bg-gradient-to-b from-transparent via-[#1E3A47]/10 to-transparent" />
                      <div className="flex flex-wrap justify-center gap-4">
                        {[
                          { type: "video" as const, label: "Add Video", icon: Video, color: "hover:text-amber-600 hover:bg-amber-50" },
                          { type: "material" as const, label: "Add Material", icon: Type, color: "hover:text-blue-600 hover:bg-blue-50" },
                          { type: "slides" as const, label: "Add slides", icon: LayoutIcon, color: "hover:text-emerald-600 hover:bg-emerald-50" },
                          { type: "simulation" as const, label: "Simulation", icon: Dna, color: "hover:text-purple-600 hover:bg-purple-50" },
                        ].map((item) => (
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
