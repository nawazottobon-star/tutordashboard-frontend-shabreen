import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { ArrowLeft, PanelLeft, PanelRight, Save, Rocket, MessageSquare, Edit2 } from "lucide-react";

export function Header({
  modules,
  activeModule,
  activeSubModule,
  expectedModuleCount,
  complexity,
  isLeftCollapsed,
  isRightCollapsed,
  toggleLeftPanel,
  toggleRightPanel,
  setLocation,
  onOpenAuditLog,
  onSave,
  onPublish,
  viewMode,
  setViewMode,
  courseTitle
}: any) {
  const isPreview = viewMode === "preview";
  const courseProgress = (modules.length / expectedModuleCount) * 100;

  const validateCourse = () => {
    if (modules.length < expectedModuleCount) {
      return {
        valid: false,
        message: `Your course only has ${modules.length} of the required ${expectedModuleCount} modules. Please add all target modules before submitting.`
      };
    }

    for (const mod of modules) {
      if (mod.subModules.length === 0) {
        return {
          valid: false,
          message: `Module "${mod.title}" is empty. Every module must contain at least one lesson or quiz.`
        };
      }

      /* 
      // Temporarily relaxing validation to allow publishing courses with empty assessments or sub-modules
      for (const sub of mod.subModules) {
        const hasAsset = !!sub.videoAssetId || !!sub.slidesAssetId;
        const hasContentBlocks = sub.content && sub.content.length > 0;
        const hasQuizQuestions = sub.quizData && sub.quizData.questions && sub.quizData.questions.length > 0;

        if (!hasAsset && !hasContentBlocks && !hasQuizQuestions) {
          return {
            valid: false,
            message: `The item "${sub.title}" in module "${mod.title}" has no content. Please add a video, text blocks, or quiz questions before submitting.`
          };
        }
      }
      */
    }

    return { valid: true };
  };

  const handlePublish = async () => {
    console.log("[DEBUG] Header: handlePublish triggered. Checking validation...");
    (window as any).lastHeaderAction = "publish_triggered";
    
    const validation = validateCourse();
    if (!validation.valid) {
      console.warn("[DEBUG] Header: Validation failed", validation.message);
      alert(`⚠️ Cannot Submit for Review\n\n${validation.message}`);
      return;
    }
    
    console.log("[DEBUG] Header: Validation passed. Calling onPublish...");
    if (onPublish) {
      try {
        await onPublish();
      } catch (err: any) {
        console.error("[DEBUG] Header: onPublish failed", err);
        alert("CRITICAL ERROR in handlePublish: " + err.message);
      }
      return;
    } else {
      console.error("[DEBUG] Header: onPublish prop is MISSING!");
    }

    alert("✨ Course Submitted for Review Successfully!\nYour curriculum is now in the admin pipeline.");
    setLocation("/admin");
  };

  return (
    <header className={cn(
      "h-16 grid grid-cols-[1fr_auto_1fr] items-center px-4 md:px-6 z-20 transition-all duration-300 gap-4",
      isPreview ? "bg-[#050505] border-b border-[#4a4845]/60" : "bg-white border-b border-[#1E3A47]/10"
    )}>
      {/* Left Section */}
      <div className="flex items-center gap-3 md:gap-4 min-w-0">
        <Button 
          variant="ghost" 
          size="sm" 
          onClick={() => setLocation("/admin")} 
          className={cn(
            "rounded-xl shrink-0 font-semibold text-sm transition",
            isPreview ? "text-[#f8f1e6]/80 hover:text-white hover:bg-white/5" : "text-[#1E3A47]/60"
          )}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          <span className="hidden sm:inline">Back</span>
        </Button>
        <div className={cn("w-px h-6 shrink-0 mx-1", isPreview ? "bg-[#4a4845]/60" : "bg-[#1E3A47]/10")} />
        
        {isPreview ? (
          <div className="flex flex-col min-w-0">
            <p className="text-[10px] text-[#f8f1e6]/60 font-bold uppercase tracking-wider">
              {activeSubModule?.moduleNo === 0 || !activeSubModule?.moduleNo 
                ? (courseTitle || (complexity === "advanced" ? "Advanced React" : "Getting Started")) 
                : `Module ${activeSubModule.moduleNo}`}
            </p>
            <h1 className="text-base md:text-xl font-black text-[#f8f1e6] tracking-tight truncate leading-tight">
              {activeSubModule?.title || "Course Material"}
            </h1>
          </div>
        ) : (
          <div className="flex items-center gap-2 truncate">
            <h1 className="text-sm lg:text-lg font-black text-[#1E3A47] tracking-tight truncate">
              <span className="opacity-40">Builder:</span> <span className="text-[#B24531]">{courseTitle || (complexity === "advanced" ? "Advanced React" : "Getting Started")}</span>
            </h1>
            <Badge variant="outline" className="hidden lg:flex rounded-lg border-[#1E3A47]/10 text-[#1E3A47]/40 font-bold px-3 py-1 shrink-0 whitespace-nowrap">
               {modules.length} / {expectedModuleCount}
            </Badge>
          </div>
        )}
      </div>

      {/* Center Section - View Mode Toggle */}
      <div className={cn(
        "flex p-0.5 rounded-2xl border shadow-sm shrink-0 transition-colors",
        isPreview ? "bg-white/5 border-white/10" : "bg-[#FFF5EC] border-[#1E3A47]/5"
      )}>
        <button 
          onClick={() => setViewMode("edit")}
          className={cn(
            "flex items-center gap-2 px-3 lg:px-5 py-2 rounded-xl text-[9px] lg:text-[10px] font-black uppercase tracking-widest transition-all duration-300",
            viewMode === "edit" ? "bg-[#B24531] text-white shadow-lg" : isPreview ? "text-white/40 hover:text-white" : "text-[#1E3A47]/40 hover:text-[#1E3A47]"
          )}
        >
          <Edit2 className="w-3.5 h-3.5" />
          <span className="hidden xs:inline">Edit Mode</span>
        </button>
        <button 
          onClick={() => setViewMode("preview")}
          className={cn(
            "flex items-center gap-2 px-3 lg:px-5 py-2 rounded-xl text-[9px] lg:text-[10px] font-black uppercase tracking-widest transition-all duration-300",
            viewMode === "preview" ? "bg-[#B24531] text-white shadow-lg" : isPreview ? "text-white/40 hover:text-white" : "text-[#1E3A47]/40 hover:text-[#1E3A47]"
          )}
        >
          <Rocket className="w-3.5 h-3.5 rotate-45" />
          <span className="hidden xs:inline">Final View</span>
        </button>
      </div>

      <div className="flex items-center justify-end gap-2 lg:gap-4">
        {isPreview ? (
           <div className="flex items-center gap-3 text-xs md:text-sm text-[#f8f1e6]/70">
             <span className="font-bold tabular-nums">Progress {Math.round(courseProgress)}%</span>
           </div>
        ) : (
          <>
            <Button 
              variant="outline"
              size="sm"
              onClick={onSave}
              className="hidden sm:flex h-9 rounded-xl border-[#1E3A47]/10 bg-white hover:bg-slate-50 text-[#1E3A47]/60 font-bold px-4 transition-all"
            >
              <Save className="w-4 h-4 mr-2 text-[#B24531]" />
              Save
            </Button>

            <Button 
              variant="outline" 
              size="sm"
              onClick={onOpenAuditLog}
              className="hidden md:flex h-9 rounded-xl border-[#1E3A47]/10 bg-white hover:bg-slate-50 text-[#1E3A47]/60 font-bold px-4"
            >
              <MessageSquare className="w-4 h-4 mr-2 text-[#B24531]" />
              Audit
            </Button>
            
            <div className="flex items-center bg-[#FFF5EC] p-0.5 rounded-xl border border-[#1E3A47]/5">
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={toggleLeftPanel}
                className={cn("w-8 h-8 rounded-lg transition-all", isLeftCollapsed ? "text-[#1E3A47]/20" : "text-[#B24531] bg-white shadow-sm")}
              >
                <PanelLeft className="w-4 h-4" />
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                onClick={toggleRightPanel}
                className={cn("w-8 h-8 rounded-lg transition-all", isRightCollapsed ? "text-[#1E3A47]/20" : "text-[#B24531] bg-white shadow-sm")}
              >
                <PanelRight className="w-4 h-4" />
              </Button>
            </div>
          </>
        )}

        {isPreview ? (
           <Button 
              className="rounded-xl bg-[#bf2f1f] text-white hover:bg-[#a62619] font-black h-9 px-6 transition-all duration-300 text-[11px] shadow-lg shadow-[#bf2f1f]/20"
              onClick={handlePublish}
            >
              Finish Setup
           </Button>
        ) : (
          <Button 
            className="rounded-xl bg-[#1E3A47] text-white hover:bg-[#B24531] font-black h-9 px-4 lg:px-6 transition-all duration-300 text-[11px] lg:text-xs"
            onClick={handlePublish}
          >
            <Rocket className="w-4 h-4 mr-2 hidden sm:inline" />
            Publish
          </Button>
        )}
      </div>
    </header>
  );
}
