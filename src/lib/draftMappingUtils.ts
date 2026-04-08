import type { Asset, Module, SubModule, ContentBlock, MaterialSection } from "@/components/content-management/types";

export type DraftTopic = {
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
};

export type DraftContentAsset = {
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

export const getAssetTitleFromUrl = (url: string, fallback: string) => {
  try {
    const parsed = new URL(url);
    const filename = parsed.pathname.split("/").pop();
    if (filename) return decodeURIComponent(filename);
  } catch {}
  return fallback;
};

const parseContentLayout = (rawTextContent: string | null | undefined): ContentLayoutPayload | null => {
  if (!rawTextContent) return null;
  try {
    const parsed = JSON.parse(rawTextContent) as ContentLayoutPayload;
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.blocks)) return null;
    return parsed;
  } catch {
    return null;
  }
};

export const buildModulesFromDraftTopics = (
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
