import { useMemo } from "react";
import { cn } from "@/lib/utils";
import { Type, Image as ImageIcon, Trash2, ArrowLeft, ArrowRight, X as XIcon, PlusCircle, Edit2 } from "lucide-react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";
import { Button } from "@/components/ui/button";
import { MaterialSection, MaterialSectionType, Asset } from "../../types";
import { SlidePlayer } from "./SlidePlayer";

export const studyMarkdownComponents: any = {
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

interface MaterialEditorProps {
  block: any;
  updateBlockContent: (id: string, content: string) => void;
  blockModes: Record<string, "edit" | "preview">;
  setBlockModes: React.Dispatch<React.SetStateAction<Record<string, "edit" | "preview">>>;
  viewMode?: "edit" | "preview";
  allAssets: Asset[];
  setLocalAssets: React.Dispatch<React.SetStateAction<Asset[]>>;
  linkAsset: (blockId: string, asset: Asset | null) => void;
}

export function MaterialEditor({ 
  block, 
  updateBlockContent, 
  blockModes, 
  setBlockModes, 
  viewMode = "edit", 
  allAssets, 
  setLocalAssets, 
  linkAsset 
}: MaterialEditorProps) {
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
      {block.assetId && !isPreview && (
        <div className="mx-0 mb-6 rounded-[2rem] overflow-hidden shadow-lg border border-[#1E3A47]/10 aspect-video bg-black">
          <SlidePlayer 
            asset={allAssets.find((a: Asset) => a.id === block.assetId) || { id: block.assetId, title: block.title, type: 'slides', url: '', size: '', createdAt: '', source: 'local' }} 
            viewMode={viewMode}
          />
        </div>
      )}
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
                            setLocalAssets((prev: any) => [...prev, newAsset]);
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
