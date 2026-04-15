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
import { Switch } from "@/components/ui/switch";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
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
  GitMerge,
  X,
  ClipboardList,
  ChevronsUpDown
} from "lucide-react";

const CATEGORIES = [
  "Fullstack Development",
  "Artificial Intelligence",
  "Data Science",
  "Cloud Computing",
  "Cyber Security",
  "Digital Marketing"
];

const STEPS = [
  { id: 1, title: "Course Initialization", icon: Globe },
  { id: 2, title: "Choose Mode", icon: Briefcase },
  { id: 3, title: "Course Structure", icon: Layout },
  { id: 4, title: "Review", icon: Check },
];

const SUGGESTED_PERSONAS = [
  "Professional Upskiller",
  "Career Transitioner",
  "Academic Student",
  "Hobbyist / Lifelong Learner",
  "Technical Specialist"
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
    programType: "cohort",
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
    learnerPersona: [] as string[],
  });

  const [customPersona, setCustomPersona] = useState("");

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

  const togglePersona = (persona: string) => {
    const current = formData.learnerPersona;
    if (current.includes(persona)) {
      updateFormData("learnerPersona", current.filter(p => p !== persona));
    } else {
      updateFormData("learnerPersona", [...current, persona]);
    }
  };

  const addCustomPersona = () => {
    if (!customPersona.trim()) return;
    if (!formData.learnerPersona.includes(customPersona.trim())) {
      updateFormData("learnerPersona", [...formData.learnerPersona, customPersona.trim()]);
    }
    setCustomPersona("");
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
      const response = await apiRequest("POST", "/api/course-submissions", {
        ...formData,
        status: 'pending_review'
      }, { headers: getAuthHeaders() });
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

  const handleSaveDraft = async () => {
    setIsSubmitting(true);
    try {
      const response = await apiRequest("POST", "/api/course-submissions", {
        ...formData,
        status: 'draft'
      }, { headers: getAuthHeaders() });
      if (response.ok) {
        toast({
          title: "Draft Saved!",
          description: "Your course blueprint has been saved as a draft. You can find it in 'My Proposals'.",
        });
        setLocation("/tutors");
      } else {
        throw new Error(await response.text());
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Save Failed",
        description: error.message || "An error occurred while saving draft.",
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
    let modules = 0;
    let topics = 0;
    let resources = 0;
    
    const priceLow = formData.priceLow || 0;
    const priceHigh = formData.priceHigh || 0;
    const priceRange = priceLow === priceHigh ? `${priceLow}` : `${priceLow} - ${priceHigh}`;

    if (formData.submissionMode === "simple") {
      modules = formData.moduleCount;
      topics = 0;
      resources = formData.uploadedDocuments.length + formData.videoLinks.length;
    } else {
      const traverse = (nodes: CourseNode[]) => {
        for (const n of nodes) {
          if (n.type === "module") {
            modules++;
          } else {
            topics++;
          }
          resources += (n.resources?.length || 0) + (n.videoLinks?.length || 0);
          if (n.children && n.children.length > 0) traverse(n.children);
        }
      };
      traverse(formData.structuredCurriculum);
    }

    return { modules, topics, resources, priceRange };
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
  // Dashboard Hub View within Wizard (if existing submissions)
  if (submissions.length > 0 && !isCreatingNew) {
    return (
      <SiteLayout headerProps={{ onLogout: () => logoutAndRedirect("/") }}>
        <div className="min-h-screen bg-slate-50/50 py-12 px-6">
          <div className="max-w-2xl mx-auto space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-black text-[#1A1A2E] tracking-tight">Proposals Hub</h2>
              <p className="text-slate-500 font-medium">Manage your existing blueprints or architect something new.</p>
            </div>

            <div className="bg-white rounded-[32px] border border-slate-200 shadow-xl shadow-blue-500/5 overflow-hidden">
              <div className="p-8 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-inner">
                    <ClipboardList className="w-5 h-5" />
                  </div>
                  <h3 className="text-lg font-black text-[#1A1A2E]">Your Proposals</h3>
                </div>
                <Button 
                  onClick={() => setIsCreatingNew(true)}
                  className="bg-[#006BFF] hover:bg-blue-700 text-white font-black text-[10px] uppercase tracking-widest px-6 py-2 rounded-xl shadow-lg shadow-blue-500/20"
                >
                  Architect New Blueprint
                </Button>
              </div>

              <div className="divide-y divide-slate-50 max-h-[400px] overflow-y-auto custom-scrollbar">
                {submissions.map((sub: any) => (
                  <div 
                    key={sub.submissionId} 
                    className="p-6 flex items-center justify-between hover:bg-slate-50 transition-all cursor-pointer group"
                    onClick={() => {
                      if (sub.status === 'building') {
                        toast({
                          title: "Currently Building",
                          description: "The Admin is currently building this course. Final view is not yet ready.",
                          variant: "default",
                        });
                        return;
                      }

                      if (['pending_review', 'under_review', 'revision', 'approved', 'published'].includes(sub.status)) {
                        setLocation(`/tutor/review/${sub.submissionId}`);
                        return;
                      }

                      setFormData({
                        courseName: sub.courseName,
                        category: sub.category,
                        programType: sub.programType || "ondemand",
                        learnerLevel: sub.learnerLevel || "Beginner",
                        requiresApiKey: sub.requiresApiKey,
                        apiKeyEncrypted: sub.apiKeyEncrypted || "",
                        courseObjectives: sub.courseObjectives || "",
                        submissionMode: sub.submissionMode || "simple",
                        moduleCount: sub.moduleCount || 4,
                        uploadedDocuments: sub.uploadedDocuments || [],
                        videoLinks: sub.videoLinks || [],
                        structuredCurriculum: sub.structuredCurriculum || [],
                        priceLow: sub.priceLow ? parseFloat(sub.priceLow) : undefined,
                        priceHigh: sub.priceHigh ? parseFloat(sub.priceHigh) : undefined,
                        learnerPersona: sub.learnerPersona || [],
                      });
                      setIsCreatingNew(true);
                      window.scrollTo(0, 0);
                    }}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <div className={`w-3 h-3 rounded-full shrink-0 shadow-sm ${
                        ['approved', 'published', 'accepted'].includes(sub.status) ? 'bg-green-500 shadow-green-200' : 
                        ['pending_review', 'under_review'].includes(sub.status) ? 'bg-amber-500 shadow-amber-200' : 
                        sub.status === 'building' ? 'bg-purple-500 shadow-purple-200 animate-pulse' :
                        sub.status === 'revision' ? 'bg-red-500 shadow-red-200' :
                        'bg-[#006BFF] shadow-blue-200'
                      }`} />
                      <div className="min-w-0">
                        <p className="font-black text-[#1A1A2E] truncate pr-4">{sub.courseName}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                          {sub.status.replace('_', ' ')} &bull; {new Date(sub.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      {sub.status === 'approved' ? (
                        <div className="bg-green-600 text-white text-[10px] font-black uppercase tracking-[0.2em] px-4 py-1.5 rounded-full shadow-md shadow-green-500/20 group-hover:scale-105 transition-transform">
                          APPROVE
                        </div>
                      ) : (
                        <>
                          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#006BFF] opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0">
                            {sub.status === 'building' ? 'LOCKED' : sub.status === 'draft' ? 'RESUME' : 'REVIEW'}
                          </span>
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                            sub.status === 'building' ? 'bg-slate-100 text-slate-400' : 'bg-slate-50 text-slate-300 group-hover:bg-blue-600 group-hover:text-white'
                          }`}>
                            <ChevronRight className="w-4 h-4" />
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <Button 
              variant="ghost" 
              onClick={() => setLocation("/tutors")}
              className="w-full text-slate-400 font-bold text-xs uppercase tracking-widest hover:text-slate-900"
            >
              Back to Command Center
            </Button>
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
      <div className="min-h-screen bg-slate-50/50 py-12 px-6">
        <div className="max-w-4xl mx-auto">
          {/* Wizard Header */}
          <div className="flex justify-between items-center mb-12">
            <div className="space-y-1">
              <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">Create Blueprint</h2>
              <p className="text-sm text-slate-500 font-medium tracking-tight">Step {currentStep} of 4: {STEPS[currentStep-1].title}</p>
            </div>
            <Button 
               variant="ghost" 
               onClick={() => setIsCreatingNew(false)}
               className="text-slate-400 hover:text-slate-900 transition-all font-medium text-sm flex items-center gap-2 h-auto p-0"
            >
              <X className="w-4 h-4" />
              Exit Blueprint
            </Button>
          </div>

          {/* Progress Bar */}
          <div className="relative mb-16">
            <div className="absolute top-1/2 left-0 w-full h-0.5 bg-slate-200 -translate-y-1/2" />
            <div 
              className="absolute top-1/2 left-0 h-0.5 bg-blue-600 -translate-y-1/2 transition-all duration-500" 
              style={{ width: `${((currentStep - 1) / 3) * 100}%` }}
            />
            
            <div className="relative flex justify-between">
              {STEPS.map((step) => (
                <div key={step.id} className="flex flex-col items-center group">
                  <div className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all duration-300 relative z-10 
                    ${step.id < currentStep ? 'bg-blue-600 border-blue-600 text-white' : 
                      step.id === currentStep ? 'bg-white border-blue-600 text-blue-600 ring-4 ring-blue-50' : 
                      'bg-white border-slate-200 text-slate-400'}`}
                  >
                    {step.id < currentStep ? <Check className="w-5 h-5 stroke-[2.5]" /> : <span className="font-semibold text-sm">{step.id}</span>}
                  </div>
                  <span className={`absolute -bottom-8 text-[11px] font-semibold uppercase tracking-wider transition-colors duration-300 whitespace-nowrap
                    ${step.id === currentStep ? 'text-blue-600' : 'text-slate-400'}`}
                  >
                    {step.title}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <Card className="border border-slate-200 shadow-sm bg-white overflow-hidden rounded-xl">
                <CardContent className="p-8">
                  {/* STEP 1: METADATA */}
                  {currentStep === 1 && (
                    <div className="space-y-8">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-6">
                          <div className="space-y-2">
                            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Blueprint Name</label>
                            <Input 
                              placeholder="e.g. Masterclass in Neural Networks" 
                              value={formData.courseName}
                              onChange={(e) => updateFormData("courseName", e.target.value)}
                              className="h-12 bg-slate-50 border-slate-200 focus:bg-white focus:ring-2 focus:ring-blue-500/20 rounded-xl font-medium transition-all"
                            />
                          </div>
                          
                          <div className="space-y-2">
                            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Market Vertical</label>
                            <Select 
                              value={formData.category}
                              onValueChange={(val) => updateFormData("category", val)}
                            >
                              <SelectTrigger className="h-12 bg-slate-50 border-slate-200 rounded-xl font-medium">
                                <SelectValue placeholder="Select Category" />
                              </SelectTrigger>
                               <SelectContent className="rounded-xl border-slate-200">
                                {CATEGORIES.map((c: string) => <SelectItem key={c} value={c} className="font-medium">{c}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Program Type</label>
                            <Select 
                              value={formData.programType}
                              onValueChange={(val) => updateFormData("programType", val)}
                            >
                              <SelectTrigger className="h-12 bg-slate-50 border-slate-200 rounded-xl font-medium">
                                <SelectValue placeholder="Select Format" />
                              </SelectTrigger>
                               <SelectContent className="rounded-xl border-slate-200">
                                <SelectItem value="ondemand" className="font-medium">On-Demand (Self Paced)</SelectItem>
                                <SelectItem value="cohort" className="font-medium">Cohort (Application Based)</SelectItem>
                                <SelectItem value="workshop" className="font-medium">Workshop (Live Event)</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Core Purpose</label>
                            <Textarea 
                              placeholder="Describe the primary learning outcomes and target proficiency..."
                              value={formData.courseObjectives}
                              onChange={(e) => updateFormData("courseObjectives", e.target.value)}
                              className="min-h-[120px] bg-slate-50 border-slate-200 focus:bg-white focus:ring-2 focus:ring-blue-500/20 rounded-xl font-medium resize-none transition-all"
                            />
                          </div>
                        </div>

                        <div className="space-y-6">
                          <div className="space-y-2">
                            <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Ingress Complexity</label>
                            <div className="grid grid-cols-3 gap-2">
                              {['Beginner', 'Intermediate', 'Advanced'].map((lvl) => (
                                <Button
                                  key={lvl}
                                  variant="outline"
                                  onClick={() => updateFormData("learnerLevel", lvl)}
                                  className={cn(
                                    "h-10 rounded-xl border-slate-200 text-slate-500 bg-white font-semibold text-xs tracking-wide transition-all",
                                    formData.learnerLevel === lvl ? "border-blue-600 bg-blue-50 text-blue-600 ring-1 ring-blue-600/10" : "hover:bg-slate-50"
                                  )}
                                >
                                  {lvl}
                                </Button>
                              ))}
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Price Floor</label>
                              <div className="relative">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-semibold italic text-xs">₹</div>
                                <Input 
                                  type="number"
                                  placeholder="499"
                                  value={formData.priceLow}
                                  onChange={(e) => updateFormData("priceLow", parseFloat(e.target.value) || undefined)}
                                  className="h-12 bg-slate-50 border-slate-200 pl-8 rounded-xl font-medium"
                                />
                              </div>
                            </div>
                            <div className="space-y-2">
                              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Price Ceiling</label>
                              <div className="relative">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-semibold italic text-xs">₹</div>
                                <Input 
                                  type="number"
                                  placeholder="2499"
                                  value={formData.priceHigh}
                                  onChange={(e) => updateFormData("priceHigh", parseFloat(e.target.value) || undefined)}
                                  className="h-12 bg-slate-50 border-slate-200 pl-8 rounded-xl font-medium"
                                />
                              </div>
                            </div>
                          </div>

                          <div className="p-6 bg-slate-900 rounded-xl border border-slate-800 shadow-sm space-y-4">
                            <div className="flex items-center justify-between">
                              <div className="space-y-1">
                                 <p className="text-[10px] font-semibold text-blue-400 uppercase tracking-wider">Security</p>
                                 <p className="text-sm font-semibold text-white">Private Ingress Key</p>
                              </div>
                              <Switch 
                                checked={formData.requiresApiKey}
                                onCheckedChange={(val: boolean) => updateFormData("requiresApiKey", val)}
                                className="data-[state=checked]:bg-blue-600"
                              />
                            </div>
                            <p className="text-xs font-medium text-slate-500 leading-relaxed italic opacity-80">
                              Enable to isolate content rendering behind tutor-specific encryption signals.
                            </p>
                          </div>

                          {formData.programType === 'cohort' && (
                            <div className="space-y-4 pt-4 border-t border-slate-100">
                               <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Target Learner Personas</label>
                               
                               <div className="flex flex-col gap-3">
                                  <Popover>
                                     <PopoverTrigger asChild>
                                        <Button
                                           variant="outline"
                                           role="combobox"
                                           className="w-full h-12 justify-between bg-slate-50 border-slate-200 rounded-xl px-4 hover:bg-slate-100 transition-all font-medium text-slate-700"
                                        >
                                           <div className="flex gap-2 items-center overflow-hidden">
                                              {formData.learnerPersona.length > 0 ? (
                                                 <div className="flex gap-1 overflow-hidden">
                                                    {formData.learnerPersona.map((p) => (
                                                       <Badge key={p} variant="secondary" className="px-2 py-0.5 rounded text-[10px] font-bold uppercase truncate max-w-[120px]">
                                                          {p}
                                                       </Badge>
                                                    ))}
                                                 </div>
                                              ) : (
                                                 <span className="text-slate-400">Select personas...</span>
                                              )}
                                           </div>
                                           <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                        </Button>
                                     </PopoverTrigger>
                                     <PopoverContent className="w-[400px] p-0 rounded-xl shadow-2xl border-slate-200" align="start">
                                        <Command className="rounded-xl">
                                           <CommandInput 
                                              placeholder="Search or add persona..." 
                                              value={customPersona}
                                              onValueChange={setCustomPersona}
                                           />
                                           <CommandList className="max-h-[300px] overflow-y-auto custom-scrollbar">
                                              <CommandEmpty className="py-4 flex flex-col items-center gap-2">
                                                 <p className="text-xs text-slate-400 font-medium">No persona found.</p>
                                                 {customPersona && (
                                                    <Button 
                                                       size="sm" 
                                                       variant="ghost" 
                                                       onClick={addCustomPersona}
                                                       className="h-8 text-[10px] font-black uppercase tracking-widest text-blue-600 hover:text-blue-700 hover:bg-blue-50"
                                                    >
                                                       Add "{customPersona}"
                                                    </Button>
                                                 )}
                                              </CommandEmpty>
                                              <CommandGroup heading="Suggested Personas">
                                                 {SUGGESTED_PERSONAS.map((p) => (
                                                    <CommandItem
                                                       key={p}
                                                       onSelect={() => togglePersona(p)}
                                                       className="flex items-center justify-between cursor-pointer py-3 px-4 aria-selected:bg-blue-50"
                                                    >
                                                       <span className="text-sm font-semibold text-slate-700">{p}</span>
                                                       {formData.learnerPersona.includes(p) && (
                                                          <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center">
                                                             <Check className="h-3 w-3 text-white" />
                                                          </div>
                                                       )}
                                                    </CommandItem>
                                                 ))}
                                              </CommandGroup>
                                              
                                              {formData.learnerPersona.filter(p => !SUGGESTED_PERSONAS.includes(p)).length > 0 && (
                                                 <CommandGroup heading="Custom Personas">
                                                    {formData.learnerPersona.filter(p => !SUGGESTED_PERSONAS.includes(p)).map((p) => (
                                                       <CommandItem
                                                          key={p}
                                                          onSelect={() => togglePersona(p)}
                                                          className="flex items-center justify-between cursor-pointer py-3 px-4 aria-selected:bg-blue-50"
                                                       >
                                                          <span className="text-sm font-semibold text-slate-700">{p}</span>
                                                          <div className="w-5 h-5 rounded-full bg-blue-600 flex items-center justify-center">
                                                             <Check className="h-3 w-3 text-white" />
                                                          </div>
                                                       </CommandItem>
                                                    ))}
                                                 </CommandGroup>
                                              )}
                                           </CommandList>
                                        </Command>
                                     </PopoverContent>
                                  </Popover>
                               </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* STEP 2: MODE SELECTION */}
                  {currentStep === 2 && (
                    <div className="flex flex-col items-center py-4">
                       <div className="w-full flex justify-end mb-8">
                          <button 
                            onClick={() => { updateFormData("submissionMode", "simple"); nextStep(); }}
                            className="text-[11px] font-semibold text-slate-500 hover:text-blue-600 transition-all uppercase tracking-wider flex items-center gap-2 group"
                          >
                            Want to edit manually?
                            <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                          </button>
                       </div>

                       <Card 
                          className={cn(
                            "w-full max-w-lg cursor-pointer border border-slate-200 transition-all duration-300 p-10 rounded-2xl flex flex-col items-center text-center gap-8 relative overflow-hidden group hover:border-blue-300 hover:shadow-lg hover:shadow-blue-500/5",
                            formData.submissionMode === "advanced" ? "border-blue-600 bg-blue-50/30" : ""
                          )}
                          onClick={() => { updateFormData("submissionMode", "advanced"); nextStep(); }}
                       >
                          <div className={cn(
                             "w-16 h-16 rounded-2xl flex items-center justify-center transition-all duration-300",
                             formData.submissionMode === "advanced" ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20" : "bg-slate-100 text-slate-400 group-hover:text-blue-600"
                          )}>
                             <Sparkles className="w-8 h-8" />
                          </div>
                          <div className="space-y-2">
                             <h3 className="text-2xl font-semibold text-slate-900 tracking-tight">Let us handle the design</h3>
                             <p className="text-sm font-medium text-slate-500 leading-relaxed max-w-xs">AI-driven hierarchical mapping and curriculum structural optimization.</p>
                          </div>

                          {formData.submissionMode === "advanced" && (
                             <div className="flex items-center gap-2 text-blue-600 text-[10px] font-semibold uppercase tracking-wider bg-white px-4 py-1.5 rounded-full border border-blue-100 shadow-sm">
                                <div className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />
                                AI Active
                             </div>
                          )}
                       </Card>
                    </div>
                  )}

                  {/* STEP 3: CURRICULUM */}
                  {currentStep === 3 && (
                    <div className="space-y-8">
                      {formData.submissionMode === "simple" ? (
                        <div className="max-w-xl mx-auto space-y-10 py-8">
                           <div className="space-y-4">
                               <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Module Architecture</label>
                               <div className="flex items-center gap-6 p-6 bg-slate-50 rounded-2xl border border-slate-200">
                                 <div className="w-12 h-12 bg-white rounded-xl border border-slate-200 flex items-center justify-center shadow-sm">
                                    <Layout className="w-6 h-6 text-blue-600" />
                                 </div>
                                 <div className="flex-1 space-y-1">
                                    <p className="text-sm font-semibold text-slate-900">How many modules are planned?</p>
                                    <p className="text-xs font-medium text-slate-400">We'll prepare the structural nodes for your content.</p>
                                 </div>
                                 <Input 
                                    type="number"
                                    min="1"
                                    className="w-24 h-12 bg-white border-slate-200 rounded-xl text-center font-semibold text-lg"
                                    value={formData.moduleCount}
                                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => updateFormData("moduleCount", parseInt(e.target.value) || 1)}
                                 />
                              </div>
                           </div>

                           <div className="space-y-4">
                              <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Asset Ingestion</label>
                              <div 
                                 className="border-2 border-dashed border-slate-200 rounded-3xl p-12 text-center space-y-4 hover:border-blue-400 hover:bg-blue-50/30 transition-all cursor-pointer group"
                                 onClick={() => document.getElementById('simple-file-upload')?.click()}
                              >
                                 <div className="w-16 h-16 bg-slate-50 rounded-2xl border border-slate-200 flex items-center justify-center mx-auto group-hover:bg-white group-hover:scale-110 transition-all">
                                    <Upload className="w-8 h-8 text-slate-400 group-hover:text-blue-600" />
                                 </div>
                                 <div className="space-y-1">
                                    <p className="text-base font-semibold text-slate-900">Upload documentation or slides</p>
                                    <p className="text-sm font-medium text-slate-500">Drag and drop files here, or click to browse</p>
                                 </div>
                                 <input type="file" id="simple-file-upload" multiple hidden onChange={handleSimpleFileChange}/>
                              </div>

                              {formData.uploadedDocuments.length > 0 && (
                                <div className="grid grid-cols-1 gap-3 mt-6">
                                  {formData.uploadedDocuments.map((file: any, i: number) => (
                                    <div key={i} className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-xl shadow-sm">
                                      <div className="flex items-center gap-3">
                                        <FileText className="w-5 h-5 text-blue-600" />
                                        <span className="text-sm font-semibold text-slate-700 truncate max-w-[200px]">{file.name}</span>
                                      </div>
                                      <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-red-500" onClick={() => updateFormData("uploadedDocuments", formData.uploadedDocuments.filter((_: any, idx: number)=>idx!==i))}>
                                        <Trash2 className="w-4 h-4" />
                                      </Button>
                                    </div>
                                  ))}
                                </div>
                              )}
                           </div>
                        </div>
                      ) : (
                        <div className="flex gap-8 h-[600px]">
                          {/* Sidebar: Curriculum Tree */}
                          <div className="w-72 flex flex-col border border-slate-200 rounded-2xl bg-white overflow-hidden shadow-sm">
                            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-widest">Curriculum Tree</h4>
                              <Button 
                                size="icon" 
                                variant="outline"
                                className="w-7 h-7 bg-white rounded-lg border-slate-200 text-blue-600 hover:bg-blue-50"
                                onClick={handleAIGenerate}
                                disabled={isGeneratingAI}
                              >
                                {isGeneratingAI ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                              </Button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-3 space-y-1 scrollbar-hide">
                              {formData.structuredCurriculum.length === 0 && !isGeneratingAI && (
                                <div className="text-center py-12 px-4 border-2 border-dashed border-slate-100 rounded-xl">
                                  <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider mb-4">No content yet</p>
                                  <Button size="sm" onClick={handleAIGenerate} className="bg-blue-600 text-[10px] font-bold uppercase tracking-wider h-8 rounded-lg">
                                    AI Initialise
                                  </Button>
                                </div>
                              )}

                              {isGeneratingAI && (
                                <div className="py-12 flex flex-col items-center justify-center gap-4">
                                  <div className="w-8 h-8 rounded-full border-2 border-slate-100 border-t-blue-600 animate-spin" />
                                  <p className="text-[10px] font-bold text-blue-600 uppercase tracking-[0.2em] animate-pulse">Designing...</p>
                                </div>
                              )}

                              {formData.structuredCurriculum.map(node => {
                                const renderNode = (n: CourseNode, depth: number) => {
                                  const isExpanded = expandedNodes.has(n.id);
                                  const isSelected = selectedNodeId === n.id;
                                  
                                  return (
                                    <div key={n.id} className="space-y-1">
                                      <div 
                                        className={cn(
                                          "group flex items-center gap-2 py-2.5 px-3 rounded-lg cursor-pointer transition-all border border-transparent",
                                          isSelected 
                                            ? "bg-blue-600 text-white shadow-md shadow-blue-500/10" 
                                            : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                                        )}
                                        style={{ marginLeft: `${depth * 0.75}rem` }}
                                        onClick={(e) => {
                                          setSelectedNodeId(n.id);
                                          if (n.type === 'module') toggleNodeExpansion(e, n.id);
                                        }}
                                      >
                                        {n.type === 'module' ? (
                                          <ChevronRight className={cn(
                                            "w-3.5 h-3.5 transition-transform duration-200",
                                            isExpanded ? "rotate-90" : "rotate-0",
                                            isSelected ? "text-white" : "text-blue-600"
                                          )} />
                                        ) : (
                                          <div className={`w-1.5 h-1.5 rounded-full ml-1.5 ${isSelected ? 'bg-white' : 'bg-slate-300'}`} />
                                        )}
                                        
                                        <span className="truncate flex-1 text-xs font-semibold tracking-tight">{n.title}</span>
                                        
                                        <div className={cn(
                                          "flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity",
                                          isSelected && "opacity-100"
                                        )}>
                                          {n.type === 'module' && (
                                            <button 
                                              className="p-1 rounded-md hover:bg-white/20 transition-colors"
                                              onClick={(e) => { e.stopPropagation(); addNode(n.id, 'topic'); }}
                                            >
                                              <Plus className="w-3 h-3" />
                                            </button>
                                          )}
                                          <button 
                                            className="p-1 rounded-md hover:bg-white/20 transition-colors"
                                            onClick={(e) => { e.stopPropagation(); deleteNode(n.id); }}
                                          >
                                            <Trash2 className="w-3 h-3" />
                                          </button>
                                        </div>
                                      </div>
                                      
                                      {isExpanded && n.children.length > 0 && (
                                        <div className="flex flex-col relative space-y-1">
                                          <div className="absolute left-[11px] top-0 bottom-0 w-px bg-slate-100" />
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

                          {/* Editor Content Area */}
                          <div className="flex-1 bg-white border border-slate-200 rounded-2xl p-8 shadow-sm flex flex-col overflow-hidden">
                            {selectedNode ? (
                              <div className="space-y-10 overflow-y-auto pr-2 custom-scrollbar flex-1">
                                <div className="space-y-1 border-b border-slate-100 pb-6">
                                  <p className="text-[10px] font-bold text-blue-600 uppercase tracking-[0.2em]">{selectedNode.type} Node</p>
                                  <h4 className="text-xl font-semibold text-slate-900 tracking-tight">Node Configuration</h4>
                                </div>

                                <div className="grid grid-cols-2 gap-8">
                                  <div className="col-span-2 space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Descriptor / Title</label>
                                    <Input 
                                      value={selectedNode.title} 
                                      onChange={e => updateSelectedNode({ title: e.target.value })} 
                                      className="h-14 bg-slate-50 border-slate-200 rounded-xl text-base font-semibold text-slate-900 px-6 focus:bg-white transition-all"
                                    />
                                  </div>

                                  <div className="space-y-2">
                                    <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Duration (Hrs)</label>
                                    <Input 
                                      type="number" 
                                      step="0.5" 
                                      value={selectedNode.duration} 
                                      onChange={e => updateSelectedNode({ duration: parseFloat(e.target.value) || 0 })} 
                                      className="h-14 bg-slate-50 border-slate-200 rounded-xl px-6 font-semibold"
                                    />
                                  </div>

                                  {selectedNode.type === 'topic' && (
                                    <div className="space-y-2">
                                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Delivery Protocol</label>
                                      <Select value={selectedNode.deliveryFormat} onValueChange={v => updateSelectedNode({ deliveryFormat: v })}>
                                        <SelectTrigger className="h-14 bg-slate-50 border-slate-200 rounded-xl px-6 font-semibold">
                                          <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-xl">
                                          <SelectItem value="Video" className="font-medium">Video Stream</SelectItem>
                                          <SelectItem value="Slides" className="font-medium">Slide Deck</SelectItem>
                                          <SelectItem value="Text" className="font-medium">Written Lesson</SelectItem>
                                          <SelectItem value="PDF" className="font-medium">Document</SelectItem>
                                          <SelectItem value="Live Session" className="font-medium">Interactive Session</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>
                                  )}
                                </div>

                                {selectedNode.type === 'topic' && (
                                  <div className="space-y-8">
                                    <div className="space-y-2">
                                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Instructional Brief</label>
                                      <Textarea 
                                        rows={4} 
                                        placeholder="Specific instructions for this learning node..." 
                                        value={selectedNode.tutorNotes} 
                                        onChange={e => updateSelectedNode({ tutorNotes: e.target.value })}
                                        className="bg-slate-50 border-slate-200 rounded-2xl p-6 text-sm font-medium text-slate-700 focus:bg-white transition-all resize-none leading-relaxed"
                                      />
                                    </div>

                                    <div className="grid grid-cols-2 gap-8">
                                      <div className="space-y-4">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                          <Video className="w-3 h-3 text-blue-600" /> Video Signals
                                        </label>
                                        <div className="flex gap-2">
                                          <Input 
                                            placeholder="URL..." 
                                            value={videoInput} 
                                            onChange={e => setVideoInput(e.target.value)} 
                                            className="h-10 bg-slate-50 border-slate-200"
                                          />
                                          <Button size="icon" className="h-10 w-10 bg-blue-600" onClick={() => { if(videoInput) { updateSelectedNode({ videoLinks: [...(selectedNode.videoLinks||[]), videoInput]}); setVideoInput(""); } }}>
                                            <Plus className="w-4 h-4" />
                                          </Button>
                                        </div>
                                        <div className="space-y-2">
                                          {selectedNode.videoLinks?.map((vl, i) => (
                                            <div key={i} className="flex justify-between p-2.5 bg-slate-50 border border-slate-100 rounded-lg text-xs font-medium">
                                              <span className="truncate text-blue-600 font-semibold">{vl}</span>
                                              <Trash2 className="w-3.5 h-3.5 text-slate-300 hover:text-red-500 cursor-pointer" onClick={() => updateSelectedNode({ videoLinks: selectedNode.videoLinks?.filter((_, idx)=>idx!==i) })}/>
                                            </div>
                                          ))}
                                        </div>
                                      </div>

                                      <div className="space-y-4">
                                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                          <FileText className="w-3 h-3 text-blue-600" /> Resources
                                        </label>
                                        <Button 
                                          variant="outline" 
                                          className="w-full h-10 rounded-xl border-dashed border-slate-300 text-slate-400 font-bold text-[10px] uppercase tracking-wider hover:border-blue-400 hover:text-blue-600"
                                          onClick={() => document.getElementById('node-file-upload')?.click()}
                                        >
                                          Add Files
                                        </Button>
                                        <input type="file" id="node-file-upload" multiple hidden onChange={handleSubTopicFileChange}/>
                                        <div className="space-y-2">
                                          {selectedNode.resources?.map((res, i) => (
                                            <div key={i} className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-100 rounded-lg text-xs font-medium">
                                              <span className="truncate text-slate-600">{res.name}</span>
                                              <Trash2 onClick={() => updateSelectedNode({ resources: selectedNode.resources?.filter((_, idx)=>idx!==i) })} className="w-3.5 h-3.5 text-slate-300 hover:text-red-500 cursor-pointer" />
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-6">
                                <div className="w-20 h-20 bg-slate-50 rounded-2xl flex items-center justify-center border border-slate-100 shadow-inner">
                                  <Layout className="w-10 h-10 opacity-20" />
                                </div>
                                <div className="text-center space-y-1">
                                  <p className="text-sm font-semibold text-slate-900">No Node Selected</p>
                                  <p className="text-xs font-medium text-slate-400">Select a node from the tree to edit details.</p>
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
                    <div className="space-y-12">
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {[
                          { label: 'Modules', value: formData.moduleCount, icon: Layout, color: 'blue' },
                          { label: 'Topics', value: formData.submissionMode === 'advanced' ? formData.structuredCurriculum.length : 'Auto', icon: Sparkles, color: 'indigo' },
                          { label: 'Resources', value: formData.uploadedDocuments.length, icon: FileText, color: 'sky' }
                        ].map((stat) => {
                           const Icon = stat.icon;
                           return (
                             <div key={stat.label} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col items-center text-center gap-2">
                                <div className={`p-3 bg-${stat.color}-50 rounded-xl text-${stat.color}-600`}>
                                   <Icon className="w-5 h-5" />
                                </div>
                                <p className="text-2xl font-semibold text-slate-900 tabular-nums">{stat.value}</p>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
                             </div>
                           );
                        })}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                         <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-8">
                            <div className="space-y-1 border-b border-slate-100 pb-4">
                               <p className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Financials</p>
                               <h3 className="text-lg font-semibold text-slate-900">Pricing Model</h3>
                            </div>
                            
                            <div className="grid grid-cols-2 gap-6">
                               <div className="space-y-2">
                                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Floor (₹)</label>
                                  <Input 
                                     type="number" 
                                     placeholder="499"
                                     value={formData.priceLow}
                                     onChange={e => updateFormData("priceLow", parseFloat(e.target.value) || undefined)}
                                     className="h-12 bg-slate-50 border-slate-200 rounded-xl font-semibold text-lg"
                                  />
                               </div>
                               <div className="space-y-2">
                                  <label className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Ceiling (₹)</label>
                                  <Input 
                                     type="number" 
                                     placeholder="1999"
                                     value={formData.priceHigh}
                                     onChange={e => updateFormData("priceHigh", parseFloat(e.target.value) || undefined)}
                                     className="h-12 bg-slate-50 border-slate-200 rounded-xl font-semibold text-lg"
                                  />
                               </div>
                            </div>
                         </div>

                         <div className="bg-slate-900 rounded-2xl p-8 text-white shadow-xl space-y-8 relative overflow-hidden">
                            <div className="absolute top-0 right-0 p-8 opacity-5">
                               <ShieldCheck className="w-32 h-32" />
                            </div>
                            
                            <div className="space-y-1 relative z-10">
                               <p className="text-[10px] font-bold text-blue-400 uppercase tracking-widest">Summary</p>
                               <h3 className="text-lg font-semibold tracking-tight">Final Blueprint</h3>
                            </div>

                            <div className="space-y-4 relative z-10">
                               <div className="flex justify-between items-center border-b border-white/10 pb-3">
                                  <span className="text-xs font-medium text-slate-400">Course Identifier</span>
                                  <span className="text-xs font-semibold">{formData.courseName || "Untitled"}</span>
                               </div>
                               <div className="flex justify-between items-center border-b border-white/10 pb-3">
                                  <span className="text-xs font-medium text-slate-400">Vertical</span>
                                  <span className="text-xs font-semibold">{formData.category} / {formData.learnerLevel}</span>
                               </div>
                               <div className="flex justify-between items-center">
                                  <span className="text-xs font-medium text-slate-400">Security Ingress</span>
                                  <Badge className={formData.requiresApiKey ? 'bg-blue-600 text-white border-none' : 'bg-white/10 text-slate-400 border-none'}>
                                     {formData.requiresApiKey ? 'Alpha Key Active' : 'Public Access'}
                                  </Badge>
                               </div>
                            </div>
                         </div>
                      </div>
                    </div>
                  )}
                </CardContent>

                <CardFooter className="bg-slate-50/50 border-t border-slate-200 p-6 flex justify-between items-center rounded-b-xl">
                  <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-widest">
                     Step {currentStep} of {STEPS.length} — {STEPS[currentStep - 1].title}
                  </div>

                  <div className="flex items-center gap-3">
                    <Button
                      variant="ghost"
                      onClick={prevStep}
                      disabled={currentStep === 1 || isSubmitting}
                      className="h-10 px-6 rounded-lg font-semibold text-sm text-slate-500 hover:text-slate-900"
                    >
                      Previous
                    </Button>
                    
                    <Button
                      variant="outline"
                      onClick={handleSaveDraft}
                      disabled={isSubmitting}
                      className="h-10 px-6 rounded-lg font-semibold text-sm border-slate-200 text-slate-600 hover:bg-slate-50"
                    >
                      {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : "Save Draft"}
                    </Button>

                    <Button
                      onClick={currentStep === STEPS.length ? handleSubmit : nextStep}
                      disabled={isSubmitting}
                      className={cn(
                        "h-10 px-8 rounded-lg font-semibold text-sm shadow-sm transition-all",
                        currentStep === STEPS.length ? "bg-slate-900 border-slate-800 text-white hover:bg-black" : "bg-blue-600 hover:bg-blue-700 text-white"
                      )}
                    >
                      {currentStep === STEPS.length ? 
                        (isSubmitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : "Manifest Blueprint") : 
                        "Continue"
                      }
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
