import { useMemo } from "react";
import { cn } from "./utils/cn";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeRaw from "rehype-raw";
import rehypeSanitize from "rehype-sanitize";

const studyMarkdownComponents: any = {
  h1: (props: any) => (
    <h1 className="text-3xl font-black text-[#1c242c] mb-6 tracking-tight" {...props} />
  ),
  h2: (props: any) => (
    <h2
      className="text-2xl font-bold text-[#bf2f1f] mt-8 mb-4 border-l-4 border-[#bf2f1f] pl-3"
      {...props}
    />
  ),
  h3: (props: any) => (
    <h3 className="text-xl font-semibold text-[#1e3a47] mt-6 mb-3 tracking-wide" {...props} />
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

interface MaterialViewerProps {
  content: string;
  allAssets: any[];
}

export function MaterialViewer({ content, allAssets }: MaterialViewerProps) {
  const sections = useMemo(() => {
    if (!content) return [];
    try {
      const parsed = JSON.parse(content);
      if (Array.isArray(parsed)) return parsed;
      return [{ id: "legacy-text", type: "text", value: content }];
    } catch (e) {
      return [{ id: "legacy-text", type: "text", value: content }];
    }
  }, [content]);

  return (
    <div className="space-y-10 animate-in fade-in slide-in-from-bottom-8 duration-1000">
      {sections.map((section: any) => (
        <div key={section.id} className="last:mb-0">
          {section.type === "text" ? (
            <div className="prose prose-slate prose-headings:font-black prose-headings:tracking-tighter prose-p:text-[#1E3A47]/80 prose-p:leading-[1.8] prose-p:text-lg max-w-none transition-all">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeRaw, rehypeSanitize]}
                components={studyMarkdownComponents}
              >
                {section.value || ""}
              </ReactMarkdown>
            </div>
          ) : section.assetId && (
            <div className="rounded-[3rem] overflow-hidden shadow-[0_40px_100px_rgba(0,0,0,0.12)] border border-[#1E3A47]/5 bg-white group/material-img transition-all duration-700 hover:shadow-[0_60px_120px_rgba(0,0,0,0.18)]">
              <img
                src={allAssets?.find((a: any) => a.id === section.assetId)?.url}
                className="w-full h-auto object-contain max-h-[900px] transition-transform duration-1000 group-hover/material-img:scale-[1.02]"
                alt="Lesson Media"
              />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
