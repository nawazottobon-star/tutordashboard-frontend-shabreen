import React from 'react';
import { DragOverlay } from '@dnd-kit/core';
import { FileVideo, FileText, CheckSquare, Image as ImageIcon } from 'lucide-react';

export const DragOverlays = ({ 
  activeId, 
  activeAssetData 
}: { 
  activeId: string | null; 
  activeAssetData: any;
}) => {
  const getIcon = (type: string) => {
    switch(type) {
      case 'video': return <FileVideo size={24} className="text-blue-500" />;
      case 'slides': return <ImageIcon size={24} className="text-emerald-500" />;
      case 'quiz': return <CheckSquare size={24} className="text-amber-500" />;
      default: return <FileText size={24} />;
    }
  };

  return (
    <DragOverlay dropAnimation={{ duration: 250, easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)' }}>
      {activeId && activeAssetData ? (
        <div className="bg-[#1E3A47] text-white p-4 rounded-2xl shadow-2xl flex items-center gap-4 w-64 rotate-2 scale-105 opacity-95">
          <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
            {getIcon(activeAssetData.type)}
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-black truncate">{activeAssetData.title}</h4>
            <p className="text-[10px] font-bold text-white/50 uppercase tracking-widest">{activeAssetData.type}</p>
          </div>
        </div>
      ) : null}
    </DragOverlay>
  );
};
