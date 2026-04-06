import { useState, useRef, useEffect } from "react";
import { useLocation } from "wouter";
import {
  DndContext,
  pointerWithin,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay,
  useDroppable
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useToast } from "@/hooks/use-toast";

import { Panel, PanelGroup, PanelResizeHandle, ImperativePanelHandle } from "react-resizable-panels";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

// Lucide
import { FileVideo, FileText as FileTextIcon, Layout as LayoutIcon, MonitorPlay, X, Presentation } from "lucide-react";

// Hooks and Data
import { useCourseBuilder } from "../../hooks/useCourseBuilder";
import { MOCK_ASSETS, MOCK_COURSE_FEEDBACK } from "./mockData";
import { Asset } from "./types";

// UI Components
import { Header } from "@/components/content-management/Header";
import { Sidebar } from "@/components/content-management/Sidebar";
import { CanvasWorkspace } from "@/components/content-management/CanvasWorkspace";
import { MediaLibrary } from "@/components/content-management/MediaLibrary";
import { DraggableResourceCard } from "@/components/content-management/DraggableResourceCard";
import { AuditLogSidebar } from "@/components/content-management/AuditLogSidebar";
import StudentPlayer from "@/components/final-view/StudentPlayer";

import { courseService, CourseData } from "@/lib/courseService";

export default function CourseBuilderIDE({ params }: { params: { courseId: string } }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  // 1. Course State (Simulated Backend)
  const [courseData, setCourseData] = useState<CourseData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load Course on Mount
  useEffect(() => {
    courseService.fetchCourseById(params.courseId).then(data => {
      if (data) {
        setCourseData(data);
      } else {
        toast({ title: "Course Not Found", description: "The requested course could not be loaded.", variant: "destructive" });
        setLocation("/admin");
      }
      setIsLoading(false);
    });
  }, [params.courseId, setLocation, toast]);

  const complexity = courseData?.complexity || "advanced"; 
  
  const {
    modules,
    setModules,
    activeSubModuleId,
    setActiveSubModuleId,
    activeModule,
    activeSubModule,
    expectedModuleCount,
    addModule,
    deleteModule,
    addSubModule,
    deleteSubModule,
    reorderSubModules,
    updateTitle,
    addContentBlock,
    removeBlock,
    linkVideoToSubModule,
    linkSlidesToSubModule,
    linkAsset,
    updateQuizData,
    updateBlockContent,
    updateBlockTitle,
    moveBlock
  } = useCourseBuilder(complexity, courseData?.modules);

  // Panel Refs
  const leftPanelRef = useRef<ImperativePanelHandle>(null);
  const rightPanelRef = useRef<ImperativePanelHandle>(null);
  const [isLeftCollapsed, setIsLeftCollapsed] = useState(false);
  const [isRightCollapsed, setIsRightCollapsed] = useState(false);

  // Drag State
  const [activeDragId, setActiveDragId] = useState<string | null>(null);
  const [activeDragAsset, setActiveDragAsset] = useState<Asset | null>(null);
  const [isDraggingOverCanvas, setIsDraggingOverCanvas] = useState(false);

  // Preview State
  const [previewAsset, setPreviewAsset] = useState<Asset | null>(null);
  const [isAuditLogOpen, setIsAuditLogOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"edit" | "preview">("edit");
  const [localAssets, setLocalAssets] = useState<Asset[]>([]);

  // Persistence handler
  const handleSave = async () => {
    if (!courseData) return;
    
    // 1. Merge local uploads into the persistent asset list
    // Filter for unique IDs to prevent duplicate entries if something went wrong
    const newAssets = localAssets.map(a => ({
      ...a,
      source: "cm" as const // Standardize source as 'cm' (Team Pool) once saved
    }));

    const updatedAssets = [...courseData.assets, ...newAssets];

    const updatedCourse: CourseData = {
      ...courseData,
      modules: modules,
      assets: updatedAssets
    };
    
    await courseService.saveCourse(updatedCourse);
    
    // 2. Clear local session assets as they are now in the course data
    setLocalAssets([]);
    
    // 3. Update the base courseData state to reflect the new persistent list
    setCourseData(updatedCourse);
    
    toast({ title: "Progress Saved", description: "Course content and new assets have been committed to local storage." });
  };

  // DND Handlers
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  if (isLoading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#FCF9F5] space-y-4">
        <Loader2 className="w-10 h-10 text-[#B24531] animate-spin" />
        <p className="text-sm font-black uppercase tracking-widest text-[#1E3A47]/40">Fetching Curriculum...</p>
      </div>
    );
  }
  
  // Combined asset library (Course-Specific + Local Session)
  const allAssets = [...(courseData?.assets || []), ...localAssets];
  
  const findAssetById = (id: string | null) => {
    if (!id) return null;
    return allAssets.find(a => a.id === id) || null;
  };

  const handleDragStart = (event: any) => {
    setActiveDragId(event.active.id);
    setActiveDragAsset(event.active.data.current?.asset);
  };

  const handleDragOver = (event: any) => {
    const { over } = event;
    const overId = over?.id;
    
    // Check if dragging over canvas, video, or slides dropzone
    if (overId === "canvas-dropzone" || overId === "video-dropzone" || overId === "slides-dropzone" || (typeof overId === 'string' && overId.startsWith("block-"))) {
      setIsDraggingOverCanvas(true);
    } else {
      setIsDraggingOverCanvas(false);
    }
  };

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    setActiveDragId(null);
    setActiveDragAsset(null);
    setIsDraggingOverCanvas(false);

    if (!over) return;

    const asset = active.data.current?.asset;
    if (!asset) return;

    const overId = over.id as string;

    if (overId === "video-dropzone") {
      if (asset.type !== "video") {
        toast({
          title: "Incompatible File",
          description: "Only video assets can be linked to the primary lesson player.",
          variant: "destructive"
        });
        return;
      }
      linkVideoToSubModule(asset);
    } else if (overId === "slides-dropzone") {
      if (asset.type !== "slides") {
        toast({
          title: "Incompatible File",
          description: "Only slide deck assets (PDF/PPT) can be linked to the primary lesson viewer.",
          variant: "destructive"
        });
        return;
      }
      linkSlidesToSubModule(asset);
    } else if (overId === "canvas-dropzone") {
      const blockType = asset.type === "video" ? "video" : (asset.type === "document" ? "material" : "slides");
      addContentBlock(blockType, asset);
    } else if (overId.startsWith("block-")) {
      const blockId = overId.replace("block-", "");
      const targetBlock = over.data.current?.block;
      
      if (targetBlock) {
        if (targetBlock.type === "video" && asset.type !== "video") {
          toast({
            title: "Type Mismatch",
            description: "Video blocks only accept video assets.",
            variant: "destructive"
          });
          return;
        }
        if (targetBlock.type === "slides" && asset.type !== "slides") {
          toast({
            title: "Type Mismatch",
            description: "Slide blocks only accept ppt/pdf slide assets.",
            variant: "destructive"
          });
          return;
        }
        if (targetBlock.type === "material" && asset.type !== "document" && asset.type !== "image") {
          toast({
            title: "Type Mismatch",
            description: "Material blocks accept documents and image assets.",
            variant: "destructive"
          });
          return;
        }
      }
      
      linkAsset(blockId, asset);
    }
  };

  const toggleLeftPanel = () => {
    if (leftPanelRef.current) {
      if (isLeftCollapsed) {
        leftPanelRef.current.resize(25);
        setIsLeftCollapsed(false);
      } else {
        leftPanelRef.current.collapse();
        setIsLeftCollapsed(true);
      }
    }
  };

  const toggleRightPanel = () => {
    if (rightPanelRef.current) {
      if (isRightCollapsed) {
        rightPanelRef.current.resize(20);
        setIsRightCollapsed(false);
      } else {
        rightPanelRef.current.collapse();
        setIsRightCollapsed(true);
      }
    }
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={pointerWithin}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className={cn(
        "flex flex-col h-screen overflow-hidden select-none transition-colors duration-300",
        viewMode === "preview" ? "bg-black" : "bg-[#FCF9F5]"
      )}>
        <Header 
          modules={modules}
          activeModule={activeModule}
          activeSubModule={activeSubModule}
          expectedModuleCount={expectedModuleCount}
          complexity={complexity}
          feedback={MOCK_COURSE_FEEDBACK.default}
          isLeftCollapsed={isLeftCollapsed}
          isRightCollapsed={isRightCollapsed}
          toggleLeftPanel={toggleLeftPanel}
          toggleRightPanel={toggleRightPanel}
          setLocation={setLocation}
          onSave={handleSave}
          onOpenAuditLog={() => setIsAuditLogOpen(true)}
          viewMode={viewMode}
          setViewMode={(mode: "edit" | "preview") => {
            setViewMode(mode);
            // Auto collapse/expand panels based on mode
            if (mode === 'preview') {
              if (rightPanelRef.current) rightPanelRef.current.collapse();
            } else {
              if (rightPanelRef.current) rightPanelRef.current.expand();
            }
          }}
        />

        <div className="flex-1 min-h-0 relative">
          {viewMode === "preview" ? (
            <div className="h-full bg-[#f8f1e6] animate-in fade-in duration-500">
              <StudentPlayer 
                courseData={{
                  title: activeModule?.title || "Course Preview",
                  modules: modules,
                  assets: allAssets
                }} 
                initialSubModuleId={activeSubModuleId || undefined}
              />
              <div className="absolute top-6 right-6 z-[100]">
                <Button 
                  onClick={() => setViewMode("edit")}
                  className="bg-black/80 hover:bg-black text-white border-none rounded-full px-6 py-5 shadow-2xl backdrop-blur-md font-black uppercase tracking-widest text-[10px]"
                >
                  Return to Builder
                </Button>
              </div>
            </div>
          ) : (
            <PanelGroup direction="horizontal">
              {/* 1. Sidebar Panel */}
              <Panel
                ref={leftPanelRef}
                defaultSize={25}
                minSize={15}
                collapsible
                onCollapse={() => setIsLeftCollapsed(true)}
                onExpand={() => setIsLeftCollapsed(false)}
                className="bg-[#111111]"
              >
                <Sidebar 
                  modules={modules}
                  complexity={complexity}
                  expectedModuleCount={expectedModuleCount}
                  activeSubModuleId={activeSubModuleId}
                  setActiveSubModuleId={setActiveSubModuleId}
                  addModule={addModule}
                  deleteModule={deleteModule}
                  addSubModule={addSubModule}
                  deleteSubModule={deleteSubModule}
                  reorderSubModules={reorderSubModules}
                  updateTitle={updateTitle}
                  setModules={setModules}
                  viewMode={viewMode}
                />
              </Panel>

              <PanelResizeHandle className="w-px bg-transparent border-r border-white/5 hover:bg-[#B24531]/50 transition-colors" />

              {/* 2. Canvas Panel */}
              <Panel defaultSize={55} minSize={30}>
                 <CanvasWorkspace 
                   activeModule={activeModule}
                   activeSubModule={activeSubModule}
                   activeSubModuleId={activeSubModuleId}
                   isDraggingOverCanvas={isDraggingOverCanvas}
                   linkVideoToSubModule={linkVideoToSubModule}
                   linkSlidesToSubModule={linkSlidesToSubModule}
                   removeBlock={removeBlock}
                   linkAsset={linkAsset}
                   updateBlockContent={updateBlockContent}
                   updateQuizData={updateQuizData}
                   addContentBlock={addContentBlock}
                   updateBlockTitle={updateBlockTitle}
                   moveBlock={moveBlock}
                   viewMode={viewMode}
                   allAssets={allAssets}
                   setLocalAssets={setLocalAssets}
                 />
              </Panel>

              <PanelResizeHandle className="w-px bg-white border-x border-[#1E3A47]/5 transition-colors" />

              {/* 3. Resources Panel */}
              <Panel
                ref={rightPanelRef}
                defaultSize={20}
                minSize={15}
                collapsible
                onCollapse={() => setIsRightCollapsed(true)}
                onExpand={() => setIsRightCollapsed(false)}
              >
                <MediaLibrary 
                  assets={allAssets}
                  setLocalAssets={setLocalAssets}
                  activeSubModuleId={activeSubModuleId}
                  addContentBlock={addContentBlock}
                  setPreviewAsset={setPreviewAsset}
                  viewMode={viewMode}
                />
              </Panel>
            </PanelGroup>
          )}
        </div>

        {/* Global Asset Preview Dialog */}
        <Dialog open={!!previewAsset} onOpenChange={() => setPreviewAsset(null)}>
          <DialogContent className="max-w-4xl p-0 bg-black overflow-hidden border-none rounded-3xl">
            <DialogHeader className="absolute top-6 left-8 z-50 pointer-events-none">
               <DialogTitle className="text-white drop-shadow-lg text-lg font-black tracking-tight">{previewAsset?.title}</DialogTitle>
            </DialogHeader>
            <div className="aspect-video relative bg-black flex items-center justify-center">
              {previewAsset?.type === "video" ? (
                <video 
                  src={previewAsset.url} 
                  controls 
                  autoPlay 
                  className="w-full h-full object-contain"
                />
              ) : previewAsset?.type === "image" ? (
                <div className="w-full h-full flex items-center justify-center p-12 bg-[#0D0D0D]/50 backdrop-blur-md overflow-hidden">
                  <img 
                    src={previewAsset.url} 
                    alt={previewAsset.title}
                    className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl animate-in zoom-in-95 duration-300"
                  />
                </div>
              ) : (previewAsset?.type === "slides" || previewAsset?.type === "document") ? (
                <iframe 
                  src={previewAsset.url.startsWith('blob:') ? previewAsset.url : `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(previewAsset.url)}`} 
                  className="w-full h-full border-none bg-white"
                  title="Microsoft Office Online Preview"
                />
              ) : (
                <div className="text-white text-center space-y-4 px-12">
                   <div className="w-20 h-20 rounded-3xl bg-white/10 flex items-center justify-center mx-auto">
                      {previewAsset?.type === "slides" ? <Presentation className="w-10 h-10 text-[#B24531]" /> : <FileTextIcon className="w-10 h-10" />}
                   </div>
                   <div className="space-y-1">
                      <p className="font-black uppercase tracking-[0.3em] text-sm text-white">Preview Unavailable</p>
                      <p className="text-xs font-bold text-white/40 uppercase tracking-widest">
                        {previewAsset?.type === "slides" ? "PPT Files require native viewer" : "Non-PDF documents must be downloaded"}
                      </p>
                   </div>
                   <Button 
                    variant="outline" 
                    className="text-white border-white/20 hover:bg-white/10 rounded-xl mt-4" 
                    onClick={() => window.open(previewAsset?.url, '_blank')}
                   >
                     Download to View
                   </Button>
                </div>
              )}
            </div>
            <button 
              onClick={() => setPreviewAsset(null)}
              className="absolute top-6 right-6 z-50 w-8 h-8 rounded-full bg-white/10 text-white flex items-center justify-center hover:bg-white/20 transition-all"
            >
               <X className="w-4 h-4" />
            </button>
          </DialogContent>
        </Dialog>

        {/* Drag Overlay */}
        <DragOverlay dropAnimation={null}>
          {activeDragAsset ? (
            <div className="scale-105 opacity-100 rotate-2 transition-transform shadow-[0_30px_60px_rgba(178,69,49,0.3)] pointer-events-none">
              <DraggableResourceCard 
                asset={activeDragAsset} 
                onPreview={() => {}} 
                onAdd={() => {}}
              />
            </div>
          ) : null}
        </DragOverlay>
        {/* Audit Log Sidebar */}
        <AuditLogSidebar 
          isOpen={isAuditLogOpen}
          onClose={() => setIsAuditLogOpen(false)}
          courseTitle={activeModule?.title || "Course Builder"}
        />
      </div>
    </DndContext>
  );
}
