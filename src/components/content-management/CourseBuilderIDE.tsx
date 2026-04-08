import { useState, useRef, useEffect, useCallback } from "react";
import { useLocation } from "wouter";
import {
  DndContext,
  pointerWithin,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragOverlay
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { readAdminSession } from "@/utils/session";

import { Panel, PanelGroup, PanelResizeHandle, ImperativePanelHandle } from "react-resizable-panels";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

// Lucide
import { FileText as FileTextIcon, X, Presentation } from "lucide-react";

// Hooks and Data
import { useCourseBuilder } from "../../hooks/useCourseBuilder";
import { MOCK_COURSE_FEEDBACK } from "./mockData";
import type { Asset, Module, SubModule, ContentBlock, MaterialSection } from "./types";

// UI Components
import { Header } from "@/components/content-management/Header";
import { Sidebar } from "@/components/content-management/Sidebar";
import { CanvasWorkspace } from "@/components/content-management/CanvasWorkspace";
import { MediaLibrary } from "@/components/content-management/MediaLibrary";
import { DraggableResourceCard } from "@/components/content-management/DraggableResourceCard";
import { AuditLogSidebar } from "@/components/content-management/AuditLogSidebar";
import StudentPlayer from "@/components/final-view/StudentPlayer";

import type { CourseData } from "@/lib/courseService";

type DraftTopic = {
  topicId?: string;
  courseId?: string;
  moduleNo: number;
  moduleName: string;
  topicNumber: number;
  topicName: string;
  contentType?: string;
  videoUrl?: string | null;
  pptUrl?: string | null;
  textContent?: string | null;
  isPreview?: boolean;
  textContentSports?: string | null;
  textContentCooking?: string | null;
  textContentAdventure?: string | null;
};

type DraftContentAsset = {
  topicId?: string;
  moduleNo: number;
  topicNumber: number;
  contentKey: string;
  contentType: "text" | "image" | "video" | "ppt";
  payload: Record<string, unknown>;
  personaKey?: string | null;
};

type ContentLayoutBlock = {
  id?: string;
  type?: "text" | "image" | "video" | "ppt";
  contentKey?: string;
  data?: Record<string, unknown>;
};

type ContentLayoutPayload = {
  version?: string;
  blocks: ContentLayoutBlock[];
};

const getAssetTitleFromUrl = (url: string, fallback: string) => {
  try {
    const parsed = new URL(url);
    const filename = parsed.pathname.split("/").pop();
    if (filename) {
      return decodeURIComponent(filename);
    }
  } catch {
    // Ignore invalid URLs
  }
  return fallback;
};

const parseMaterialSections = (block: ContentBlock): MaterialSection[] => {
  if (!block.content) return [];
  try {
    const parsed = JSON.parse(block.content);
    if (Array.isArray(parsed)) return parsed as MaterialSection[];
  } catch {
    // Fallthrough to legacy text
  }
  return [{ id: `legacy-${block.id}`, type: "text", value: block.content }];
};

const parseContentLayout = (rawTextContent: string | null | undefined): ContentLayoutPayload | null => {
  if (!rawTextContent) return null;
  try {
    const parsed = JSON.parse(rawTextContent) as ContentLayoutPayload;
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.blocks)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
};

const buildContentKey = (
  moduleNo: number,
  topicNumber: number,
  type: string,
  blockIndex: number,
  sectionIndex: number
) => `m${moduleNo}-t${topicNumber}-${type}-${blockIndex}-${sectionIndex}`;

const buildLayoutAndAssets = (
  subModule: SubModule,
  moduleNo: number,
  topicNumber: number,
  assets: Asset[]
) => {
  const blocks: ContentLayoutBlock[] = [];
  const assetRows: DraftContentAsset[] = [];

  subModule.content?.forEach((block, blockIndex) => {
    if (block.type === "material") {
      const sections = parseMaterialSections(block);
      sections.forEach((section, sectionIndex) => {
        if (section.type === "text") {
          const markdown = section.value?.trim();
          if (!markdown) return;
          const contentKey = buildContentKey(moduleNo, topicNumber, "text", blockIndex, sectionIndex);
          blocks.push({ id: section.id, type: "text", contentKey });
          assetRows.push({
            moduleNo,
            topicNumber,
            contentKey,
            contentType: "text",
            payload: { markdown },
            personaKey: null,
          });
          return;
        }

        if (section.type === "image" && section.assetId) {
          const asset = assets.find((item) => item.id === section.assetId);
          if (!asset?.url) return;
          const contentKey = buildContentKey(moduleNo, topicNumber, "image", blockIndex, sectionIndex);
          blocks.push({ id: section.id, type: "image", contentKey });
          assetRows.push({
            moduleNo,
            topicNumber,
            contentKey,
            contentType: "image",
            payload: { url: asset.url, title: asset.title ?? "" },
            personaKey: null,
          });
        }
      });
    }

    if (block.type === "image" && block.assetId) {
      const asset = assets.find((item) => item.id === block.assetId);
      if (!asset?.url) return;
      const contentKey = buildContentKey(moduleNo, topicNumber, "image", blockIndex, 0);
      blocks.push({ id: block.id, type: "image", contentKey });
      assetRows.push({
        moduleNo,
        topicNumber,
        contentKey,
        contentType: "image",
        payload: { url: asset.url, title: asset.title ?? "" },
        personaKey: null,
      });
    }

    if (block.type === "video" && block.assetId) {
      const asset = assets.find((item) => item.id === block.assetId);
      if (!asset?.url) return;
      const contentKey = buildContentKey(moduleNo, topicNumber, "video", blockIndex, 0);
      blocks.push({ id: block.id, type: "video", contentKey });
      assetRows.push({
        moduleNo,
        topicNumber,
        contentKey,
        contentType: "video",
        payload: { url: asset.url, title: asset.title ?? "" },
        personaKey: null,
      });
    }

    if (block.type === "slides" && block.assetId) {
      const asset = assets.find((item) => item.id === block.assetId);
      if (!asset?.url) return;
      const contentKey = buildContentKey(moduleNo, topicNumber, "ppt", blockIndex, 0);
      blocks.push({ id: block.id, type: "ppt", contentKey });
      assetRows.push({
        moduleNo,
        topicNumber,
        contentKey,
        contentType: "ppt",
        payload: { url: asset.url, title: asset.title ?? "" },
        personaKey: null,
      });
    }
  });

  const layout = blocks.length > 0 ? JSON.stringify({ version: "1.0", blocks }) : null;
  return { layout, assets: assetRows };
};

const buildModulesFromDraftTopics = (
  draftTopics: DraftTopic[],
  draftAssets: DraftContentAsset[],
  baseAssets: Asset[] = []
) => {
  const assetKeyToId = new Map<string, string>();
  const mergedAssets: Asset[] = [...baseAssets];

  baseAssets.forEach((asset) => {
    if (asset.url) {
      assetKeyToId.set(`${asset.type}:${asset.url}`, asset.id);
    }
  });

  const ensureAsset = (type: Asset["type"], url: string | null | undefined, fallbackTitle: string) => {
    if (!url) return null;
    const key = `${type}:${url}`;
    const existing = assetKeyToId.get(key);
    if (existing) return existing;

    const id = `draft-${type}-${assetKeyToId.size + 1}`;
    const asset: Asset = {
      id,
      title: getAssetTitleFromUrl(url, fallbackTitle),
      type,
      size: "N/A",
      url,
      source: "cm",
      createdAt: new Date().toISOString(),
    };
    mergedAssets.push(asset);
    assetKeyToId.set(key, id);
    return id;
  };

  const assetIndex = new Map<string, DraftContentAsset>();
  draftAssets.forEach((asset) => {
    if (!asset.topicId) return;
    assetIndex.set(`${asset.topicId}:${asset.contentKey}`, asset);
  });

  const modulesMap = new Map<number, Module>();
  const sortedTopics = [...draftTopics].sort(
    (a, b) => (a.moduleNo || 0) - (b.moduleNo || 0) || (a.topicNumber || 0) - (b.topicNumber || 0)
  );

  sortedTopics.forEach((draft) => {
    const moduleNo = Number(draft.moduleNo) > 0 ? Number(draft.moduleNo) : 1;
    const topicNumber = Number(draft.topicNumber) > 0 ? Number(draft.topicNumber) : 1;
    const moduleName = draft.moduleName || `Module ${moduleNo}`;
    const topicName = draft.topicName || `Topic ${topicNumber}`;

    if (!modulesMap.has(moduleNo)) {
      modulesMap.set(moduleNo, {
        id: `mod-${moduleNo}`,
        title: moduleName,
        subModules: [],
      });
    }

    const module = modulesMap.get(moduleNo)!;
    const videoAssetId = ensureAsset("video", draft.videoUrl, `${topicName} Video`);
    const slidesAssetId = ensureAsset("slides", draft.pptUrl, `${topicName} Slides`);

    const contentBlocks: ContentBlock[] = [];
    const layout = parseContentLayout(draft.textContent ?? null);
    const sections: MaterialSection[] = [];

    if (layout && draft.topicId) {
      layout.blocks.forEach((block, index) => {
        if (!block.type || !block.contentKey) return;
        const asset = assetIndex.get(`${draft.topicId}:${block.contentKey}`);
        if (!asset) return;

        if (block.type === "text") {
          const payload = asset.payload || {};
          const markdown =
            typeof payload === "string"
              ? payload
              : (payload.markdown as string | undefined) ?? (payload.text as string | undefined);
          if (!markdown) return;
          sections.push({
            id: block.id ?? `section-${moduleNo}-${topicNumber}-${index}`,
            type: "text",
            value: markdown,
          });
        }

        if (block.type === "video") {
          const payload = asset.payload || {};
          const url = typeof payload === "string" ? payload : (payload.url as string | undefined);
          if (!url) return;
          const assetId = ensureAsset("video", url, `Video ${index + 1}`);
          if (!assetId) return;
          contentBlocks.push({
            id: block.id ?? `video-${moduleNo}-${topicNumber}-${index}`,
            type: "video",
            title: (payload as any).title || "Video Lesson",
            assetId,
          });
        }

        if (block.type === "ppt") {
          const payload = asset.payload || {};
          const url = typeof payload === "string" ? payload : (payload.url as string | undefined);
          if (!url) return;
          const assetId = ensureAsset("slides", url, `Slides ${index + 1}`);
          if (!assetId) return;
          contentBlocks.push({
            id: block.id ?? `slides-${moduleNo}-${topicNumber}-${index}`,
            type: "slides",
            title: (payload as any).title || "Slide Deck",
            assetId,
          });
        }

        if (block.type === "image") {
          const payload = asset.payload || {};
          const url = typeof payload === "string" ? payload : (payload.url as string | undefined);
          if (!url) return;
          const assetId = ensureAsset("image", url, `Image ${index + 1}`);
          if (!assetId) return;
          
          // Check if this was a standalone image or part of a material block
          const maybeSectionId = block.id ?? `section-${moduleNo}-${topicNumber}-${index}`;
          if (maybeSectionId.startsWith('section-')) {
             sections.push({
               id: maybeSectionId,
               type: "image",
               assetId,
             });
          } else {
            contentBlocks.push({
              id: block.id ?? `image-${moduleNo}-${topicNumber}-${index}`,
              type: "image",
              title: (payload as any).title || "Image Block",
              assetId,
            });
          }
        }
      });
    } else if (draft.textContent) {
      sections.push({
        id: `section-${moduleNo}-${topicNumber}`,
        type: "text",
        value: draft.textContent,
      });
    }

    if (sections.length > 0) {
      contentBlocks.push({
        id: `material-${moduleNo}-${topicNumber}`,
        type: "material",
        title: "Lesson Notes",
        content: JSON.stringify(sections),
      });
    }

    module.subModules.push({
      id: `sub-${moduleNo}-${topicNumber}`,
      title: topicName,
      type: "learning",
      content: contentBlocks,
      videoAssetId: videoAssetId ?? undefined,
      slidesAssetId: slidesAssetId ?? undefined,
    });
  });

  const orderedModuleNos = Array.from(modulesMap.keys()).sort((a, b) => a - b);
  const modules = orderedModuleNos.map((key) => modulesMap.get(key)!).filter(Boolean);

  return { modules, assets: mergedAssets };
};

export default function CourseBuilderIDE({ params }: { params: { courseId: string } }) {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  // 1. Course State (Simulated Backend)
  const [courseData, setCourseData] = useState<CourseData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Load Course on Mount
  useEffect(() => {
    let isMounted = true;
    const loadCourse = async () => {
      try {
        setIsLoading(true);
        setLoadError(null);
        const session = readAdminSession();
        if (!session?.token) {
          toast({
            title: "Admin session required",
            description: "Please sign in to access the builder.",
            variant: "destructive",
          });
          setLocation("/admin");
          return;
        }

        const headers = { Authorization: `Bearer ${session.token}` };
        let submission: any = null;
        try {
          const submissionRes = await apiRequest(
            "GET",
            `/api/admin/course-submissions/${params.courseId}`,
            undefined,
            { headers }
          );
          const submissionPayload = await submissionRes.json();
          submission = submissionPayload.submission;
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          setLoadError(`Submission load failed: ${message}`);
          toast({
            title: "Failed to load submission",
            description: message,
            variant: "destructive",
          });
          setLocation("/admin");
          return;
        }

        if (!submission) {
          toast({
            title: "Course Not Found",
            description: "The requested course could not be loaded.",
            variant: "destructive",
          });
          setLocation("/admin");
          return;
        }

        let draftTopics: DraftTopic[] = [];
        let draftAssets: DraftContentAsset[] = [];
        try {
          const draftRes = await apiRequest(
            "GET",
            `/api/admin/course-submissions/${params.courseId}/draft-topics`,
            undefined,
            { headers }
          );
          const draftPayload = await draftRes.json();
          draftTopics = Array.isArray(draftPayload.topics) ? draftPayload.topics : [];
          draftAssets = Array.isArray(draftPayload.assets) ? draftPayload.assets : [];
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          toast({
            title: "Draft topics unavailable",
            description: `${message} — loading structured curriculum instead.`,
            variant: "default",
          });
        }

        const baseModules = (submission.structuredCurriculum as any)?.modules;
        const baseAssets = (submission.structuredCurriculum as any)?.assets || [];
        const fallbackModule: Module = {
          id: `mod-${submission.submissionId || params.courseId}-default`,
          title: submission.courseName || "Course Module 1",
          subModules: [],
        };

        const baseCourseData: CourseData = {
          id: submission.submissionId,
          title: submission.courseName || "Untitled Course",
          tutor: submission.tutor?.user?.fullName || "Tutor",
          category: submission.category || "General",
          description: submission.description || "",
          complexity: submission.submissionMode === "advanced" ? "advanced" : "simple",
          mode: "on-demand",
          phase:
            submission.status === "rejected"
              ? "edit_requested"
              : submission.status === "pending_review"
                ? "waiting_approval"
                : submission.status === "accepted"
                  ? "approved"
                  : "to_view",
          expectedModules: submission.moduleCount || 1,
          modules: Array.isArray(baseModules) && baseModules.length > 0 ? baseModules : [fallbackModule],
          assets: Array.isArray(baseAssets) ? baseAssets : [],
        };

        const { modules: nextModules, assets: nextAssets } =
          draftTopics.length > 0 ? buildModulesFromDraftTopics(draftTopics, draftAssets, baseCourseData.assets) : {
            modules: baseCourseData.modules,
            assets: baseCourseData.assets
          };

        if (isMounted) {
          setCourseData({
            ...baseCourseData,
            modules: nextModules,
            assets: nextAssets,
          });
        }
      } catch (error) {
        console.error("Failed to load builder data", error);
        const message = error instanceof Error ? error.message : String(error);
        const isNotFound = message.includes("404");
        setLoadError(message);
        toast({
          title: isNotFound ? "Submission not found" : "Failed to load course",
          description: isNotFound
            ? "No submission exists for this ID. This happens if you open a mock course card. Please select a real submission."
            : `Unable to load the builder data. ${message}`,
          variant: "destructive",
        });
        setLocation("/admin");
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    loadCourse();
    return () => {
      isMounted = false;
    };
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

  // Dirty / unsaved-changes tracking
  const [isDirty, setIsDirty] = useState(false);

  // Final View — DB-fetched snapshot (separate from live edit state)
  const [previewCourseData, setPreviewCourseData] = useState<{ title: string; modules: any[]; assets: any[] } | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);

  // Save guard dialog
  const [showSaveGuard, setShowSaveGuard] = useState(false);

  const allAssets = [...(courseData?.assets || []), ...localAssets];

  // Track dirty state — skip the first two module changes:
  // 1st: initial useState([]) render in useCourseBuilder
  // 2nd: async setModules(initialModules) sync once DB data arrives
  // Only changes after that are genuine user edits.
  const modulesChangeCount = useRef(0);

  useEffect(() => {
    modulesChangeCount.current += 1;
    if (modulesChangeCount.current <= 2) return; // skip initial load + DB sync
    setIsDirty(true);
  }, [modules]);

  // Fetch the saved draft from DB and build a StudentPlayer-compatible snapshot
  const enterPreviewMode = useCallback(async () => {
    if (!courseData) return;
    const session = readAdminSession();
    if (!session?.token) return;

    setIsPreviewLoading(true);
    setViewMode("preview");

    try {
      const headers = { Authorization: `Bearer ${session.token}` };
      const draftRes = await apiRequest(
        "GET",
        `/api/admin/course-submissions/${courseData.id}/draft-topics`,
        undefined,
        { headers }
      );
      const draftPayload = await draftRes.json();
      const draftTopics = Array.isArray(draftPayload.topics) ? draftPayload.topics : [];
      const draftAssets = Array.isArray(draftPayload.assets) ? draftPayload.assets : [];

      const { modules: previewModules, assets: previewAssets } =
        draftTopics.length > 0
          ? buildModulesFromDraftTopics(draftTopics, draftAssets, courseData.assets)
          : { modules: courseData.modules, assets: courseData.assets };

      setPreviewCourseData({
        title: courseData.title || "Course Preview",
        modules: previewModules,
        assets: previewAssets,
      });
    } catch (err) {
      console.error("Failed to load preview from DB", err);
      toast({
        title: "Preview unavailable",
        description: "Could not fetch the saved draft. Please save first and try again.",
        variant: "destructive",
      });
      setViewMode("edit");
    } finally {
      setIsPreviewLoading(false);
    }
  }, [courseData, toast]);

  // Intercept preview button — show save guard if there are unsaved changes
  const handleRequestPreview = useCallback(() => {
    if (isDirty) {
      setShowSaveGuard(true);
    } else {
      enterPreviewMode();
    }
  }, [isDirty, enterPreviewMode]);

  const handleSaveAndPreview = async () => {
    setShowSaveGuard(false);
    await handleSave();
    setIsDirty(false);
    enterPreviewMode();
  };

  const handleDiscardAndPreview = () => {
    setShowSaveGuard(false);
    setIsDirty(false);
    enterPreviewMode();
  };

  const findAssetById = (id: string | null | undefined) => {
    if (!id) return null;
    return allAssets.find((asset) => asset.id === id) || null;
  };

  const buildDraftTopicsPayload = () => {
    const topics: DraftTopic[] = [];
    const assets: DraftContentAsset[] = [];

    modules.forEach((module, moduleIndex) => {
      const moduleNo = moduleIndex + 1;
      const moduleName = module.title || `Module ${moduleNo}`;

      module.subModules.forEach((subModule, topicIndex) => {
        const topicNumber = topicIndex + 1;
        const topicName = subModule.title || `Topic ${topicNumber}`;

        const videoUrl = findAssetById(subModule.videoAssetId)?.url || null;
        const pptUrl = findAssetById(subModule.slidesAssetId)?.url || null;
        const { layout, assets: blockAssets } = buildLayoutAndAssets(
          subModule,
          moduleNo,
          topicNumber,
          allAssets
        );
        const contentType = videoUrl ? "video" : pptUrl ? "slides" : "reading";

        assets.push(...blockAssets);

        topics.push({
          moduleNo,
          moduleName,
          topicNumber,
          topicName,
          contentType,
          videoUrl,
          pptUrl,
          textContent: layout,
          isPreview: false,
        });
      });
    });

    return { topics, assets };
  };

  // Persistence handler
  const handleSave = async () => {
    if (!courseData) return;

    const session = readAdminSession();
    if (!session?.token) {
      toast({
        title: "Admin session required",
        description: "Please sign in to save drafts.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { topics, assets } = buildDraftTopicsPayload();
      await apiRequest(
        "PUT",
        `/api/admin/course-submissions/${courseData.id}/draft-topics`,
        { topics, assets },
        { headers: { Authorization: `Bearer ${session.token}` } }
      );
      setIsDirty(false);
      toast({
        title: "Draft Saved",
        description: "Draft topics have been saved to the database.",
      });
    } catch (error: any) {
      console.error("Failed to save draft topics", error);
      toast({
        title: "Save Failed",
        description: error?.message || "Unable to save draft topics.",
        variant: "destructive",
      });
    }
  };

  const handlePublish = async () => {
    if (!courseData) return;
    const session = readAdminSession();
    if (!session?.token) {
      toast({
        title: "Admin session required",
        description: "Please sign in to publish this course.",
        variant: "destructive",
      });
      return;
    }

    try {
      await apiRequest(
        "POST",
        `/api/admin/course-submissions/${courseData.id}/publish-topics`,
        undefined,
        { headers: { Authorization: `Bearer ${session.token}` } }
      );
      toast({
        title: "Course Published",
        description: "Topics have been published and the course is now accepted.",
      });
      setLocation("/admin");
    } catch (error: any) {
      console.error("Failed to publish topics", error);
      toast({
        title: "Publish Failed",
        description: error?.message || "Unable to publish topics.",
        variant: "destructive",
      });
    }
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
          courseTitle={courseData?.title}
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
          onPublish={handlePublish}
          onOpenAuditLog={() => setIsAuditLogOpen(true)}
          viewMode={viewMode}
          isDirty={isDirty}
          setViewMode={(mode: "edit" | "preview") => {
            if (mode === "preview") {
              handleRequestPreview();
              // Panel collapse handled inside enterPreviewMode after fetch
              return;
            }
            setViewMode(mode);
            if (rightPanelRef.current) rightPanelRef.current.expand();
          }}
        />

        <div className="flex-1 min-h-0 relative">
          {viewMode === "preview" ? (
            <div className="h-full bg-[#f8f1e6] animate-in fade-in duration-500">
              {isPreviewLoading || !previewCourseData ? (
                <div className="h-full flex flex-col items-center justify-center gap-4 text-[#1E3A47]/30">
                  <Loader2 className="w-10 h-10 animate-spin text-[#B24531]" />
                  <p className="text-xs font-black uppercase tracking-[0.2em]">Loading saved draft&hellip;</p>
                </div>
              ) : (
                <StudentPlayer 
                  courseData={previewCourseData} 
                  initialSubModuleId={activeSubModuleId || undefined}
                />
              )}
              <div className="absolute top-6 right-6 z-[100]">
                <Button 
                  onClick={() => {
                    setViewMode("edit");
                    if (rightPanelRef.current) rightPanelRef.current.expand();
                  }}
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

        {/* Unsaved Changes Guard Dialog */}
        <Dialog open={showSaveGuard} onOpenChange={setShowSaveGuard}>
          <DialogContent className="max-w-md bg-white border-none rounded-3xl shadow-2xl p-0 overflow-hidden">
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center">
                  <FileTextIcon className="w-6 h-6 text-amber-600" />
                </div>
                <DialogHeader>
                  <DialogTitle className="text-xl font-black text-[#1E3A47] tracking-tight">Unsaved Changes</DialogTitle>
                </DialogHeader>
                <p className="text-sm text-[#1E3A47]/60 leading-relaxed">
                  You have unsaved changes in the editor. The Final View always shows the last <strong>saved</strong> version from the database.
                </p>
                <p className="text-sm text-[#1E3A47]/60 leading-relaxed">
                  Would you like to save your current changes before previewing?
                </p>
              </div>
              <div className="flex flex-col gap-3">
                <Button
                  onClick={handleSaveAndPreview}
                  className="w-full bg-[#B24531] hover:bg-[#9a3a29] text-white rounded-2xl h-12 font-black uppercase tracking-widest text-[11px]"
                >
                  Save &amp; Preview
                </Button>
                <Button
                  onClick={handleDiscardAndPreview}
                  variant="outline"
                  className="w-full border-[#1E3A47]/10 text-[#1E3A47]/60 hover:text-[#B24531] hover:border-[#B24531]/30 rounded-2xl h-12 font-bold text-[11px]"
                >
                  Preview Last Saved (Discard unsaved)
                </Button>
                <Button
                  onClick={() => setShowSaveGuard(false)}
                  variant="ghost"
                  className="w-full text-[#1E3A47]/30 hover:text-[#1E3A47]/60 rounded-2xl h-10 text-[11px]"
                >
                  Cancel — Stay in Editor
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DndContext>
  );
}
