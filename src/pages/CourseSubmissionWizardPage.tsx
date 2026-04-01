import { useState, useRef } from "react";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { getAuthHeaders, logoutAndRedirect } from "@/utils/session";
import {
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  Check,
  Upload,
  Plus,
  Trash2,
  Globe,
  Layout,
  Cpu,
  FileText,
  Video,
  Loader2,
  Clock,
  Sparkles,
  Minus,
  Briefcase,
  PlayCircle,
  FolderOpen,
  ShieldCheck,
  ExternalLink,
  GitMerge
} from "lucide-react";

const STEPS = [
  { id: 1, title: "Course Initialization", icon: Globe },
  { id: 2, title: "Choose Mode", icon: Briefcase },
  { id: 3, title: "Course Structure", icon: Layout },
  { id: 4, title: "Review", icon: Check },
];

type NodeType = 'module' | 'topic';

interface CourseNode {
  id: string;
  type: NodeType;
  title: string;
  duration: number;
  tutorNotes?: string;
  hostType?: string;
  deliveryFormat?: string;
  resources?: { name: string; url: string; type: string }[];
  videoLinks?: string[];
  children: CourseNode[];
}

export default function CourseSubmissionWizardPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [expandedSubmissionId, setExpandedSubmissionId] = useState<string | null>(null);
  
  // Tree state for Advanced Mode
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [videoInput, setVideoInput] = useState("");
  const [simpleVideoInput, setSimpleVideoInput] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form State
  const [formData, setFormData] = useState({
    courseName: "",
    category: "Fullstack Development",
    learnerLevel: "Beginner",
    requiresApiKey: false,
    apiKeyEncrypted: "",
    courseObjectives: "",
    submissionMode: "simple",
    // Simple Mode Specific
    moduleCount: 4,
    uploadedDocuments: [] as { name: string; url: string; type: string }[],
    videoLinks: [] as string[],
    // Advanced Mode Specific
    structuredCurriculum: [] as CourseNode[],
    // Pricing
    priceLow: undefined as number | undefined,
    priceHigh: undefined as number | undefined,
  });

  // Fetch existing submissions
  const { data: submissionsData, isLoading: submissionsLoading } = useQuery({
    queryKey: ["/api/course-submissions/me"],
    queryFn: async () => {
      const res = await apiRequest("GET", "/api/course-submissions/me", undefined, { headers: getAuthHeaders() });
      return res.json();
    },
  });

  const submissions = submissionsData?.submissions ?? [];

  const updateFormData = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleAIGenerate = async () => {
    if (!formData.courseName) {
      toast({
        variant: "destructive",
        title: "Missing Information",
        description: "Please enter a Course Title in Step 1 first.",
      });
      return;
    }
    setIsGeneratingAI(true);
    try {
      const response = await apiRequest("POST", "/api/ai/generate-curriculum", {
        courseName: formData.courseName,
        learnerLevel: formData.learnerLevel,
        courseObjectives: formData.courseObjectives
      }, { headers: getAuthHeaders() });
      
      if (!response.ok) throw new Error(await response.text());
      const data = await response.json();
      
      updateFormData("structuredCurriculum", data.curriculum);
      
      // Auto-expand all top-level modules to ensure topics are visible
      if (data.curriculum && Array.isArray(data.curriculum)) {
        const newIds = data.curriculum.map((m: any) => m.id);
        setExpandedNodes(prev => new Set([...Array.from(prev), ...newIds]));
      }

      toast({
        title: "AI Curriculum Generated!",
        description: "Your course structure has been populated successfully.",
      });
    } catch(err: any) {
      toast({
        variant: "destructive",
        title: "AI Generation Failed",
        description: err.message || "Failed to generate curriculum. Check API keys.",
      });
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const nextStep = () => {
    if (currentStep < STEPS.length) {
      setCurrentStep(currentStep + 1);
      window.scrollTo(0, 0);
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
      window.scrollTo(0, 0);
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      const response = await apiRequest("POST", "/api/course-submissions", formData, { headers: getAuthHeaders() });
      if (response.ok) {
        toast({
          title: "Blueprint Submitted!",
          description: "Our content team is now reviewing your course idea.",
        });
        setLocation("/tutors/pending");
      } else {
        throw new Error(await response.text());
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Submission Failed",
        description: error.message || "An error occurred while submitting.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case 'pending_review':
        return <Badge className="bg-amber-100 text-amber-700 border-amber-200">Under Review</Badge>;
      case 'accepted':
        return <Badge className="bg-green-100 text-green-700 border-green-200">Accepted</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const renderStepIcon = (stepId: number) => {
    if (currentStep > stepId) {
      return <Check className="w-5 h-5 text-white" />;
    }
    return <span className={`text-base font-bold ${currentStep === stepId ? "text-white" : "text-slate-400"}`}>{stepId}</span>;
  };

  // ----- TREE LOGIC (ADVANCED MODE) -----
  const generateId = () => Math.random().toString(36).substr(2, 9);

  const toggleNodeExpansion = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setExpandedNodes(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const addNode = (parentId: string | null, type: NodeType) => {
    const newNode: CourseNode = {
      id: generateId(),
      type,
      title: `New ${type.charAt(0).toUpperCase() + type.slice(1)}`,
      duration: 1,
      children: [],
      ...(type === 'topic' ? {
        tutorNotes: "",
        hostType: "Human",
        deliveryFormat: "Video",
        resources: [],
        videoLinks: []
      } : {})
    };

    if (!parentId) {
      updateFormData("structuredCurriculum", [...formData.structuredCurriculum, newNode]);
    } else {
      const insert = (nodes: CourseNode[]): CourseNode[] => {
        return nodes.map(node => {
          if (node.id === parentId) {
            return { ...node, children: [...node.children, newNode] };
          }
          return { ...node, children: insert(node.children) };
        });
      };
      updateFormData("structuredCurriculum", insert(formData.structuredCurriculum));
      setExpandedNodes(prev => new Set(prev).add(parentId));
    }
    setSelectedNodeId(newNode.id);
  };

  const updateSelectedNode = (updates: Partial<CourseNode>) => {
    if (!selectedNodeId) return;
    const traverse = (nodes: CourseNode[]): CourseNode[] => {
      return nodes.map(node => {
        if (node.id === selectedNodeId) return { ...node, ...updates };
        return { ...node, children: traverse(node.children) };
      });
    };
    updateFormData("structuredCurriculum", traverse(formData.structuredCurriculum));
  };

  const deleteNode = (id: string) => {
    const remove = (nodes: CourseNode[]): CourseNode[] => {
      return nodes.filter(n => n.id !== id).map(n => ({ ...n, children: remove(n.children) }));
    };
    updateFormData("structuredCurriculum", remove(formData.structuredCurriculum));
    if (selectedNodeId === id) setSelectedNodeId(null);
  };

  const getSelectedNode = (): CourseNode | null => {
    const find = (nodes: CourseNode[]): CourseNode | null => {
      for (const node of nodes) {
        if (node.id === selectedNodeId) return node;
        const found = find(node.children);
        if (found) return found;
      }
      return null;
    };
    return find(formData.structuredCurriculum);
  };

  const handleSubTopicFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newFiles = Array.from(files).map(f => ({
      name: f.name,
      url: URL.createObjectURL(f),
      type: f.type
    }));
    const node = getSelectedNode();
    if (node) {
      updateSelectedNode({ resources: [...(node.resources || []), ...newFiles] });
    }
  };

  const handleSimpleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    const newFiles = Array.from(files).map(f => ({
      name: f.name,
      url: URL.createObjectURL(f),
      type: f.type
    }));
    updateFormData("uploadedDocuments", [...formData.uploadedDocuments, ...newFiles]);
  };

  // Calculate totals for review step
  const calculateTotals = () => {
    let topics = 0;
    let resources = formData.uploadedDocuments.length;
    
    if (formData.submissionMode === "advanced") {
      const traverse = (nodes: CourseNode[]) => {
        for (const n of nodes) {
          if (n.type === "topic") {
            topics++;
            resources += (n.resources?.length || 0);
            resources += (n.videoLinks?.length || 0);
          }
          traverse(n.children);
        }
      };
      traverse(formData.structuredCurriculum);
      return { modules: formData.structuredCurriculum.length, topics, resources };
    }
    
    // For simple mode, account for videoLinks as well
    resources += formData.videoLinks.length;
    return { modules: formData.moduleCount, topics: 0, resources };
  };

  // ----- RENDERING -----

  if (submissionsLoading) {
    return (
      <SiteLayout headerProps={{ onLogout: () => logoutAndRedirect("/") }}>
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
        </div>
      </SiteLayout>
    );
  }
  // Dashboard View (List of proposals)
  if (submissions.length > 0 && !isCreatingNew) {
    return (
      <SiteLayout headerProps={{ onLogout: () => logoutAndRedirect("/") }}>
        <div className="min-h-screen bg-[#F8FAFF] py-16 px-6">
          <div className="max-w-7xl mx-auto">
            {/* Header / Breadcrumb */}
            <div className="flex items-center gap-3 mb-10 overflow-hidden">
               <Button
                 variant="ghost"
                 onClick={() => setLocation("/tutors")}
                 className="flex items-center gap-2 text-slate-400 hover:text-[#006BFF] transition-all p-0 hover:bg-transparent -ml-1 group font-black text-[10px] uppercase tracking-widest"
               >
                 <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                 Back to Command Center
               </Button>
               <span className="text-slate-200">/</span>
               <span className="text-[10px] font-black text-[#006BFF] uppercase tracking-widest">Architect Manifest</span>
            </div>

            {/* Hero Section */}
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-end gap-10 mb-20">
              <div className="space-y-4">
                <div className="flex items-center gap-3 mb-4">
                   <div className="w-14 h-14 rounded-2xl bg-[#006BFF] flex items-center justify-center shadow-2xl shadow-blue-500/20"><Layout className="w-6 h-6 text-white" /></div>
                   <div className="h-0.5 w-12 bg-slate-200" />
                   <p className="text-[10px] font-black text-[#006BFF] uppercase tracking-[0.4em]">Section / Blueprints</p>
                </div>
                <h1 className="text-6xl font-black tracking-tighter text-[#1A1A2E] leading-none uppercase">Curriculum<br/>Blueprints</h1>
                <p className="text-sm font-black text-slate-400 uppercase tracking-widest mt-6 opacity-60 max-w-xl leading-relaxed">
                  Architect and manifest your educational signals. Monitor the validation state of your curriculum frameworks in real-time.
                </p>
              </div>
              <Button
                onClick={() => setIsCreatingNew(true)}
                className="bg-[#006BFF] hover:bg-[#1A1A2E] text-white rounded-2xl px-12 flex items-center gap-4 h-16 shadow-2xl shadow-blue-500/30 transition-all hover:-translate-y-1 active:scale-95 font-black text-[13px] uppercase tracking-widest lg:mb-2"
              >
                <Plus className="w-5 h-5 stroke-[4]" />
                Initialize New Blueprint
              </Button>
            </div>

            {/* Grid of Blueprints */}
            <div className="grid grid-cols-1 gap-8">
              {submissions.map((sub: any) => {
                const isExpanded = expandedSubmissionId === sub.submissionId;
                return (
                  <Card 
                    key={sub.submissionId} 
                    className={`border-none shadow-[0_8px_30px_rgb(0,0,0,0.02)] bg-white hover:shadow-[0_48px_80px_-24px_rgba(0,107,255,0.15)] transition-all duration-700 overflow-hidden group rounded-[40px] cursor-pointer ${isExpanded ? 'ring-2 ring-[#006BFF]/20 shadow-[0_48px_80px_-24px_rgba(0,107,255,0.1)]' : ''}`}
                    onClick={() => setExpandedSubmissionId(isExpanded ? null : sub.submissionId)}
                  >
                    <div className={`h-2 w-full bg-slate-50 group-hover:bg-[#006BFF] transition-all duration-700 ${isExpanded ? 'bg-[#006BFF]' : ''}`} />
                    <CardContent className="p-10 lg:p-14">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-12">
                      <div className="space-y-6 flex-1">
                        <div className="flex items-center gap-3">
                           <h3 className="text-3xl font-black text-[#1A1A2E] group-hover:text-[#006BFF] transition-colors leading-tight uppercase tracking-tighter">{sub.courseName}</h3>
                           {sub.submissionMode === 'advanced' && <Badge className="bg-blue-50 text-[#006BFF] border-none text-[9px] font-black px-3 py-1 rounded-lg shadow-sm">ADVANCED</Badge>}
                        </div>
                        <div className="flex flex-wrap items-center gap-6 text-[10px] font-black uppercase tracking-widest text-slate-400">
                          <span className="flex items-center gap-2 px-1 py-1 group-hover:text-[#1A1A2E] transition-colors">
                            <Globe className="w-3.5 h-3.5 opacity-40" /> 
                            {sub.category} 
                          </span>
                          <span className="h-1 w-1 bg-slate-200 rounded-full" />
                          <span className="flex items-center gap-2 group-hover:text-[#1A1A2E] transition-colors">
                             <Clock className="w-3.5 h-3.5 opacity-40" /> 
                             {new Date(sub.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                          </span>
                          <span className="h-1 w-1 bg-slate-200 rounded-full" />
                          <span className="flex items-center gap-2 bg-slate-50 text-[#1A1A2E] px-4 py-2 rounded-xl border border-slate-100 shadow-sm font-black group-hover:border-[#006BFF]/20 group-hover:bg-blue-50/30 transition-all">
                            <Sparkles className="w-3.5 h-3.5 text-[#006BFF]" /> 
                            ₹{sub.priceLow} — ₹{sub.priceHigh}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between lg:justify-end gap-10">
                        <div className="scale-125 transform-gpu">{renderStatusBadge(sub.status)}</div>
                        <div className={`w-14 h-14 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300 transition-all duration-700 shadow-inner group-hover/card:bg-blue-50 group-hover/card:text-[#006BFF] ${isExpanded ? 'rotate-180 bg-[#1A1A2E] text-white ring-8 ring-slate-50' : ''}`}>
                          <ChevronDown size={24} strokeWidth={3} />
                        </div>
                      </div>
                    </div>

                    {isExpanded && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        className="mt-14 pt-14 border-t-2 border-slate-50"
                      >
                        <div className="grid grid-cols-1 xl:grid-cols-12 gap-16">
                          {/* Left Column: Metadata & Objectives (4/12) */}
                          <div className="xl:col-span-4 space-y-12">
                            <div className="space-y-6">
                              <div className="flex items-center gap-3">
                                <p className="text-[10px] font-black text-[#006BFF] uppercase tracking-[0.4em]">Mission Parameters</p>
                                <div className="h-px flex-1 bg-blue-50" />
                              </div>
                              <div className="flex flex-col gap-4">
                                <div className="bg-slate-50 border border-slate-100 p-6 rounded-3xl group/param hover:border-[#006BFF]/30 transition-all">
                                   <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Learner Ingress Level</p>
                                   <p className="text-xl font-black text-[#1A1A2E] group-hover/param:text-[#006BFF] transition-colors uppercase tracking-tight">{sub.learnerLevel}</p>
                                </div>
                                <div className="bg-slate-50 border border-slate-100 p-6 rounded-3xl group/param hover:border-[#006BFF]/30 transition-all">
                                   <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Category Manifest</p>
                                   <p className="text-xl font-black text-[#1A1A2E] group-hover/param:text-[#006BFF] transition-colors uppercase tracking-tight">{sub.category}</p>
                                </div>
                              </div>
                            </div>

                            <div className="space-y-6">
                              <div className="flex items-center gap-3">
                                <p className="text-[10px] font-black text-[#006BFF] uppercase tracking-[0.4em]">Core Directives</p>
                                <div className="h-px flex-1 bg-blue-50" />
                              </div>
                              <p className="text-base font-bold text-slate-500 leading-relaxed border-l-4 border-[#006BFF] pl-8 py-2 italic bg-slate-50/50 rounded-r-2xl">
                                {sub.courseObjectives || 'No objectives provided.'}
                              </p>
                            </div>

                            {sub.requiresApiKey && (
                              <div className="p-6 bg-slate-900 rounded-[32px] border border-white/5 shadow-2xl relative overflow-hidden group">
                                <div className="absolute -top-4 -right-4 opacity-10 group-hover:scale-110 transition-transform">
                                   <ShieldCheck className="w-24 h-24 text-[#006BFF]" />
                                </div>
                                <div className="relative z-10">
                                   <div className="flex items-center gap-3 mb-4">
                                      <div className="p-2 bg-[#006BFF] rounded-lg shadow-lg shadow-blue-500/20"><ShieldCheck className="w-4 h-4 text-white" /></div>
                                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.4em]">Security Manifest</p>
                                   </div>
                                   <p className="text-sm font-black text-white uppercase tracking-widest leading-snug">Private Encryption Key<br/><span className="text-[#006BFF]">Enabled for Ingress</span></p>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Right Column: Curriculum & Pricing (8/12) */}
                          <div className="xl:col-span-8 space-y-12">
                             {/* Curriculum Map */}
                             <div className="bg-slate-50/80 rounded-[48px] p-10 border border-slate-100 space-y-10 relative overflow-hidden">
                                <div className="absolute top-0 right-0 p-12 opacity-5 pointer-events-none">
                                   <Cpu className="w-64 h-64 text-[#006BFF]" />
                                </div>
                                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
                                   <div className="space-y-1">
                                      <h5 className="text-[10px] font-black text-[#006BFF] uppercase tracking-[0.4em]">Structural Roadmap</h5>
                                      <h6 className="text-3xl font-black text-[#1A1A2E] tracking-tighter uppercase">Curriculum Framework</h6>
                                   </div>
                                   <Badge className="bg-[#1A1A2E] text-white border-none text-[10px] px-6 py-2.5 rounded-2xl font-black uppercase tracking-widest shadow-xl shadow-navy-900/10">
                                      {(sub.structuredCurriculum || []).length} Sequence Clusters
                                   </Badge>
                                </div>

                                <div className="space-y-6 max-h-[700px] overflow-y-auto pr-4 custom-scrollbar-blue relative z-10">
                                   {sub.submissionMode === 'simple' ? (
                                      <div className="space-y-8">
                                         <div className="bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm flex items-center justify-between">
                                            <div className="flex items-center gap-6">
                                               <div className="w-16 h-16 rounded-2xl bg-blue-50 flex items-center justify-center border border-blue-100"><Layout className="w-8 h-8 text-[#006BFF]" /></div>
                                               <div>
                                                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Signals</p>
                                                  <p className="text-2xl font-black text-[#1A1A2E] uppercase tracking-tighter">{sub.moduleCount} Primary Modules</p>
                                               </div>
                                            </div>
                                         </div>
                                         <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            {(sub.uploadedDocuments || []).map((doc: any, i: number) => (
                                               <div key={i} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center justify-between group hover:border-[#006BFF]/30 transition-all">
                                                  <div className="flex items-center gap-3 overflow-hidden">
                                                     <FileText className="w-4 h-4 text-[#006BFF]/60" />
                                                     <span className="text-sm font-bold text-slate-700 truncate">{doc?.name || 'Document'}</span>
                                                  </div>
                                                  <a href={doc.url} target="_blank" rel="noreferrer" className="p-2 hover:bg-blue-50 rounded-lg text-[#006BFF] transition-all"><ExternalLink className="w-4 h-4" /></a>
                                               </div>
                                            ))}
                                         </div>
                                      </div>
                                   ) : (
                                      (sub.structuredCurriculum || []).map((module: any, mIdx: number) => (
                                         <div key={module.id || mIdx} className="space-y-6">
                                            <div className="flex items-center gap-5 py-5 px-8 bg-[#1A1A2E] rounded-[32px] shadow-2xl shadow-navy-900/10 border border-white/5 group hover:translate-x-1 transition-all">
                                               <div className="w-12 h-12 rounded-2xl bg-[#006BFF] text-white flex items-center justify-center font-black text-lg shadow-xl shadow-blue-500/20">{mIdx + 1}</div>
                                               <div className="font-black text-white text-xl tracking-tighter uppercase">{module.title}</div>
                                               <div className="ml-auto w-2 h-2 rounded-full bg-[#006BFF] animate-pulse" />
                                            </div>
                                            <div className="ml-8 pl-10 border-l-[3px] border-blue-100/50 space-y-6 py-2">
                                               {module.children?.map((topic: any, tIdx: number) => (
                                                  <div key={topic.id || tIdx} className="bg-white border border-slate-100 rounded-[32px] p-8 shadow-sm hover:shadow-xl hover:shadow-blue-500/5 transition-all duration-300 space-y-6 group/topic">
                                                     <div className="flex justify-between items-start gap-4">
                                                        <div className="space-y-1">
                                                           <p className="text-[9px] font-black text-[#006BFF] uppercase tracking-[0.2em] opacity-60">Terminal {tIdx + 1}</p>
                                                           <div className="font-black text-[#1A1A2E] text-xl tracking-tight group-hover/topic:text-[#006BFF] transition-colors uppercase">{topic.title}</div>
                                                        </div>
                                                        <Badge variant="outline" className="h-10 px-6 rounded-xl border-slate-100 text-[#1A1A2E] font-black uppercase tracking-widest text-[10px] gap-2 shadow-sm bg-slate-50">
                                                           <Clock className="w-4 h-4 text-[#006BFF]" /> {topic.duration}T Units
                                                        </Badge>
                                                     </div>
                                                     
                                                     {topic.tutorNotes && (
                                                        <div className="bg-slate-50/80 p-6 rounded-[24px] border border-slate-100">
                                                           <p className="text-[11px] font-bold text-slate-500 leading-loose italic opacity-80">{topic.tutorNotes}</p>
                                                        </div>
                                                     )}

                                                     <div className="flex flex-wrap gap-3 pt-2">
                                                        <span className="bg-blue-50 text-[#006BFF] text-[9px] px-4 py-2 rounded-xl font-black uppercase tracking-widest border border-blue-100 shadow-sm">{topic.deliveryFormat} PROTOCOL</span>
                                                        <span className="bg-[#1A1A2E] text-white text-[9px] px-4 py-2 rounded-xl font-black uppercase tracking-widest shadow-xl shadow-navy-900/10">{topic.hostType} ENGINE</span>
                                                     </div>

                                                     {(topic.resources?.length > 0 || topic.videoLinks?.length > 0) && (
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-4">
                                                           {topic.resources?.map((res: any, rIdx: number) => (
                                                              <div key={rIdx} className="flex items-center justify-between bg-slate-50/50 p-4 rounded-2xl border border-slate-100 group/res hover:bg-white hover:border-[#006BFF]/20 transition-all">
                                                                 <div className="flex items-center gap-3 overflow-hidden">
                                                                    <div className="p-2 bg-white rounded-lg shadow-sm border border-slate-100"><FileText className="w-3.5 h-3.5 text-slate-400 group-hover/res:text-[#006BFF] transition-colors" /></div>
                                                                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest truncate">{res.name}</span>
                                                                 </div>
                                                                 <ExternalLink className="w-3.5 h-3.5 opacity-20" />
                                                              </div>
                                                           ))}
                                                           {topic.videoLinks?.map((vlink: string, vIdx: number) => (
                                                              <div key={vIdx} className="flex items-center gap-4 bg-blue-50/30 p-4 rounded-2xl border border-blue-100/30 group/vid cursor-pointer hover:bg-[#006BFF] transition-all duration-300">
                                                                 <div className="p-2 bg-white rounded-lg shadow-sm"><PlayCircle className="w-4 h-4 text-[#006BFF]" /></div>
                                                                 <span className="text-[10px] font-black text-[#006BFF] uppercase tracking-widest truncate group-hover/vid:text-white transition-colors">{vlink}</span>
                                                              </div>
                                                           ))}
                                                        </div>
                                                     )}
                                                  </div>
                                               ))}
                                            </div>
                                         </div>
                                      ))
                                   )}
                                </div>
                             </div>

                             {/* Pricing Protocol */}
                             <div className="bg-[#1A1A2E] rounded-[56px] p-12 lg:p-16 text-white shadow-2xl relative overflow-hidden border border-white/5 group/pricing">
                                <div className="absolute top-0 right-0 p-20 opacity-5 group-hover:scale-105 transition-transform duration-1000 pointer-events-none">
                                   <Sparkles className="w-72 h-72 text-[#006BFF]" />
                                </div>
                                <div className="flex flex-col gap-12 relative z-10">
                                   <div className="space-y-2">
                                      <p className="text-[10px] font-black text-[#006BFF] uppercase tracking-[0.5em]">Monetary Protocol</p>
                                      <h6 className="text-4xl font-black tracking-tighter uppercase">Commercial Value Analysis</h6>
                                   </div>
                                   
                                   <div className="flex flex-wrap lg:flex-nowrap items-center gap-16">
                                      <div className="space-y-4">
                                         <p className="text-[10px] text-slate-400 uppercase font-black tracking-[0.3em] opacity-60">Alpha Ingress Floor</p>
                                         <div className="flex items-baseline gap-4">
                                            <span className="text-4xl text-[#006BFF] font-black italic">₹</span>
                                            <p className="text-8xl font-black text-white tracking-tighter tabular-nums leading-none">
                                               {(sub.priceLow || 0).toLocaleString()}
                                            </p>
                                         </div>
                                      </div>

                                      <div className="hidden lg:block w-px h-32 bg-white/10" />

                                      <div className="space-y-4">
                                         <p className="text-[10px] text-slate-400 uppercase font-black tracking-[0.3em] opacity-60">Omega Ceiling Threshold</p>
                                         <div className="flex items-baseline gap-4">
                                            <span className="text-4xl text-[#006BFF] font-black italic">₹</span>
                                            <p className="text-8xl font-black text-white tracking-tighter tabular-nums leading-none">
                                               {(sub.priceHigh || 0).toLocaleString()}
                                            </p>
                                         </div>
                                      </div>

                                      <div className="lg:ml-auto w-full lg:w-auto bg-white/5 backdrop-blur-3xl px-10 py-8 rounded-[40px] border border-white/10 flex items-center gap-6 shadow-2xl">
                                         <div className="p-4 bg-[#006BFF] rounded-2xl shadow-2xl shadow-blue-500/40 transform -rotate-3">
                                            <ShieldCheck className="w-8 h-8 text-white" />
                                         </div>
                                         <div className="space-y-1">
                                            <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.3em]">Validation State</p>
                                            <p className="text-lg font-black uppercase tracking-widest text-[#006BFF]">Manifest Authenticated</p>
                                         </div>
                                      </div>
                                   </div>
                                </div>
                             </div>
                          </div>
                        </div>
                      </motion.div>
                    )}
                   </CardContent>
                 </Card>
                 );
               })}
             </div>
            
            <div className="mt-20 p-12 bg-white rounded-[48px] border border-slate-100 flex flex-col md:flex-row items-center gap-10 relative overflow-hidden shadow-[0_32px_64px_-16px_rgba(0,0,0,0.05)]">
              <div className="p-6 bg-[#006BFF] rounded-3xl shadow-2xl shadow-blue-500/30">
                <Sparkles className="w-10 h-10 text-white animate-pulse" />
              </div>
              <div className="flex-1">
                <h4 className="font-black text-2xl text-[#1A1A2E] uppercase tracking-tighter mb-2">Signal Processing In-Progress</h4>
                <p className="text-slate-400 font-bold leading-relaxed text-sm max-w-2xl opacity-80 uppercase tracking-widest">
                  Our curriculum architecture team is currently validating your blueprints. Access will be granted upon clearance.
                </p>
              </div>
              <div className="flex items-center gap-2 px-5 py-3 bg-blue-50 rounded-2xl border border-blue-100">
                <div className="w-2 h-2 bg-[#006BFF] rounded-full animate-ping" />
                <span className="text-[9px] font-black text-[#006BFF] uppercase tracking-[0.2em]">Queue Position: Alpha</span>
              </div>
            </div>
          </div>
        </div>
      </SiteLayout>
    );
  }

  // Wizard View
  const selectedNode = getSelectedNode();
  const totals = calculateTotals();

  return (
    <SiteLayout headerProps={{ onLogout: () => logoutAndRedirect("/") }}>
      <div className="min-h-screen bg-[#F8FAFF] py-20 px-4">
        <div className="max-w-6xl mx-auto mb-16">
          <Button
            variant="ghost"
            onClick={() => setLocation("/tutors")}
            className="mb-12 flex items-center gap-2 text-slate-400 hover:text-[#006BFF] transition-all p-0 hover:bg-transparent -ml-1 group font-black text-[10px] uppercase tracking-widest"
          >
            <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            Back to Command Center
          </Button>
          <div className="text-center mb-16">
            <h1 className="text-5xl font-black tracking-tighter text-[#1A1A2E] uppercase mb-4">
              Curriculum Architect
            </h1>
            <p className="text-sm font-black text-slate-400 uppercase tracking-widest opacity-60">
              Prototype and manifest your course blueprints.
            </p>
          </div>

          <div className="relative flex justify-between items-center px-4 max-w-4xl mx-auto mb-20">
            <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-200 -translate-y-1/2 z-0" />
            {STEPS.map((step) => (
              <div key={step.id} className="relative z-10 flex flex-col items-center">
                <div
                  className={`w-12 h-12 rounded-[18px] flex items-center justify-center transition-all duration-500 border-2 shadow-sm ${currentStep === step.id
                    ? "bg-[#006BFF] border-[#006BFF] shadow-xl shadow-blue-500/30 scale-110"
                    : currentStep > step.id
                      ? "bg-[#1A1A2E] border-[#1A1A2E] shadow-lg shadow-navy-900/10"
                      : "bg-white border-slate-100"
                    }`}
                >
                  {renderStepIcon(step.id)}
                </div>
                <span className={`text-[10px] mt-4 font-black uppercase tracking-widest hidden sm:block ${currentStep === step.id ? "text-[#006BFF]" : "text-slate-400 opacity-60"}`}>
                  {step.id}. {step.title}
                </span>
              </div>
            ))}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
            >
              <Card className="shadow-[0_8px_30px_rgb(0,0,0,0.04)] border-slate-100 overflow-hidden bg-white rounded-xl">
                {currentStep !== 1 && (
                  <CardHeader className="bg-white border-b border-slate-100 pb-4">
                    <CardTitle className="text-2xl font-bold flex items-center gap-2">
                      {STEPS[currentStep - 1].title}
                    </CardTitle>
                  </CardHeader>
                )}

                <CardContent className="p-8">
                  {/* STEP 1: METADATA */}
                  {currentStep === 1 && (
                    <div className="max-w-4xl mx-auto py-6">
                      <div className="flex items-center gap-4 mb-10">
                         <div className="w-2 h-8 bg-[#006BFF] rounded-full shadow-lg shadow-blue-500/20"></div>
                         <h2 className="text-2xl font-black text-[#1A1A2E] uppercase tracking-tighter">Blueprint Initialization</h2>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-12">
                        {/* Left Column: Core Details */}
                        <div className="space-y-10">
                           <div className="space-y-4">
                             <Label htmlFor="courseName" className="text-[10px] font-black uppercase tracking-[0.3em] text-[#1A1A2E] ml-1">Blueprint Cipher / Title*</Label>
                             <Input
                               id="courseName"
                               placeholder="e.g. DARK MATTER PHYSICS"
                               value={formData.courseName}
                               onChange={(e) => updateFormData("courseName", e.target.value)}
                               className="h-14 border-slate-100 bg-slate-50 rounded-2xl text-sm font-black tracking-tight focus:border-[#006BFF]/30 focus:ring-[#006BFF]/10 transition-all"
                             />
                           </div>
                           
                           <div className="space-y-4">
                             <Label htmlFor="category" className="text-[10px] font-black uppercase tracking-[0.3em] text-[#1A1A2E] ml-1">Expertise Cluster / Category</Label>
                             <div className="space-y-3">
                               <Select value={formData.category} onValueChange={(val) => updateFormData("category", val)}>
                                 <SelectTrigger className="h-14 border-slate-100 bg-slate-50 rounded-2xl text-sm font-black tracking-tight focus:border-[#006BFF]/30 focus:ring-[#006BFF]/10 transition-all">
                                   <SelectValue placeholder="Select expertise node" />
                                 </SelectTrigger>
                                 <SelectContent className="rounded-2xl border-slate-100">
                                   <SelectItem value="Fullstack Development">Fullstack Development</SelectItem>
                                   <SelectItem value="Artificial Intelligence">Artificial Intelligence</SelectItem>
                                   <SelectItem value="Data Science">Data Science</SelectItem>
                                   <SelectItem value="Science">Science</SelectItem>
                                   <SelectItem value="Mathematics">Mathematics</SelectItem>
                                   <SelectItem value="Engineering">Engineering</SelectItem>
                                   <SelectItem value="Design">Design</SelectItem>
                                   <SelectItem value="Business">Business</SelectItem>
                                   <SelectItem value="Marketing">Marketing</SelectItem>
                                   <SelectItem value="Others">Others</SelectItem>
                                 </SelectContent>
                               </Select>
                             </div>
                           </div>

                           <div className="space-y-4">
                             <Label className="text-[10px] font-black uppercase tracking-[0.3em] text-[#1A1A2E] ml-1">Learner Complexity / Level</Label>
                             <div className="flex gap-4">
                               {["Beginner", "Intermediate", "Advanced"].map((lvl) => (
                                 <Button
                                   key={lvl}
                                   variant="outline"
                                   onClick={() => updateFormData("learnerLevel", lvl)}
                                   className={cn(
                                      "h-12 flex-1 rounded-2xl border-slate-100 text-slate-400 bg-slate-50 justify-center gap-2 font-black text-[10px] uppercase tracking-widest transition-all hover:bg-slate-100",
                                      formData.learnerLevel === lvl ? "border-[#006BFF] bg-blue-50 text-[#006BFF] ring-2 ring-[#006BFF]/10 shadow-sm" : ""
                                   )}
                                 >
                                   {lvl}
                                 </Button>
                               ))}
                             </div>
                           </div>

                           <div className="space-y-4">
                             <Label className="text-[10px] font-black uppercase tracking-[0.3em] text-[#1A1A2E] ml-1">Access Protocol / API Key</Label>
                             <div className="flex gap-4">
                               {[
                                 { label: 'Required', val: true },
                                 { label: 'Not Required', val: false }
                               ].map((opt) => (
                                 <Button
                                   key={opt.label}
                                   variant="outline"
                                   onClick={() => updateFormData("requiresApiKey", opt.val)}
                                   className={cn(
                                        "h-12 flex-1 rounded-2xl border-slate-100 text-slate-400 bg-slate-50 justify-center gap-2 font-black text-[10px] uppercase tracking-widest transition-all hover:bg-slate-100",
                                        formData.requiresApiKey === opt.val ? "border-[#006BFF] bg-blue-50 text-[#006BFF] ring-2 ring-[#006BFF]/10 shadow-sm" : ""
                                   )}
                                 >
                                   {opt.label}
                                 </Button>
                               ))}
                             </div>
                             
                             {formData.requiresApiKey && (
                               <motion.div 
                                 initial={{ opacity: 0, height: 0 }} 
                                 animate={{ opacity: 1, height: "auto" }} 
                                 className="pt-3"
                               >
                                 <Label htmlFor="apiKeyEncrypted" className="text-sm font-bold text-slate-800 mb-1.5 block">API Key Value</Label>
                                 <p className="text-xs text-slate-400 mb-2">Paste your third-party API key here. It will be encrypted.</p>
                                 <Input
                                   id="apiKeyEncrypted"
                                   type="password"
                                   placeholder="sk-..."
                                   value={formData.apiKeyEncrypted}
                                   onChange={(e) => updateFormData("apiKeyEncrypted", e.target.value)}
                                   className="h-10 border-slate-200 rounded-lg text-sm bg-white"
                                 />
                               </motion.div>
                             )}
                           </div>
                        </div>

                        {/* Right Column: Course Objectives */}
                        <div className="space-y-6">
                           <div className="flex items-center gap-2 mb-2">
                             <div className="w-1 h-5 bg-[#006BFF] rounded-full shadow-lg shadow-blue-500/20"></div>
                             <h3 className="text-[10px] font-black text-[#1A1A2E] uppercase tracking-[0.3em]">Course Objectives</h3>
                           </div>
                           
                           <div className="space-y-1.5">
                             <p className="text-xs text-slate-400">Describe what learners will achieve after completing this course.</p>
                             <Textarea
                               id="courseObjectives"
                               placeholder="e.g. By the end of this course, learners will be able to&#10;1. Understand core ML concepts&#10;2. Build basic models..."
                               rows={8}
                               value={formData.courseObjectives}
                               onChange={(e) => updateFormData("courseObjectives", e.target.value)}
                               className="resize-none border-slate-200 rounded-lg text-sm"
                             />
                           </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: CHOOSE MODE */}
                  {currentStep === 2 && (
                    <div className="max-w-4xl mx-auto py-6">
                      <div className="flex items-center gap-4 mb-10">
                        <div className="w-2 h-8 bg-[#006BFF] rounded-full shadow-lg shadow-blue-500/20"></div>
                        <h2 className="text-2xl font-black text-[#1A1A2E] uppercase tracking-tighter">Manifestation Path</h2>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <Card 
                          className={cn(
                            "cursor-pointer border-2 transition-all duration-500 p-10 rounded-[40px] flex flex-col gap-6 relative overflow-hidden group",
                            formData.submissionMode === "advanced" 
                              ? "border-[#006BFF] bg-blue-50/30 shadow-2xl shadow-blue-500/10" 
                              : "border-slate-100 hover:border-slate-200"
                          )}
                          onClick={() => updateFormData("submissionMode", "advanced")}
                        >
                          <div className={cn(
                            "w-16 h-16 rounded-[22px] flex items-center justify-center transition-all duration-500",
                            formData.submissionMode === "advanced" ? "bg-[#006BFF] text-white shadow-xl shadow-blue-500/30 scale-110" : "bg-slate-50 text-slate-300 group-hover:bg-blue-50 group-hover:text-[#006BFF]"
                          )}>
                            <GitMerge className="w-8 h-8" />
                          </div>
                          <div>
                            <h3 className="text-xl font-black text-[#1A1A2E] uppercase tracking-tighter mb-2">Curriculum Architecture</h3>
                            <p className="text-sm font-bold text-slate-400 leading-relaxed uppercase tracking-widest opacity-60">Full hierarchical node mapping with AI transformation.</p>
                          </div>
                          <div className={cn(
                            "mt-auto flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.2em]",
                            formData.submissionMode === "advanced" ? "text-[#006BFF]" : "text-slate-300"
                          )}>
                             <Sparkles className="w-3.5 h-3.5" /> Manifest Deep Signal
                          </div>
                        </Card>
 
                        <Card 
                          className={cn(
                            "cursor-pointer border-2 transition-all duration-500 p-10 rounded-[40px] flex flex-col gap-6 relative overflow-hidden group",
                            formData.submissionMode === "simple" 
                              ? "border-[#006BFF] bg-blue-50/30 shadow-2xl shadow-blue-500/10" 
                              : "border-slate-100 hover:border-slate-200"
                          )}
                          onClick={() => updateFormData("submissionMode", "simple")}
                        >
                          <div className={cn(
                            "w-16 h-16 rounded-[22px] flex items-center justify-center transition-all duration-500",
                            formData.submissionMode === "simple" ? "bg-[#006BFF] text-white shadow-xl shadow-blue-500/30 scale-110" : "bg-slate-50 text-slate-300 group-hover:bg-blue-50 group-hover:text-[#006BFF]"
                          )}>
                            <FileText className="w-8 h-8" />
                          </div>
                          <div>
                            <h3 className="text-xl font-black text-[#1A1A2E] uppercase tracking-tighter mb-2">Direct Initialization</h3>
                            <p className="text-sm font-bold text-slate-400 leading-relaxed uppercase tracking-widest opacity-60">Upload existing blueprints and manifests for manual review.</p>
                          </div>
                          <div className={cn(
                            "mt-auto flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.2em]",
                            formData.submissionMode === "simple" ? "text-[#006BFF]" : "text-slate-300"
                          )}>
                             <ShieldCheck className="w-3.5 h-3.5" /> Standard Protocol
                          </div>
                        </Card>
                      </div>
                    </div>
                  )}

                  {/* STEP 3: STRUCTURE */}
                  {currentStep === 3 && (
                    <div className="pb-10">
                      {formData.submissionMode === "simple" ? (
                        <div className="space-y-12 max-w-4xl mx-auto py-10">
                          <div className="bg-[#1A1A2E] rounded-[48px] p-12 text-white relative overflow-hidden shadow-2xl border border-white/5 group">
                            <div className="absolute top-0 right-0 p-16 opacity-5 group-hover:scale-110 transition-transform duration-1000">
                               <Layout className="w-64 h-64" />
                            </div>
                            <div className="relative z-10 space-y-8">
                               <div>
                                  <h3 className="text-[10px] font-black text-[#006BFF] uppercase tracking-[0.5em] mb-3">Signal Quantization</h3>
                                  <h4 className="text-4xl font-black tracking-tighter uppercase leading-none">Module Frequency</h4>
                                  <p className="text-slate-400 font-bold mt-4 text-sm max-w-md opacity-80 uppercase tracking-widest leading-relaxed">Define the structural module count for your curriculum. AI will transform these into standard nodes.</p>
                               </div>
                               
                               <div className="flex items-center gap-6">
                                 <Button
                                   variant="outline"
                                   onClick={() => updateFormData("moduleCount", Math.max(1, formData.moduleCount - 1))}
                                   className="h-20 w-20 rounded-3xl border-white/10 bg-white/5 hover:bg-[#006BFF] hover:border-[#006BFF] transition-all text-2xl font-black text-white"
                                 >
                                   —
                                 </Button>
                                 <div className="h-24 w-40 bg-white/5 rounded-[32px] border border-white/10 flex items-center justify-center shadow-inner">
                                    <span className="text-6xl font-black text-[#006BFF] tabular-nums tracking-tighter">{formData.moduleCount}</span>
                                 </div>
                                 <Button
                                   variant="outline"
                                   onClick={() => updateFormData("moduleCount", formData.moduleCount + 1)}
                                   className="h-20 w-20 rounded-3xl border-white/10 bg-white/5 hover:bg-[#006BFF] hover:border-[#006BFF] transition-all text-2xl font-black text-white"
                                 >
                                   +
                                 </Button>
                               </div>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                             <div className="bg-white border-2 border-slate-50 rounded-[48px] p-12 shadow-sm hover:shadow-xl hover:border-[#006BFF]/20 transition-all group">
                               <div className="flex justify-between items-start mb-10">
                                 <div className="space-y-1">
                                   <p className="text-[10px] font-black text-[#006BFF] uppercase tracking-widest">Protocol / Input</p>
                                   <h3 className="text-2xl font-black text-[#1A1A2E] uppercase tracking-tighter">Bulk Manifest</h3>
                                   <p className="text-slate-400 font-bold text-xs uppercase tracking-widest opacity-60 mt-1">Attach all PDF/Slide assets.</p>
                                 </div>
                                 <Button 
                                    onClick={() => document.getElementById("simple-bulk")?.click()}
                                    className="bg-slate-50 text-[#1A1A2E] hover:bg-[#006BFF] hover:text-white rounded-2xl h-14 px-8 font-black text-[10px] uppercase tracking-widest transition-all shadow-sm"
                                 >
                                   <Upload className="w-4 h-4 mr-3 stroke-[3]" /> Ingest
                                 </Button>
                                 <input id="simple-bulk" type="file" multiple hidden onChange={handleSimpleFileChange} />
                               </div>

                               <div className="space-y-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                                 {formData.uploadedDocuments.length > 0 ? (
                                   formData.uploadedDocuments.map((doc, i) => (
                                     <div key={i} className="flex items-center justify-between p-4 bg-slate-50/50 rounded-2xl border border-slate-100 group/item hover:bg-white transition-all">
                                       <div className="flex items-center gap-4 overflow-hidden">
                                         <div className="p-2 bg-white rounded-xl shadow-sm"><FileText className="text-[#006BFF] w-4 h-4"/></div>
                                         <span className="font-black text-[#1A1A2E] text-[10px] uppercase tracking-widest truncate max-w-[120px]">{doc.name}</span>
                                       </div>
                                       <Button variant="ghost" size="sm" onClick={() => updateFormData("uploadedDocuments", formData.uploadedDocuments.filter((_, idx) => idx !== i))} className="h-8 w-8 text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all">
                                         <Trash2 className="w-3.5 h-3.5"/>
                                       </Button>
                                     </div>
                                   ))
                                 ) : (
                                   <div className="text-center py-12 px-6 border-2 border-dashed border-slate-100 rounded-3xl bg-slate-50/30">
                                     <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">No signals ingested yet</p>
                                   </div>
                                 )}
                               </div>
                             </div>

                             <div className="bg-white border-2 border-slate-50 rounded-[48px] p-12 shadow-sm hover:shadow-xl hover:border-[#006BFF]/20 transition-all group">
                               <div className="flex justify-between items-start mb-10">
                                 <div className="space-y-1">
                                   <p className="text-[10px] font-black text-[#006BFF] uppercase tracking-widest">Visual / Signals</p>
                                   <h3 className="text-2xl font-black text-[#1A1A2E] uppercase tracking-tighter">Video Links</h3>
                                   <p className="text-slate-400 font-bold text-xs uppercase tracking-widest opacity-60 mt-1">External course context.</p>
                                 </div>
                               </div>
                               
                               <div className="flex gap-3 mb-8">
                                 <Input 
                                   placeholder="https://youtube.com/..." 
                                   value={simpleVideoInput} 
                                   onChange={e => setSimpleVideoInput(e.target.value)} 
                                   onKeyDown={(e) => {
                                     if(e.key === 'Enter' && simpleVideoInput) {
                                       updateFormData("videoLinks", [...formData.videoLinks, simpleVideoInput]);
                                       setSimpleVideoInput("");
                                     }
                                   }}
                                   className="h-14 bg-slate-50 border-slate-100 rounded-2xl text-[11px] font-bold px-6 focus:bg-white transition-all"
                                 />
                                 <Button 
                                   onClick={() => {
                                     if(simpleVideoInput) {
                                       updateFormData("videoLinks", [...formData.videoLinks, simpleVideoInput]);
                                       setSimpleVideoInput("");
                                     }
                                   }}
                                   className="h-14 w-14 rounded-2xl bg-[#006BFF] text-white shadow-lg shadow-blue-500/20"
                                 >
                                   <Plus className="w-5 h-5 stroke-[4]" />
                                 </Button>
                               </div>

                               <div className="space-y-3 max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                                 {formData.videoLinks.length > 0 ? (
                                   formData.videoLinks.map((url, i) => (
                                     <div key={i} className="flex items-center justify-between p-4 bg-slate-50/50 rounded-2xl border border-slate-100 hover:bg-white transition-all">
                                       <div className="flex items-center gap-4 overflow-hidden">
                                         <div className="p-2 bg-white rounded-xl shadow-sm"><Video className="text-[#006BFF] w-4 h-4"/></div>
                                         <span className="font-black text-[#1A1A2E] truncate text-[10px] uppercase tracking-widest max-w-[120px]">{url}</span>
                                       </div>
                                       <Button variant="ghost" size="sm" onClick={() => updateFormData("videoLinks", formData.videoLinks.filter((_, idx) => idx !== i))} className="h-8 w-8 text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all">
                                         <Trash2 className="w-3.5 h-3.5"/>
                                       </Button>
                                     </div>
                                   ))
                                 ) : (
                                   <div className="text-center py-12 px-6 border-2 border-dashed border-slate-100 rounded-3xl bg-slate-50/30">
                                     <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">No visual links added</p>
                                   </div>
                                 )}
                               </div>
                             </div>
                          </div>
                        </div>
                      ) : (
                        // ADVANCED MODE - TREE AND EDITOR
                        <div className="flex flex-col lg:flex-row gap-8 -mx-6 h-[750px]">
                           {/* Tree View Left */}
                           <div className="w-full lg:w-[380px] bg-[#1A1A2E] rounded-[48px] p-10 flex flex-col shadow-2xl relative overflow-hidden border border-white/5">
                              <div className="absolute -top-10 -left-10 w-40 h-40 bg-[#006BFF] rounded-full blur-[100px] opacity-10" />
                              <div className="relative z-10 flex flex-col h-full">
                                 <div className="flex items-center justify-between mb-10 overflow-hidden">
                                    <div className="space-y-1">
                                       <p className="text-[#006BFF] font-black text-[9px] uppercase tracking-[0.4em]">Structural</p>
                                       <h3 className="font-black text-white uppercase tracking-tighter text-2xl leading-none">Node Map</h3>
                                    </div>
                                    <div className="flex gap-2">
                                       <Button size="icon" onClick={() => addNode(null, 'module')} className="w-10 h-10 rounded-xl bg-white/5 hover:bg-[#006BFF] text-white transition-all shadow-sm">
                                          <Plus className="w-4 h-4" />
                                       </Button>
                                       <Button size="icon" onClick={handleAIGenerate} disabled={isGeneratingAI} className="w-10 h-10 rounded-xl bg-[#006BFF] hover:bg-blue-600 text-white shadow-lg shadow-blue-500/20">
                                          {isGeneratingAI ? <Loader2 className="w-4 h-4 animate-spin"/> : <Sparkles className="w-4 h-4"/>}
                                       </Button>
                                    </div>
                                 </div>
                                 
                                 <div className="flex-1 overflow-y-auto pr-4 custom-scrollbar-dark space-y-4">
                                    {formData.structuredCurriculum.length === 0 && !isGeneratingAI && (
                                       <div className="text-center py-16 px-6 bg-white/5 rounded-3xl border border-dashed border-white/10">
                                          <Cpu className="w-10 h-10 text-white/10 mx-auto mb-4" />
                                          <p className="text-xs font-black text-white/60 uppercase tracking-widest mb-6 leading-relaxed">System awaiting blueprint initialization.</p>
                                          <Button onClick={handleAIGenerate} className="bg-white/5 text-white border border-white/10 w-full rounded-2xl h-12 uppercase tracking-widest font-black text-[9px] hover:bg-white hover:text-[#1A1A2E] transition-all">
                                             <Sparkles className="w-3.5 h-3.5 mr-2" /> AI Architecture
                                          </Button>
                                       </div>
                                    )}

                                    {isGeneratingAI && (
                                       <div className="text-center py-20 px-6">
                                          <div className="relative w-16 h-16 mx-auto mb-8">
                                             <div className="absolute inset-0 bg-[#006BFF] rounded-full animate-ping opacity-20" />
                                             <div className="relative w-16 h-16 bg-[#006BFF] rounded-2xl flex items-center justify-center shadow-2xl shadow-blue-500/30">
                                                <Sparkles className="w-8 h-8 text-white" />
                                             </div>
                                          </div>
                                          <p className="text-[10px] font-black text-white uppercase tracking-[0.4em] animate-pulse">Processing Job Signals</p>
                                          <p className="text-[9px] text-slate-500 uppercase tracking-widest mt-3 leading-relaxed">Synthesizing market pillars into nodes...</p>
                                       </div>
                                    )}
                                    
                                    <div className="space-y-1">
                                       {formData.structuredCurriculum.map(node => {
                                          const renderNode = (n: CourseNode, depth: number) => {
                                             const isExpanded = expandedNodes.has(n.id);
                                             const isSelected = selectedNodeId === n.id;
                                             
                                             return (
                                                <div key={n.id} className="w-full">
                                                   <div 
                                                      className={cn(
                                                         "group flex items-center gap-3 py-4 px-4 rounded-2xl cursor-pointer transition-all border border-transparent",
                                                         isSelected 
                                                            ? "bg-[#006BFF] text-white shadow-2xl shadow-blue-500/30 border-blue-400/20" 
                                                            : "text-slate-400 hover:bg-white/5 hover:text-white"
                                                      )}
                                                      style={{ marginLeft: `${depth * 1}rem`, width: `calc(100% - ${depth * 1}rem)` }}
                                                      onClick={(e) => {
                                                         setSelectedNodeId(n.id);
                                                         if (n.children.length > 0) toggleNodeExpansion(e, n.id);
                                                      }}
                                                   >
                                                      <div className="relative z-10 flex items-center gap-3 w-full overflow-hidden">
                                                         {n.type === 'module' ? (
                                                            <div className={cn("w-2 h-2 rounded-full", isSelected ? "bg-white" : "bg-[#006BFF]")} />
                                                         ) : (
                                                            <div className="w-1.5 h-1.5 rounded-full bg-slate-600 ml-0.5" />
                                                         )}
                                                         
                                                         <span className="truncate flex-1 text-[11px] font-black uppercase tracking-widest">{n.title}</span>
                                                         
                                                         {/* Action Buttons (Visible only on hover or selection) */}
                                                         <div className={cn(
                                                            "flex items-center gap-2 transition-opacity",
                                                            isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                                                         )}>
                                                            {n.type === 'module' && (
                                                               <Button size="icon" className="w-6 h-6 rounded-lg bg-white/20 text-white hover:bg-white hover:text-[#006BFF] transition-all" onClick={(e) => { e.stopPropagation(); addNode(n.id, 'topic'); }}>
                                                                  <Plus className="w-3.5 h-3.5" />
                                                               </Button>
                                                            )}
                                                            <Button size="icon" className="w-6 h-6 rounded-lg bg-white/20 text-white hover:bg-red-500 transition-all" onClick={(e) => { e.stopPropagation(); deleteNode(n.id); }}>
                                                               <Trash2 className="w-3.5 h-3.5" />
                                                            </Button>
                                                         </div>
                                                      </div>
                                                   </div>
                                                   
                                                   {isExpanded && n.children.length > 0 && (
                                                      <div className="flex flex-col mt-1 mb-2 relative">
                                                         <div className="absolute left-4 top-0 bottom-0 w-px bg-white/5" style={{ marginLeft: `${depth * 1}rem` }} />
                                                         {n.children.map(child => renderNode(child, depth + 1))}
                                                      </div>
                                                   )}
                                                </div>
                                             );
                                          };
                                          return renderNode(node, 0);
                                       })}
                                    </div>
                                 </div>
                              </div>
                           </div>

                           {/* Editor Right */}
                           <div className="flex-1 bg-white rounded-[48px] p-12 border-2 border-slate-50 shadow-sm relative overflow-hidden flex flex-col">
                              <div className="flex items-center justify-between mb-12 border-b border-slate-50 pb-8">
                                 <div className="space-y-1">
                                    <p className="text-[#006BFF] font-black text-[10px] uppercase tracking-[0.4em]">Blueprint Node</p>
                                    <h4 className="text-3xl font-black text-[#1A1A2E] uppercase tracking-tighter">Terminal Editor</h4>
                                 </div>
                                 {selectedNode && (
                                    <Badge className="bg-[#1A1A2E] text-white border-none py-2 px-6 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] shadow-xl shadow-navy-900/10">
                                       Status: Open for Revision
                                    </Badge>
                                 )}
                              </div>

                              {selectedNode ? (
                                 <div className="space-y-10 overflow-y-auto pr-6 custom-scrollbar flex-1">
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-10">
                                       <div className="col-span-2 space-y-4">
                                          <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Terminal Objective / Title</Label>
                                          <Input 
                                             value={selectedNode.title} 
                                             onChange={e => updateSelectedNode({ title: e.target.value })} 
                                             className="h-16 bg-slate-50 border-slate-100 rounded-3xl text-lg font-black text-[#1A1A2E] tracking-tighter uppercase px-8 focus:bg-white transition-all shadow-inner"
                                          />
                                       </div>

                                       <div className="space-y-4">
                                          <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Transmission Duration (T Units)</Label>
                                          <div className="flex items-center gap-4">
                                             <div className="flex-1 h-14 bg-slate-50 border border-slate-100 rounded-2xl flex items-center px-6 shadow-inner">
                                                <Input 
                                                   type="number" 
                                                   step="0.5" 
                                                   value={selectedNode.duration} 
                                                   onChange={e => updateSelectedNode({ duration: parseFloat(e.target.value) || 0 })} 
                                                   className="bg-transparent border-none text-xl font-black text-[#1A1A2E] p-0 focus:ring-0"
                                                />
                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">HRS</span>
                                             </div>
                                          </div>
                                       </div>

                                       {selectedNode.type === 'topic' && (
                                          <div className="space-y-4">
                                             <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Delivery Protocol</Label>
                                             <Select value={selectedNode.deliveryFormat} onValueChange={v => updateSelectedNode({ deliveryFormat: v })}>
                                                <SelectTrigger className="h-14 bg-slate-50 border-slate-100 rounded-2xl px-6 font-black text-[11px] uppercase tracking-widest text-[#1A1A2E] focus:bg-white">
                                                   <SelectValue/>
                                                </SelectTrigger>
                                                <SelectContent className="rounded-2xl shadow-2xl">
                                                   <SelectItem value="Video">Video Interface</SelectItem>
                                                   <SelectItem value="Slides">Static Projections</SelectItem>
                                                   <SelectItem value="Text">Literal Stream</SelectItem>
                                                   <SelectItem value="PDF">Binary Document</SelectItem>
                                                   <SelectItem value="Live Session">Real-time Node</SelectItem>
                                                </SelectContent>
                                             </Select>
                                          </div>
                                       )}
                                    </div>

                                    {selectedNode.type === 'topic' && (
                                       <>
                                          <div className="space-y-4">
                                             <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1">Instructional Directives / Tutor Notes</Label>
                                             <Textarea 
                                                rows={4} 
                                                placeholder="Enter mission instructions for the curriculum team..." 
                                                value={selectedNode.tutorNotes} 
                                                onChange={e => updateSelectedNode({ tutorNotes: e.target.value })}
                                                className="bg-slate-50 border-slate-100 rounded-[32px] p-8 text-sm font-bold text-slate-600 focus:bg-white transition-all shadow-inner leading-relaxed resize-none"
                                             />
                                          </div>

                                          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                             <div className="space-y-6">
                                                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2"><Video className="w-3.5 h-3.5 text-[#006BFF]"/> Sub-Visual Signals</Label>
                                                <div className="flex gap-2">
                                                   <Input 
                                                      placeholder="URL Protocol..." 
                                                      value={videoInput} 
                                                      onChange={e => setVideoInput(e.target.value)} 
                                                      onKeyDown={(e) => {
                                                         if(e.key === 'Enter' && videoInput) {
                                                            updateSelectedNode({ videoLinks: [...(selectedNode.videoLinks||[]), videoInput]});
                                                            setVideoInput("");
                                                         }
                                                      }}
                                                      className="h-12 bg-slate-50 border-slate-100 rounded-xl text-[10px] font-bold px-4"
                                                   />
                                                   <Button size="icon" className="w-12 h-12 bg-[#006BFF] text-white rounded-xl shadow-lg shadow-blue-500/20" onClick={() => { if(videoInput) { updateSelectedNode({ videoLinks: [...(selectedNode.videoLinks||[]), videoInput]}); setVideoInput(""); } }}>
                                                      <Plus className="w-4 h-4" />
                                                   </Button>
                                                </div>
                                                <div className="space-y-2">
                                                   {selectedNode.videoLinks?.map((vl, i) => (
                                                      <div key={i} className="flex justify-between p-3 bg-slate-50/50 border border-slate-100 rounded-xl text-[9px] font-black uppercase tracking-widest items-center group/v">
                                                         <span className="truncate text-[#006BFF]">{vl}</span>
                                                         <Trash2 className="w-3.5 h-3.5 text-slate-300 hover:text-red-500 cursor-pointer transition-colors" onClick={() => updateSelectedNode({ videoLinks: selectedNode.videoLinks?.filter((_, idx)=>idx!==i) })}/>
                                                      </div>
                                                   ))}
                                                </div>
                                             </div>

                                             <div className="space-y-6">
                                                <Label className="text-[10px] font-black uppercase tracking-widest text-slate-400 ml-1 flex items-center gap-2"><FileText className="w-3.5 h-3.5 text-[#006BFF]"/> Node Repositories</Label>
                                                <Button variant="outline" className="w-full h-12 rounded-xl border-dashed border-slate-200 text-slate-400 font-black text-[9px] uppercase tracking-widest hover:border-[#006BFF] hover:text-[#006BFF] transition-all" onClick={() => document.getElementById('node-file-upload')?.click()}>
                                                   Upload Document Manifest
                                                </Button>
                                                <input type="file" id="node-file-upload" multiple hidden onChange={handleSubTopicFileChange}/>
                                                <div className="grid grid-cols-1 gap-2">
                                                   {selectedNode.resources?.map((res, i) => (
                                                      <div key={i} className="flex items-center justify-between p-3 bg-slate-50/50 border border-slate-100 rounded-xl group/res">
                                                         <span className="truncate text-[9px] font-black text-slate-500 uppercase tracking-widest">{res.name}</span>
                                                         <Trash2 onClick={() => updateSelectedNode({ resources: selectedNode.resources?.filter((_, idx)=>idx!==i) })} className="w-3.5 h-3.5 text-slate-300 hover:text-red-500 cursor-pointer transition-colors" />
                                                      </div>
                                                   ))}
                                                </div>
                                             </div>
                                          </div>
                                       </>
                                    )}
                                 </div>
                              ) : (
                                 <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-8 animate-in fade-in duration-700">
                                    <div className="w-32 h-32 bg-slate-50 rounded-full flex items-center justify-center border border-slate-100/50 shadow-inner">
                                       <Layout className="w-12 h-12 opacity-10" />
                                    </div>
                                    <div className="text-center space-y-2">
                                       <p className="text-[10px] font-black text-[#1A1A2E] uppercase tracking-[0.4em]">Node Selection Required</p>
                                       <p className="text-[9px] text-slate-400 uppercase tracking-widest">Engage a node in the map to activate terminal.</p>
                                    </div>
                                 </div>
                              )}
                           </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* STEP 4: REVIEW */}
                  {currentStep === 4 && (
                    <div className="space-y-16 max-w-5xl mx-auto py-10">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="bg-white border-2 border-slate-50 rounded-[48px] p-10 text-center shadow-sm relative group overflow-hidden">
                           <div className="absolute -bottom-6 -right-6 opacity-5 group-hover:scale-110 transition-transform"><Layout className="w-24 h-24" /></div>
                           <p className="text-[#006BFF] text-[10px] uppercase font-black tracking-[0.4em] mb-4">Quantity Clusters</p>
                           <p className="text-5xl font-black text-[#1A1A2E] tracking-tighter tabular-nums">{totals.modules}</p>
                           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Modules Manifested</p>
                        </div>
                        <div className="bg-white border-2 border-slate-50 rounded-[48px] p-10 text-center shadow-sm relative group overflow-hidden">
                           <div className="absolute -bottom-6 -right-6 opacity-5 group-hover:scale-110 transition-transform"><Cpu className="w-24 h-24" /></div>
                           <p className="text-[#006BFF] text-[10px] uppercase font-black tracking-[0.4em] mb-4">Signal Nodes</p>
                           <p className="text-5xl font-black text-[#1A1A2E] tracking-tighter tabular-nums">{formData.submissionMode==='advanced' ? totals.topics : 'AUTO'}</p>
                           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Unique Topics Mapping</p>
                        </div>
                        <div className="bg-white border-2 border-slate-50 rounded-[48px] p-10 text-center shadow-sm relative group overflow-hidden">
                           <div className="absolute -bottom-6 -right-6 opacity-5 group-hover:scale-110 transition-transform"><FileText className="w-24 h-24" /></div>
                           <p className="text-[#006BFF] text-[10px] uppercase font-black tracking-[0.4em] mb-4">Asset Signals</p>
                           <p className="text-5xl font-black text-[#1A1A2E] tracking-tighter tabular-nums">{totals.resources}</p>
                           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-2">Reference Artifacts</p>
                        </div>
                      </div>

                      <div className="bg-white border-2 border-slate-50 rounded-[56px] p-12 lg:p-16 shadow-xl shadow-slate-200/50">
                        <div className="flex items-center justify-between mb-12 border-b border-slate-50 pb-8">
                           <div className="space-y-1">
                              <p className="text-[#006BFF] font-black text-[10px] uppercase tracking-[0.5em]">Commercial Logic</p>
                              <h3 className="text-4xl font-black text-[#1A1A2E] tracking-tighter uppercase leading-none">Valuation Protocol</h3>
                           </div>
                           <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 shadow-inner">
                              <Sparkles className="w-6 h-6 text-[#006BFF]" />
                           </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-16">
                          <div className="space-y-6">
                            <Label className="text-[11px] font-black text-[#1A1A2E] uppercase tracking-widest ml-1">Alpha Ingress Floor (₹)</Label>
                            <div className="relative group">
                               <div className="absolute left-6 top-1/2 -translate-y-1/2 text-[#006BFF] font-black text-xl italic group-hover:scale-110 transition-transform">₹</div>
                               <Input 
                                  type="number" 
                                  placeholder="499" 
                                  className="h-20 pl-14 bg-slate-50 border-slate-100 rounded-3xl text-3xl font-black text-[#1A1A2E] tracking-tight focus:bg-white transition-all shadow-inner tabular-nums"
                                  value={formData.priceLow ?? ""} 
                                  onChange={e => updateFormData("priceLow", parseFloat(e.target.value) || undefined)} 
                               />
                            </div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-4 opacity-60">Architect's minimum acceptable clearance.</p>
                          </div>
                          
                          <div className="space-y-6">
                            <Label className="text-[11px] font-black text-[#1A1A2E] uppercase tracking-widest ml-1">Omega Ceiling Threshold (₹)</Label>
                            <div className="relative group">
                               <div className="absolute left-6 top-1/2 -translate-y-1/2 text-[#006BFF] font-black text-xl italic group-hover:scale-110 transition-transform">₹</div>
                               <Input 
                                  type="number" 
                                  placeholder="1999" 
                                  className="h-20 pl-14 bg-slate-50 border-slate-100 rounded-3xl text-3xl font-black text-[#1A1A2E] tracking-tight focus:bg-white transition-all shadow-inner tabular-nums"
                                  value={formData.priceHigh ?? ""} 
                                  onChange={e => updateFormData("priceHigh", parseFloat(e.target.value) || undefined)} 
                               />
                            </div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-4 opacity-60">Standard premium architectural value.</p>
                          </div>
                        </div>
                      </div>

                      <div className="bg-[#1A1A2E] rounded-[64px] p-16 text-white shadow-2xl relative overflow-hidden ring-1 ring-white/10">
                        <div className="absolute -top-32 -right-32 w-[600px] h-[600px] bg-[#006BFF] rounded-full blur-[200px] opacity-10" />
                        <div className="absolute bottom-0 right-0 p-20 opacity-5 pointer-events-none">
                          <Globe className="w-80 h-80" />
                        </div>
                        
                        <div className="flex items-center gap-6 mb-16 relative z-10 border-b border-white/5 pb-10">
                           <div className="w-16 h-16 rounded-[22px] bg-[#006BFF] flex items-center justify-center shadow-2xl shadow-blue-500/40 transform -rotate-6">
                              <ShieldCheck className="w-8 h-8 text-white stroke-[2.5]" />
                           </div>
                           <div>
                              <p className="text-[10px] font-black text-[#006BFF] uppercase tracking-[0.6em] mb-1">Authenticity Manifest</p>
                              <h3 className="text-4xl font-black tracking-tighter uppercase font-serif">Blueprint Clearance</h3>
                           </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-y-16 gap-x-20 relative z-10">
                          <div className="space-y-2">
                            <p className="text-slate-500 text-[10px] uppercase font-black tracking-[0.3em] mb-1">Signal Identifier</p>
                            <p className="text-3xl font-black text-white tracking-tighter uppercase">{formData.courseName || "Untitled Manifest"}</p>
                          </div>
                          <div className="space-y-2">
                            <p className="text-slate-500 text-[10px] uppercase font-black tracking-[0.3em] mb-1">Operational Tier</p>
                            <p className="text-3xl font-black text-white tracking-tighter uppercase">{formData.category} <span className="text-[#006BFF]">/</span> {formData.learnerLevel}</p>
                          </div>
                          <div className="space-y-2">
                            <p className="text-slate-500 text-[10px] uppercase font-black tracking-[0.3em] mb-1">Encryption Protocol</p>
                            <div className="flex items-center gap-3">
                               {formData.requiresApiKey 
                                  ? <Badge className="bg-[#006BFF] text-white border-none py-2 px-6 rounded-xl font-black uppercase text-[10px] tracking-widest shadow-xl shadow-blue-500/20">Alpha Key Required</Badge> 
                                  : <Badge className="bg-white/5 text-white/40 border-none py-2 px-6 rounded-xl font-black uppercase text-[10px] tracking-widest">Public Access Enabled</Badge>
                               }
                            </div>
                          </div>
                          <div className="space-y-2">
                            <p className="text-slate-500 text-[10px] uppercase font-black tracking-[0.3em] mb-1">Target Valuation</p>
                            <p className="text-3xl font-black text-[#006BFF] tracking-tighter tabular-nums">₹{formData.priceLow || '0'} — ₹{formData.priceHigh || '0'}</p>
                          </div>
                          <div className="col-span-1 md:col-span-2 space-y-4">
                            <p className="text-slate-500 text-[10px] uppercase font-black tracking-[0.3em] mb-1">Mission Briefing</p>
                            <div className="p-8 bg-white/5 rounded-[40px] border border-white/5 backdrop-blur-3xl italic">
                               <p className="text-xl font-bold text-slate-300 leading-relaxed font-serif opacity-90">
                                  "{formData.courseObjectives || "Structural intent not yet manifested."}"
                               </p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>

                <CardFooter className="bg-white border-t border-slate-100 p-6 flex justify-between items-center rounded-b-xl">
                  <div className="text-sm font-medium text-slate-400">
                     Step {currentStep} of {STEPS.length} — {STEPS[currentStep - 1].title}
                  </div>

                  <div className="flex items-center gap-4">
                    <Button
                      variant="outline"
                      onClick={prevStep}
                      disabled={currentStep === 1 || isSubmitting}
                      className="h-14 px-10 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] border-slate-100 text-slate-400 hover:bg-slate-50 transition-all"
                    >
                      Previous Node
                    </Button>
                    <Button
                      onClick={currentStep === STEPS.length ? handleSubmit : nextStep}
                      disabled={isSubmitting}
                      className="h-14 px-10 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] bg-[#006BFF] hover:bg-[#1A1A2E] text-white shadow-xl shadow-blue-500/20 transition-all hover:-translate-y-1 active:scale-95"
                    >
                      {currentStep === STEPS.length ? "Manifest Blueprint" : "Save & Synchronize"}
                    </Button>
                  </div>
                </CardFooter>
              </Card>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </SiteLayout>
  );
}
