import { useDroppable } from "@dnd-kit/core";
import { cn } from "@/lib/utils";
import { ContentBlock } from "../../types";

interface DroppableContentBlockProps {
  block: ContentBlock;
  children: React.ReactNode;
  onNativeDrop: (e: React.DragEvent, block: ContentBlock) => void;
}

export function DroppableContentBlock({ block, children, onNativeDrop }: DroppableContentBlockProps) {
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
