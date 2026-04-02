import { useState } from "react";
import { Asset } from "./types";
import { cn } from "@/lib/utils";
import { useDraggable } from "@dnd-kit/core";
import { 
  FileVideo, 
  FileText as FileTextIcon, 
  Layout as LayoutIcon, 
  PlayCircle as PlayCircleIcon, 
  Plus, 
  Trash2, 
  Check, 
  X,
  AlertCircle,
  Eye
} from "lucide-react";

export function DraggableResourceCard({ 
  asset, 
  onPreview, 
  onAdd,
  onDelete 
}: { 
  asset: Asset; 
  onPreview: () => void; 
  onAdd: () => void;
  onDelete?: (id: string) => void;
}) {
  const [showConfirmDelete, setShowConfirmDelete] = useState(false);

  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: asset.id,
    data: { asset }
  });

  const style = transform ? {
    transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
  } : undefined;

  const formattedDate = new Date(asset.createdAt).toLocaleDateString(undefined, { 
    month: 'short', 
    day: 'numeric' 
  });

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        "group p-3 bg-white border border-[#1E3A47]/5 rounded-2xl flex items-center gap-3 transition-all hover:shadow-xl hover:border-[#1E3A47]/10 cursor-grab active:cursor-grabbing touch-none relative h-[72px]",
        isDragging && "opacity-50 scale-95 border-[#B24531] border-2 z-50",
        showConfirmDelete && "bg-rose-50 border-rose-200"
      )}
    >
      {/* Deletion Overlay Layer */}
      {showConfirmDelete && (
        <div className="absolute inset-0 bg-rose-50/95 z-20 flex items-center justify-between px-3 animate-in fade-in transition-all duration-200 rounded-[inherit]">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <div className="flex flex-col min-w-0">
              <span className="text-[10px] font-black uppercase text-rose-600 tracking-tighter truncate">Confirm Delete?</span>
              <span className="text-[9px] text-rose-400 font-bold truncate">By {asset.uploadedBy}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0 ml-2">
            <button 
              onMouseDown={(e) => { e.stopPropagation(); setShowConfirmDelete(false); }}
              className="p-1.5 hover:bg-rose-100 rounded-lg text-rose-400 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
            <button 
              onMouseDown={(e) => { e.stopPropagation(); onDelete?.(asset.id); }}
              className="p-1.5 bg-rose-600 text-white rounded-lg shadow-lg hover:bg-rose-700 active:scale-95 transition-all"
            >
              <Check className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* 1. Fixed Image (Left) */}
      <div className="relative w-14 h-10 rounded-lg bg-[#FFF5EC] flex items-center justify-center shrink-0 overflow-hidden group/thumb">
        {asset.thumbnail ? (
          <img src={asset.thumbnail} alt="" className="w-full h-full object-cover opacity-80" />
        ) : (
          asset.type === "video" ? <FileVideo className="w-5 h-5 text-[#B24531]/40" /> : asset.type === "document" ? <FileTextIcon className="w-5 h-5 text-blue-400/40" /> : <LayoutIcon className="w-5 h-5 text-emerald-400/40" />
        )}
        
        {asset.type === "video" && (
          <button 
            onMouseDown={(e) => { e.stopPropagation(); onPreview(); }}
            className="absolute inset-0 bg-black/40 opacity-0 group/thumb:opacity-100 transition-opacity flex items-center justify-center text-white"
          >
            <PlayCircleIcon className="w-6 h-6" />
          </button>
        )}
      </div>

      {/* 2. Fluid Text (Middle) */}
      <div className="flex-1 min-w-0 text-[#1E3A47]">
        <p className="text-[13px] font-bold truncate leading-tight group-hover:text-[#B24531] transition-colors pr-2">
          {asset.title}
        </p>
        <div className="flex items-center gap-2 mt-1 whitespace-nowrap overflow-hidden">
          <p className="text-[10px] font-black uppercase text-[#1E3A47]/30 tracking-widest shrink-0">{asset.size}</p>
          <div className="w-1 h-1 rounded-full bg-[#1E3A47]/10 shrink-0" />
          <p className="text-[10px] font-bold text-[#1E3A47]/40 truncate">{formattedDate}</p>
        </div>
      </div>

      {/* 3. Fixed Actions (Right) - Horizontal Integrated Toolbar */}
      <div className="flex items-center gap-1 px-1.5 py-1 bg-white/80 backdrop-blur-md border border-[#1E3A47]/5 rounded-2xl shrink-0 opacity-0 group-hover:opacity-100 transition-all duration-300 translate-x-2 group-hover:translate-x-0 shadow-2xl shadow-[#1E3A47]/10">
        <button 
          onMouseDown={(e) => { e.stopPropagation(); onPreview(); }}
          className="w-8 h-8 flex items-center justify-center text-[#1E3A47]/40 hover:text-[#B24531] hover:bg-[#B24531]/5 rounded-xl transition-all active:scale-90"
          title="Preview"
        >
          <Eye className="w-4 h-4" />
        </button>

        <button 
          onMouseDown={(e) => { e.stopPropagation(); onAdd(); }}
          className="w-8 h-8 flex items-center justify-center bg-[#B24531] text-white rounded-xl shadow-lg hover:bg-rose-700 active:scale-90 transition-all"
          title="Add to Canvas"
        >
          <Plus className="w-4 h-4" />
        </button>
        
        {asset.source === "cm" && (
          <button 
            onMouseDown={(e) => { e.stopPropagation(); setShowConfirmDelete(true); }}
            className="w-8 h-8 flex items-center justify-center text-[#1E3A47]/40 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-all active:scale-90"
            title="Delete Reference"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}
