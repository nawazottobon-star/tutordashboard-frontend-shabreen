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
  textContentSports?: string | null;
  textContentCooking?: string | null;
  textContentAdventure?: string | null;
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

export type ContentLayoutBlock = {
  id?: string;
  type?: "text" | "image" | "video" | "ppt";
  contentKey?: string;
  data?: Record<string, unknown>;
};

export type ContentLayoutPayload = {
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

export const parseMaterialSections = (block: ContentBlock): MaterialSection[] => {
  if (!block.content) return [];
  try {
    const parsed = JSON.parse(block.content);
    if (Array.isArray(parsed)) return parsed as MaterialSection[];
  } catch {}
  return [{ id: `legacy-${block.id}`, type: "text", value: block.content }];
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

export const buildContentKey = (
  moduleNo: number,
  topicNumber: number,
  type: string,
  blockIndex: number,
  sectionIndex: number
) => `m${moduleNo}-t${topicNumber}-${type}-${blockIndex}-${sectionIndex}`;

export const buildLayoutAndAssets = (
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

    if (layout && draft.topicId) {
      layout.blocks.forEach((block, index) => {
        if (!block.type || !block.contentKey) return;
        const asset = assetIndex.get(`${draft.topicId}:${block.contentKey}`);
        if (!asset) return;

        // Determine if this block belongs inside a \"Lesson Notes\" (material) container
        const isMaterialSection = block.type === "text" || (block.type === "image" && (block.id ?? "").startsWith("section-"));

        if (isMaterialSection) {
          const newSection: MaterialSection = {
            id: block.id ?? `section-${moduleNo}-${topicNumber}-${index}`,
            type: "text",
            value: "",
          };

          if (block.type === "text") {
            const payload = asset.payload || {};
            newSection.value =
              typeof payload === "string"
                ? payload
                : (payload.markdown as string | undefined) ?? (payload.text as string | undefined) ?? "";
            if (!newSection.value) return;
          } else if (block.type === "image") {
            const payload = asset.payload || {};
            const url = typeof payload === "string" ? payload : (payload.url as string | undefined);
            const assetId = url ? ensureAsset("image", url, `Image ${index + 1}`) : null;
            if (!assetId) return;
            newSection.type = "image";
            newSection.assetId = assetId;
          }

          // Group consecutive text/image sections into the same Material block
          let lastBlock = contentBlocks[contentBlocks.length - 1];
          if (lastBlock && lastBlock.type === "material") {
            try {
              const sections = JSON.parse(lastBlock.content || "[]");
              sections.push(newSection);
              lastBlock.content = JSON.stringify(sections);
            } catch (e) {
              console.error("Failed to parse material content during load", e);
            }
          } else {
            contentBlocks.push({
              id: `material-${moduleNo}-${topicNumber}-${index}`,
              type: "material",
              title: "Lesson Notes",
              content: JSON.stringify([newSection]),
            });
          }
        } else {
          // Handle Standalone blocks (Video, Slides, Standalone Image)
          if (block.type === "video") {
            const payload = asset.payload || {};
            const url = typeof payload === "string" ? payload : (payload.url as string | undefined);
            const assetId = url ? ensureAsset("video", url, `Video ${index + 1}`) : null;
            if (assetId) {
              contentBlocks.push({
                id: block.id ?? `video-${moduleNo}-${topicNumber}-${index}`,
                type: "video",
                title: (payload as any).title || "Video Lesson",
                assetId,
              });
            }
          } else if (block.type === "ppt") {
            const payload = asset.payload || {};
            const url = typeof payload === "string" ? payload : (payload.url as string | undefined);
            const assetId = url ? ensureAsset("slides", url, `Slides ${index + 1}`) : null;
            if (assetId) {
              contentBlocks.push({
                id: block.id ?? `slides-${moduleNo}-${topicNumber}-${index}`,
                type: "slides",
                title: (payload as any).title || "Slide Deck",
                assetId,
              });
            }
          } else if (block.type === "image") {
            const payload = asset.payload || {};
            const url = typeof payload === "string" ? payload : (payload.url as string | undefined);
            const assetId = url ? ensureAsset("image", url, `Image ${index + 1}`) : null;
            if (assetId) {
              contentBlocks.push({
                id: block.id ?? `image-${moduleNo}-${topicNumber}-${index}`,
                type: "image",
                title: (payload as any).title || "Image Block",
                assetId,
              });
            }
          }
        }
      });
    } else if (draft.textContent) {
      // Legacy support for plain text content
      contentBlocks.push({
        id: `material-${moduleNo}-${topicNumber}-legacy`,
        type: "material",
        title: "Lesson Notes",
        content: JSON.stringify([
          {
            id: `section-${moduleNo}-${topicNumber}-legacy`,
            type: "text",
            value: draft.textContent,
          },
        ]),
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
