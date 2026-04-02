import React, { useRef } from 'react';
import { PanelGroup, Panel, PanelResizeHandle } from 'react-resizable-panels';
import { useDroppable, useDraggable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { FileVideo, FileText, CheckSquare, GripVertical, Image as ImageIcon } from 'lucide-react';

const MOCK_ASSETS = [
  { id: 'asset_1', title: 'Welcome Hero Video', type: 'video', duration: '2:45' },
  { id: 'asset_2', title: 'React Fundamentals Deck', type: 'slides', pages: 42 },
  { id: 'asset_3', title: 'Course Quiz #1', type: 'quiz', questions: 10 }
];

// Helper components for DND-kit Droppable/Draggable integrations
const DroppableHeroZone = () => {
  const { isOver, setNodeRef } = useDroppable({
    id: 'video-dropzone',
  });

  return (
    <div
      ref={setNodeRef}
      className={`border-2 border-dashed rounded-3xl p-12 flex flex-col items-center justify-center transition-all ${
        isOver ? 'border-[#B24531] bg-[#B24531]/5 scale-[1.02]' : 'border-[#1E3A47]/20 bg-white'
      }`}
    >
      <FileVideo size={48} className={`mb-4 ${isOver ? 'text-[#B24531]' : 'text-[#1E3A47]/20'}`} />
      <h3 className="font-black italic text-xl uppercase tracking-wider text-[#1E3A47]">Hero Video Slot</h3>
      <p className="text-xs font-bold text-[#1E3A47]/40 uppercase tracking-widest mt-2 text-center">Drag a video asset here<br/>to set as module hero</p>
    </div>
  );
};

const DroppableGeneralCanvas = () => {
  const { isOver, setNodeRef } = useDroppable({
    id: 'canvas-dropzone',
  });

  return (
    <div
      ref={setNodeRef}
      className={`min-h-[400px] border-2 border-dashed rounded-3xl p-8 transition-all ${
        isOver ? 'border-[#1E3A47] bg-[#1E3A47]/5' : 'border-[#1E3A47]/10 bg-white/50'
      }`}
    >
      <div className="flex flex-col items-center justify-center h-full opacity-30">
        <CheckSquare size={32} className="mb-4" />
        <h3 className="font-black italic text-lg uppercase tracking-wider text-[#1E3A47]">Content Canvas</h3>
        <p className="text-[10px] font-bold text-[#1E3A47]/60 uppercase tracking-widest mt-2">Build blocks below hero</p>
      </div>
    </div>
  );
};

const DraggableAssetFile = ({ asset }: { asset: any }) => {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: asset.id,
    data: { asset }
  });

  const getIcon = (type: string) => {
    switch(type) {
      case 'video': return <FileVideo size={16} className="text-blue-500" />;
      case 'slides': return <ImageIcon size={16} className="text-emerald-500" />;
      case 'quiz': return <CheckSquare size={16} className="text-amber-500" />;
      default: return <FileText size={16} />;
    }
  };

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={`bg-white border p-4 rounded-2xl flex items-center gap-4 cursor-grab hover:shadow-md transition-all ${
        isDragging ? 'opacity-50 border-[#B24531] scale-95 shadow-lg' : 'border-[#1E3A47]/10 hover:border-[#1E3A47]/30'
      }`}
    >
      <GripVertical size={14} className="text-[#1E3A47]/20 cursor-grab active:cursor-grabbing" />
      <div className="w-10 h-10 rounded-xl bg-[#F8FAFB] flex items-center justify-center">
        {getIcon(asset.type)}
      </div>
      <div className="flex-1">
        <h4 className="text-sm font-black truncate max-w-[120px]">{asset.title}</h4>
        <p className="text-[10px] font-bold text-[#1E3A47]/40 uppercase tracking-widest">{asset.type}</p>
      </div>
    </div>
  );
}

export const IDEPanels = ({
  modules,
  activeSubModuleId,
  onSubModuleSelect
}: {
  modules: any[];
  activeSubModuleId: string | null;
  onSubModuleSelect: (id: string) => void;
}) => {
  const leftPanelRef = useRef<any>(null);
  const rightPanelRef = useRef<any>(null);

  // Resize handler class logic matching spec custom-hover-effects
  const resizeHandleClass = "w-2 bg-[#1E3A47]/5 hover:bg-[#B24531]/20 active:bg-[#B24531] cursor-col-resize transition-colors flex items-center justify-center";

  return (
    <PanelGroup direction="horizontal" className="h-full w-full">
      {/* Panel 1: Layout Sidebar */}
      <Panel defaultSize={20} collapsible minSize={15} ref={leftPanelRef} className="bg-white border-r border-[#1E3A47]/5 flex flex-col">
        <div className="p-6 border-b border-[#1E3A47]/5">
          <h2 className="text-[10px] font-black uppercase tracking-widest text-[#1E3A47]/40">Course Outline</h2>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
          {modules.map((mod) => (
            <div key={mod.id} className="space-y-2">
              <h3 className="text-xs font-black uppercase tracking-wider text-[#1E3A47]/80">{mod.title}</h3>
              <SortableContext items={mod.subModules?.map((s: any) => s.id) || []} strategy={verticalListSortingStrategy}>
                <div className="space-y-2 pl-4 border-l-2 border-[#1E3A47]/10">
                  {mod.subModules?.map((sub: any) => (
                    <div 
                      key={sub.id} 
                      onClick={() => onSubModuleSelect(sub.id)}
                      className={`p-3 rounded-xl text-sm font-bold cursor-pointer transition-colors ${
                        activeSubModuleId === sub.id ? 'bg-[#1E3A47] text-white shadow-md shadow-[#1E3A47]/20' : 'bg-[#F8FAFB] hover:bg-[#1E3A47]/5'
                      }`}
                    >
                      {sub.title}
                    </div>
                  ))}
                </div>
              </SortableContext>
            </div>
          ))}
        </div>
      </Panel>

      <PanelResizeHandle className={resizeHandleClass}>
        <div className="w-1 h-8 bg-[#1E3A47]/20 rounded-full" />
      </PanelResizeHandle>

      {/* Panel 2: Canvas Application Workspace */}
      <Panel defaultSize={55} className="bg-[#F8FAFB] flex flex-col relative">
        <div className="p-6 border-b border-[#1E3A47]/5 sticky top-0 bg-[#F8FAFB]/90 backdrop-blur-md z-10 flex justify-between items-center">
          <h2 className="text-xl font-black italic uppercase tracking-tighter">Workspace Canvas</h2>
          <span className="bg-white px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest shadow-sm border border-[#1E3A47]/5 text-[#1E3A47]/60">
            {activeSubModuleId ? `Editing: ${activeSubModuleId}` : "Select a sub-module"}
          </span>
        </div>
        
        <div className="flex-1 overflow-y-auto p-12 space-y-8 custom-scrollbar relative">
          {!activeSubModuleId ? (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
               <p className="text-sm font-bold text-[#1E3A47]/20 uppercase tracking-widest">Select a node from the outline</p>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-8">
              {/* Topmost Dropzone for Hero Video */}
              <DroppableHeroZone />
              
              {/* Flexible Stack area for blocks */}
              <DroppableGeneralCanvas />
            </div>
          )}
        </div>
      </Panel>

      <PanelResizeHandle className={resizeHandleClass}>
        <div className="w-1 h-8 bg-[#1E3A47]/20 rounded-full" />
      </PanelResizeHandle>

      {/* Panel 3: Resource Inventory */}
      <Panel defaultSize={25} collapsible minSize={20} ref={rightPanelRef} className="bg-white border-l border-[#1E3A47]/5 flex flex-col">
        <div className="p-6 border-b border-[#1E3A47]/5">
          <h2 className="text-[10px] font-black uppercase tracking-widest text-[#1E3A47]/40 mb-1">Resource Media Inventory</h2>
          <p className="text-xs font-bold text-[#1E3A47]/80">Drag items to canvas zones</p>
        </div>
        <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
          {MOCK_ASSETS.map((asset) => (
            <DraggableAssetFile key={asset.id} asset={asset} />
          ))}
        </div>
      </Panel>
    </PanelGroup>
  );
};
