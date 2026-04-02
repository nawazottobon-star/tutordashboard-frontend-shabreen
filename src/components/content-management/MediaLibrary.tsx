import { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import { 
  Search, 
  FileVideo, 
  FileText as FileTextIcon, 
  Layout as LayoutIcon, 
  UploadCloud, 
  Download, 
  ChevronDown, 
  ArrowUpAZ, 
  Clock, 
  Users, 
  User as UserIcon,
  HardDrive,
  Eye,
  Plus,
  MoreVertical,
  Trash2,
  Image as ImageIcon
} from "lucide-react";
import { Asset } from "./types";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { DraggableResourceCard } from "@/components/content-management/DraggableResourceCard";
import { useToast } from "@/hooks/use-toast";

export function MediaLibrary({ 
  assets, 
  setLocalAssets,
  activeSubModuleId, 
  addContentBlock, 
  setPreviewAsset,
  viewMode = "edit"
}: { 
  assets: Asset[], 
  setLocalAssets: React.Dispatch<React.SetStateAction<Asset[]>>,
  activeSubModuleId: string | null, 
  addContentBlock: (type: 'video' | 'material' | 'slides' | 'image', asset: Asset) => void,
  setPreviewAsset: (asset: Asset | null) => void,
  viewMode?: "edit" | "preview"
}) {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [resourceTypeFilter, setResourceTypeFilter] = useState<Asset["type"] | "all">("all");
  const [sortBy, setSortBy] = useState<"name" | "newest">("newest");
  const [activeSection, setActiveSection] = useState<"tutor" | "cm">("tutor");
  const isEdit = viewMode === "edit";

  const processedAssets = useMemo(() => {
    let filtered = assets.filter((a: Asset) => {
      const matchesSearch = a.title.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = resourceTypeFilter === "all" || a.type === resourceTypeFilter;
      const matchesSection = a.source === activeSection || (activeSection === "cm" && a.source === "local");
      return matchesSearch && matchesType && matchesSection;
    });

    return filtered.sort((a, b) => {
      if (sortBy === "name") return a.title.localeCompare(b.title);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [assets, searchQuery, resourceTypeFilter, sortBy, activeSection]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const filesArray = Array.from(e.target.files);
      const newAssets: Asset[] = filesArray.map(file => {
        const type: Asset["type"] = file.type.includes("video") || file.name.toLowerCase().endsWith(".mp4") ? "video" 
              : (file.name.toLowerCase().endsWith(".pdf") || file.name.toLowerCase().endsWith(".doc") ? "document" : (file.type.includes("image") ? "image" : "slides"));
        
        return {
          id: `upload-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          title: file.name,
          type,
          size: (file.size / 1024 / 1024).toFixed(1) + "MB",
          url: URL.createObjectURL(file),
          source: "cm",
          uploadedBy: "Content Manager (You)",
          createdAt: new Date().toISOString()
        };
      });
      
      setLocalAssets(prev => [...newAssets, ...prev]);
      
      toast({
        title: "Upload Successful",
        description: `Added ${newAssets.length} file(s) to your session library.`,
      });
    }
  };

  const deleteAsset = (id: string) => {
    setLocalAssets(prev => prev.filter(a => id !== a.id));
  };

  return (
    <div className="h-full bg-white flex flex-col overflow-hidden border-l border-[#1E3A47]/10">
      {/* 1. Header & Tabs */}
      <div className="p-6 pb-0 space-y-6 flex-none">
        <div className="flex items-center justify-between">
           <h2 className="text-xl font-black text-[#1E3A47] tracking-tighter">Resources</h2>
           
           <div className="flex items-center gap-2">
             <DropdownMenu>
               <DropdownMenuTrigger asChild>
                 <Button variant="ghost" size="icon" className={cn("w-9 h-9 rounded-xl", sortBy !== "newest" && "bg-orange-50 text-orange-600")}>
                    {sortBy === "name" ? <ArrowUpAZ className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
                 </Button>
               </DropdownMenuTrigger>
               <DropdownMenuContent align="end" className="w-40 rounded-xl border-none shadow-2xl p-1">
                 <DropdownMenuItem onClick={() => setSortBy("newest")} className="flex items-center gap-2 p-2 focus:bg-orange-50 rounded-lg cursor-pointer">
                    <Clock className="w-3.5 h-3.5" />
                    <span className="text-xs font-bold">Newest First</span>
                 </DropdownMenuItem>
                 <DropdownMenuItem onClick={() => setSortBy("name")} className="flex items-center gap-2 p-2 focus:bg-orange-50 rounded-lg cursor-pointer">
                    <ArrowUpAZ className="w-3.5 h-3.5" />
                    <span className="text-xs font-bold">Name (A-Z)</span>
                 </DropdownMenuItem>
               </DropdownMenuContent>
             </DropdownMenu>

             <div className="flex gap-1 bg-[#FFF5EC] p-1 rounded-xl shrink-0">
               {[
                 { id: "all", icon: Search, label: "All" },
                 { id: "video", icon: FileVideo, label: "Video" },
                 { id: "document", icon: FileTextIcon, label: "Docs" },
                 { id: "slides", icon: LayoutIcon, label: "PPT" },
                 { id: "image", icon: ImageIcon, label: "Images" },
               ].map((tab) => (
                 <button
                   key={tab.id}
                   onClick={() => setResourceTypeFilter(tab.id as any)}
                   className={cn(
                     "p-2 rounded-lg transition-all",
                     resourceTypeFilter === tab.id 
                       ? "bg-[#B24531] text-white shadow-md shadow-[#B24531]/20" 
                       : "text-[#1E3A47]/40 hover:text-[#1E3A47]"
                   )}
                   title={tab.label}
                 >
                   <tab.icon className="w-3.5 h-3.5" />
                 </button>
               ))}
             </div>
           </div>
        </div>

        <div className="flex items-center justify-between border-b border-[#1E3A47]/5">
          <div className="flex gap-6">
            {[
              { id: "tutor", label: "Tutor Submissions", icon: UserIcon },
              { id: "cm", label: "Team Pool", icon: Users }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveSection(tab.id as any)}
                className={cn(
                  "flex items-center gap-2 py-4 border-b-2 transition-all relative",
                  activeSection === tab.id 
                    ? "border-[#B24531] text-[#B24531]" 
                    : "border-transparent text-[#1E3A47]/40 hover:text-[#1E3A47]"
                )}
              >
                <tab.icon className="w-3.5 h-3.5" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em]">{tab.label}</span>
                {activeSection === tab.id && (
                  <span className="ml-1 text-[10px] font-bold opacity-30">
                    ({assets.filter(a => a.source === tab.id || (tab.id === "cm" && a.source === "cm")).length})
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-6 pb-2 space-y-4 flex-none">
        <div className="flex gap-2">
          <div className="relative group flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#1E3A47]/20 group-focus-within:text-[#B24531] transition-colors" />
            <Input 
              placeholder={`Search in ${activeSection === 'tutor' ? 'tutor pool' : 'team vault'}...`}
              className="pl-10 h-10 bg-[#FFF5EC] border-none rounded-xl font-bold text-xs focus-visible:ring-2 focus-visible:ring-[#B24531]/20"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          
          {isEdit && (
            <label className="flex items-center justify-center w-10 h-10 bg-[#1E3A47] text-white rounded-xl shadow-lg cursor-pointer transition-all active:scale-95 hover:bg-[#B24531] shrink-0">
               <UploadCloud className="w-5 h-5" />
               <input type="file" className="hidden" multiple onChange={handleFileUpload} />
            </label>
          )}
        </div>
      </div>

      <ScrollArea className="flex-1 px-4 text-[#1E3A47]">
        <div className="space-y-3 pb-20 pt-2 pr-4">
          {processedAssets.map((asset: Asset) => (
            <DraggableResourceCard
              key={asset.id}
              asset={asset}
              onPreview={() => setPreviewAsset(asset)}
              onAdd={() => {
                if (!activeSubModuleId) {
                  toast({
                    title: "Selection Required",
                    description: "Please select a submodule first before adding content.",
                    variant: "destructive"
                  });
                  return;
                }
                const blockType = asset.type === 'video' ? 'video' : (asset.type === 'document' ? 'material' : (asset.type === 'image' ? 'image' : 'slides'));
                addContentBlock(blockType, asset);
              }}
              onDelete={asset.source !== "tutor" ? deleteAsset : undefined}
            />
          ))}
          
          {processedAssets.length === 0 && (
            <div className="py-20 text-center space-y-4 opacity-10 pr-4">
              <Search className="w-12 h-12 mx-auto" strokeWidth={3} />
              <p className="text-[10px] font-black uppercase tracking-[0.3em]">No Assets Found</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
