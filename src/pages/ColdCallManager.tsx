import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { SiteLayout } from "@/components/layout/SiteLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { readStoredSession } from "@/utils/session";
import { useLocation } from "wouter";
import { 
    MessageSquare, 
    Send, 
    Clock, 
    CheckCircle2, 
    AlertCircle, 
    History,
    Users,
    Star,
    Layout,
    ArrowLeft
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { cn } from "@/lib/utils";

type ColdCallPrompt = {
    promptId: string;
    promptText: string;
    helperText: string;
    isActive: boolean;
    createdAt: string;
};

type TopicOverview = {
    topicId: string;
    moduleNo: number;
    moduleName: string;
    topicNumber: number;
    topicName: string;
    activePrompt: ColdCallPrompt | null;
};

type LearnerResponse = {
    messageId: string;
    body: string;
    createdAt: string;
    user: { fullName: string; email: string };
    cohort: { name: string };
    prompt: { promptId: string; promptText: string; createdAt: string };
    _count: { stars: number };
};

type HistoricalPrompt = {
    promptId: string;
    promptText: string;
    isActive: boolean;
    createdAt: string;
    _count: { messages: number };
};

export default function ColdCallManager() {
    const session = readStoredSession();
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [, setLocation] = useLocation();

    const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
    const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
    const [selectedCohortId, setSelectedCohortId] = useState<string>("all");
    const [isEditing, setIsEditing] = useState(false);
    const [viewMode, setViewMode] = useState<"debate" | "history">("debate");
    const [newPromptText, setNewPromptText] = useState("");

    const headers = useMemo(() => {
        if (!session?.accessToken) return undefined;
        return { Authorization: `Bearer ${session.accessToken}` };
    }, [session]);

    // 0. Fetch Courses
    const { data: coursesData } = useQuery<{ courses: { courseId: string, title: string }[] }>({
        queryKey: ["tutor-courses"],
        queryFn: async () => {
            const res = await apiRequest("GET", "/api/tutors/me/courses", undefined, { headers });
            return res.json();
        },
        enabled: !!headers
    });

    useMemo(() => {
        if (coursesData?.courses?.length && !selectedCourseId) {
            setSelectedCourseId(coursesData.courses[0].courseId);
        }
    }, [coursesData, selectedCourseId]);

    // 1. Fetch Overview
    const { data: overviewData, isLoading: overviewLoading } = useQuery<{ topics: TopicOverview[] }>({
        queryKey: ["cold-call-overview", selectedCourseId],
        queryFn: async () => {
            const res = await apiRequest("GET", `/api/cold-call/overview/${selectedCourseId}`, undefined, { headers });
            return res.json();
        },
        enabled: !!selectedCourseId && !!session?.accessToken
    });

    // Group topics by module
    const groupedModules = useMemo(() => {
        const sorted = [...(overviewData?.topics || [])].sort((a, b) =>
            a.moduleNo !== b.moduleNo ? a.moduleNo - b.moduleNo : a.topicNumber - b.topicNumber
        );

        const groups: Record<number, { name: string, topics: TopicOverview[] }> = {};
        sorted.forEach(t => {
            if (!groups[t.moduleNo]) groups[t.moduleNo] = { name: t.moduleName, topics: [] };
            groups[t.moduleNo].topics.push(t);
        });
        return groups;
    }, [overviewData]);

    // 2. Fetch Responses
    const { data: responsesData, isLoading: responsesLoading } = useQuery<{ responses: LearnerResponse[] }>({
        queryKey: ["cold-call-responses", selectedTopicId],
        queryFn: async () => {
            const res = await apiRequest("GET", `/api/cold-call/responses/${selectedTopicId}`, undefined, { headers });
            return res.json();
        },
        enabled: !!selectedTopicId && !!headers
    });

    // 3. Fetch Prompt History
    const { data: promptHistoryData } = useQuery<{ prompts: HistoricalPrompt[] }>({
        queryKey: ["cold-call-history", selectedTopicId],
        queryFn: async () => {
            const res = await apiRequest("GET", `/api/cold-call/prompts/${selectedTopicId}/history`, undefined, { headers });
            return res.json();
        },
        enabled: !!selectedTopicId && !!headers
    });

    const updatePromptMutation = useMutation({
        mutationFn: async (data: { topicId: string, promptText: string }) => {
            const res = await apiRequest("POST", "/api/cold-call/update", data, { headers });
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["cold-call-overview"] });
            queryClient.invalidateQueries({ queryKey: ["cold-call-history"] });
            queryClient.invalidateQueries({ queryKey: ["cold-call-responses"] });
            toast({ title: "Success", description: "New question published instantly." });
            setIsEditing(false);
            setNewPromptText("");
        },
        onError: (err: any) => {
            toast({ 
                variant: "destructive", 
                title: "Launch Failed", 
                description: err.message || "Something went wrong while publishing the question." 
            });
        }
    });

    const selectedTopic = overviewData?.topics.find(t => t.topicId === selectedTopicId);

    const filteredResponses = useMemo(() => {
        let list = responsesData?.responses || [];

        // If in FEED mode, only show responses for the CURRENT active prompt
        if (viewMode === 'debate' && selectedTopic?.activePrompt) {
            list = list.filter(r => r.prompt.promptId === selectedTopic.activePrompt?.promptId);
        }
        // In HISTORY mode, we show everything

        if (selectedCohortId !== "all") {
            list = list.filter(r => r.cohort.name === selectedCohortId);
        }
        return list;
    }, [responsesData, selectedCohortId, viewMode, selectedTopic]);

    const cohorts = useMemo(() => {
        const set = new Set<string>();
        responsesData?.responses.forEach(r => set.add(r.cohort.name));
        return Array.from(set).sort();
    }, [responsesData]);

    // Helper for avatar colors
    const getAvatarColor = (name: string) => {
        const colors = ['bg-blue-100 text-blue-600', 'bg-purple-100 text-purple-600', 'bg-emerald-100 text-emerald-600', 'bg-amber-100 text-amber-600', 'bg-rose-100 text-rose-600'];
        const charCode = name.charCodeAt(0) || 0;
        return colors[charCode % colors.length];
    };

    return (
        <SiteLayout>
            <div className="min-h-screen bg-[#F8FAFF] py-20 px-4 lg:px-12">
                <div className="max-w-[1700px] mx-auto">
                    {/* COMMAND HEADER */}
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-10 mb-16 px-4">
                        <div className="space-y-4">
                            <Button
                                variant="ghost"
                                onClick={() => setLocation('/tutors')}
                                className="group flex items-center gap-3 text-slate-400 hover:text-[#006BFF] font-black text-[10px] uppercase tracking-[0.3em] transition-all p-0 hover:bg-transparent"
                            >
                                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                                Return to Command Center
                            </Button>
                            <div className="flex items-center gap-6">
                                <div className="w-16 h-16 bg-[#006BFF] rounded-[24px] flex items-center justify-center shadow-2xl shadow-blue-500/30 group">
                                    <MessageSquare className="w-8 h-8 text-white group-hover:scale-110 transition-transform" />
                                </div>
                                <div>
                                    <h1 className="text-5xl font-black tracking-tighter text-[#1A1A2E] uppercase leading-none mb-2">Call Dispatch Telemetry</h1>
                                    <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-[#006BFF] animate-pulse" />
                                        <p className="text-sm font-black text-slate-400 uppercase tracking-widest opacity-60">Operational Command / Real-time Engagement Feed</p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-4 bg-white p-4 rounded-[32px] border border-slate-100 shadow-xl shadow-slate-200/50">
                            <div className="px-6 py-2 border-r border-slate-100 hidden lg:block">
                                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Target Module</p>
                                <p className="text-xs font-black text-[#1A1A2E] uppercase">Encryption Layer Alpha</p>
                            </div>
                            <Select value={selectedCourseId || ""} onValueChange={setSelectedCourseId}>
                                <SelectTrigger className="w-[320px] bg-slate-50 border-none h-14 rounded-2xl font-black text-[11px] uppercase tracking-widest text-[#1A1A2E] focus:ring-0 shadow-inner">
                                    <SelectValue placeholder="Manifest Course Signal" />
                                </SelectTrigger>
                                <SelectContent className="rounded-2xl border-slate-100 shadow-2xl">
                                    {coursesData?.courses.map(c => <SelectItem key={c.courseId} value={c.courseId}>{c.title}</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
                        {/* LEFT: Module Ingress Map */}
                        <div className="md:col-span-4 space-y-8">
                           <Card className="bg-[#1A1A2E] border-none shadow-2xl rounded-[48px] overflow-hidden flex flex-col h-[750px] relative group">
                                <div className="absolute -top-10 -left-10 w-40 h-40 bg-[#006BFF] rounded-full blur-[100px] opacity-10" />
                                <CardHeader className="px-10 py-12 shrink-0 border-b border-white/5 relative z-10">
                                    <div className="flex items-center gap-3 mb-2">
                                        <div className="w-1 h-4 bg-[#006BFF] rounded-full" />
                                        <CardTitle className="text-[10px] font-black text-white/40 uppercase tracking-[0.5em]">Ingress Architecture</CardTitle>
                                    </div>
                                    <h2 className="text-3xl font-black text-white uppercase tracking-tighter">Module Map</h2>
                                </CardHeader>
                                <ScrollArea className="flex-1 px-4 custom-scrollbar-dark relative z-10">
                                    <CardContent className="p-6 space-y-8">
                                        {Object.entries(groupedModules).map(([mNo, module]) => (
                                            <div key={mNo} className="space-y-4">
                                                <div className="px-4 py-2 border-l-2 border-[#006BFF]/30">
                                                    <span className="text-[10px] font-black text-[#006BFF] uppercase tracking-[0.3em]">
                                                        Sequence {mNo}
                                                    </span>
                                                </div>
                                                <div className="space-y-2">
                                                    {module.topics.map((topic) => (
                                                        <button
                                                            key={topic.topicId}
                                                            onClick={() => {
                                                                setSelectedTopicId(topic.topicId);
                                                                setNewPromptText(topic.activePrompt?.promptText || "");
                                                                setIsEditing(false);
                                                                setViewMode("debate");
                                                            }}
                                                            className={cn(
                                                                "w-full text-left p-5 rounded-3xl transition-all flex items-center justify-between group/item",
                                                                selectedTopicId === topic.topicId 
                                                                    ? "bg-[#006BFF] text-white shadow-2xl shadow-blue-500/20" 
                                                                    : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white"
                                                            )}
                                                        >
                                                            <div className="flex gap-5 items-center pr-4 overflow-hidden">
                                                                <div className={cn(
                                                                    "w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 font-black text-xs transition-all",
                                                                    selectedTopicId === topic.topicId
                                                                        ? "bg-white/20 text-white"
                                                                        : topic.activePrompt
                                                                            ? "bg-[#006BFF]/10 text-[#006BFF]"
                                                                            : "bg-amber-500/10 text-amber-500"
                                                                )}>
                                                                    {topic.moduleNo}.{topic.topicNumber}
                                                                </div>
                                                                <h4 className="font-black text-[11px] leading-tight uppercase tracking-widest truncate">
                                                                    {topic.topicName}
                                                                </h4>
                                                            </div>
                                                            <div className={cn(
                                                                "w-2 h-2 rounded-full shrink-0",
                                                                topic.activePrompt ? "bg-[#006BFF] shadow-[0_0_10px_#006BFF]" : "bg-amber-400"
                                                            )} />
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>
                                        ))}
                                    </CardContent>
                                </ScrollArea>
                            </Card>
                        </div>

                        {/* RIGHT: Telemetry Feed */}
                        <div className="md:col-span-8 space-y-10">
                            {!selectedTopicId ? (
                                <div className="h-[750px] flex flex-col items-center justify-center text-slate-300 gap-8 border-2 border-dashed border-slate-100 rounded-[56px] bg-white shadow-xl shadow-slate-200/30 animate-in fade-in zoom-in-95 duration-700">
                                    <div className="w-40 h-40 bg-slate-50 rounded-full flex items-center justify-center shadow-inner border border-slate-100">
                                        <Layout className="w-16 h-16 opacity-5" />
                                    </div>
                                    <div className="text-center space-y-3">
                                        <p className="font-black text-[#1A1A2E] uppercase tracking-[0.5em] text-xs">Awaiting Node Ingress</p>
                                        <p className="text-[10px] text-slate-400 uppercase tracking-widest max-w-[280px] font-bold opacity-60">Select a course node from the ingress architecture map to begin telemetry.</p>
                                    </div>
                                </div>
                            ) : (
                                <>
                                    {/* Active Dispatch signal */}
                                    <Card className="border-none shadow-2xl rounded-[48px] overflow-hidden bg-white ring-1 ring-slate-100">
                                        <CardHeader className="flex flex-row items-center justify-between bg-white border-b border-slate-50 px-10 py-8">
                                            <div className="flex items-center gap-10">
                                                <div>
                                                    <div className="flex items-center gap-3 mb-1">
                                                        <div className="w-1.5 h-1.5 rounded-full bg-[#006BFF] animate-pulse" />
                                                        <CardTitle className="text-[10px] font-black text-[#006BFF] uppercase tracking-[0.4em]">Active Dispatch Signal</CardTitle>
                                                    </div>
                                                    <CardDescription className="text-[#1A1A2E] text-2xl font-black uppercase tracking-tighter">Transmission Source</CardDescription>
                                                </div>
                                                <div className="h-10 w-px bg-slate-100 hidden lg:block" />
                                                <div className="flex p-1.5 bg-slate-50 rounded-2xl shadow-inner border border-slate-100">
                                                    <button 
                                                        onClick={() => setViewMode('debate')}
                                                        className={cn(
                                                            "px-6 py-2.5 text-[10px] font-black rounded-xl transition-all uppercase tracking-widest",
                                                            viewMode === 'debate' ? "bg-white text-[#006BFF] shadow-xl shadow-blue-500/10 border border-slate-100" : "text-slate-400 hover:text-[#1A1A2E]"
                                                        )}
                                                    >
                                                        LIVE FEED
                                                    </button>
                                                    <button 
                                                        onClick={() => setViewMode('history')}
                                                        className={cn(
                                                            "px-6 py-2.5 text-[10px] font-black rounded-xl transition-all uppercase tracking-widest",
                                                            viewMode === 'history' ? "bg-white text-[#006BFF] shadow-xl shadow-blue-500/10 border border-slate-100" : "text-slate-400 hover:text-[#1A1A2E]"
                                                        )}
                                                    >
                                                        HISTORY
                                                    </button>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                {selectedTopic?.activePrompt && !isEditing && (
                                                    <Button 
                                                        onClick={() => {setIsEditing(true); setViewMode('debate')}}
                                                        className="bg-[#1A1A2E] hover:bg-[#006BFF] text-white rounded-2xl h-12 px-8 font-black text-[10px] uppercase tracking-widest transition-all shadow-xl shadow-navy-900/10"
                                                    >
                                                        Manifest Signal
                                                    </Button>
                                                )}
                                            </div>
                                        </CardHeader>
                                        <CardContent className="p-10">
                                            <AnimatePresence mode="wait">
                                                {viewMode === 'history' ? (
                                                    <motion.div
                                                        initial={{ opacity: 0, scale: 0.98 }}
                                                        animate={{ opacity: 1, scale: 1 }}
                                                        exit={{ opacity: 0, scale: 0.98 }}
                                                        key="history"
                                                        className="space-y-6"
                                                    >
                                                        <ScrollArea className="h-[220px]">
                                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pr-6 pb-2">
                                                                {promptHistoryData?.prompts.map((p) => (
                                                                    <div key={p.promptId} className="group p-6 rounded-[32px] border border-slate-100 bg-slate-50/50 hover:bg-white hover:shadow-2xl hover:shadow-blue-500/5 transition-all duration-300 flex flex-col gap-4">
                                                                        <div className="flex-1 min-w-0">
                                                                            <p className="text-sm font-black text-[#1A1A2E] leading-relaxed uppercase tracking-tight italic">"{p.promptText}"</p>
                                                                            <div className="flex items-center gap-3 mt-4">
                                                                                <Badge className="bg-[#1A1A2E]/5 text-[#1A1A2E]/40 border-none text-[9px] font-black uppercase px-3 py-1 rounded-lg">{new Date(p.createdAt).toLocaleDateString()}</Badge>
                                                                                <div className="w-1 h-1 rounded-full bg-slate-200" />
                                                                                <span className="text-[10px] text-[#006BFF] font-black uppercase tracking-widest">{p._count.messages} Signals</span>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </ScrollArea>
                                                    </motion.div>
                                                ) : isEditing || !selectedTopic?.activePrompt ? (
                                                    <motion.div
                                                        initial={{ opacity: 0, y: 20 }}
                                                        animate={{ opacity: 1, y: 0 }}
                                                        exit={{ opacity: 0, y: -20 }}
                                                        key="editor"
                                                        className="space-y-8"
                                                    >
                                                        <div className="space-y-4">
                                                            <div className="flex items-center justify-between mb-2">
                                                                <div className="flex items-center gap-3">
                                                                    <div className="w-10 h-10 rounded-2xl bg-[#006BFF] text-white flex items-center justify-center shadow-lg shadow-blue-500/20"><Send className="w-4 h-4 stroke-[3]" /></div>
                                                                    <span className="text-xs font-black uppercase tracking-[0.4em] text-[#1A1A2E]">Transmission Input</span>
                                                                </div>
                                                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest opacity-60">System will apply encryption quotes</span>
                                                            </div>
                                                            <Textarea 
                                                                placeholder="Type your strategic mission question here..."
                                                                className="min-h-[140px] text-lg font-black text-[#1A1A2E] rounded-[32px] border-none bg-slate-50 focus:bg-white p-8 leading-tight transition-all shadow-inner focus:ring-0 placeholder:text-slate-300 uppercase tracking-tight"
                                                                value={newPromptText}
                                                                onChange={(e) => setNewPromptText(e.target.value)}
                                                            />
                                                        </div>
                                                        <div className="flex justify-end gap-4">
                                                            {selectedTopic?.activePrompt && (
                                                                <Button variant="outline" className="rounded-2xl font-black text-[10px] uppercase tracking-widest h-14 px-10 border-slate-100 text-slate-400" onClick={() => setIsEditing(false)}>Cancel Sequence</Button>
                                                            )}
                                                            <Button 
                                                                className="bg-[#006BFF] hover:bg-[#1A1A2E] text-white rounded-2xl px-12 h-14 shadow-2xl shadow-blue-500/20 font-black text-[10px] uppercase tracking-[0.3em] transition-all"
                                                                disabled={!newPromptText.trim() || updatePromptMutation.isPending}
                                                                onClick={() => updatePromptMutation.mutate({ topicId: selectedTopicId, promptText: newPromptText })}
                                                            >
                                                                {updatePromptMutation.isPending ? "Syncing..." : "Launch Topic Dispatch"}
                                                            </Button>
                                                        </div>
                                                    </motion.div>
                                                ) : (
                                                    <motion.div
                                                        initial={{ opacity: 0, scale: 0.95 }}
                                                        animate={{ opacity: 1, scale: 1 }}
                                                        key="display"
                                                        className="space-y-6"
                                                    >
                                                        <div className="relative p-10 rounded-[48px] bg-[#1A1A2E] shadow-2xl shadow-navy-900/20 overflow-hidden group">
                                                            <div className="absolute top-0 right-0 p-12 opacity-5 group-hover:scale-110 transition-transform duration-1000">
                                                                <MessageSquare className="w-40 h-40 text-[#006BFF]" />
                                                            </div>
                                                            <div className="relative z-10 space-y-6">
                                                               <div className="p-3 bg-[#006BFF] rounded-2xl w-fit shadow-2xl shadow-blue-500/40">
                                                                  <MessageSquare className="w-6 h-6 text-white" />
                                                               </div>
                                                               <p className="text-3xl font-black text-white leading-[1.1] relative z-10 italic uppercase tracking-tighter">
                                                                  "{selectedTopic.activePrompt.promptText}"
                                                               </p>
                                                            </div>
                                                        </div>
                                                        <div className="flex items-center justify-between px-6 pt-4">
                                                            <div className="flex items-center gap-6">
                                                                <div className="flex items-center gap-3">
                                                                    <Clock className="w-4 h-4 text-slate-300" />
                                                                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{new Date(selectedTopic.activePrompt.createdAt).toLocaleDateString()}</span>
                                                                </div>
                                                                <div className="flex items-center gap-3 py-2 px-6 bg-blue-50 rounded-full border border-blue-100">
                                                                    <div className="w-2 h-2 rounded-full bg-[#006BFF] animate-pulse" />
                                                                    <span className="text-[9px] font-black text-[#006BFF] uppercase tracking-[0.3em]">Live Sequence Active</span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </CardContent>
                                    </Card>

                                    {/* Learner Transmission Feed */}
                                    <Card className="flex-1 min-h-[450px] border-none shadow-2xl rounded-[56px] overflow-hidden bg-white ring-1 ring-slate-100 flex flex-col">
                                        <CardHeader className="px-12 py-10 border-b border-slate-50 flex flex-row items-center justify-between shrink-0 bg-white/80 backdrop-blur-3xl sticky top-0 z-20">
                                            <div className="flex items-center gap-12">
                                                <div>
                                                   <h3 className="text-3xl font-black text-[#1A1A2E] tracking-tighter uppercase mb-1">Transmission Feed</h3>
                                                   <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest opacity-60">Real-time debate analysis</p>
                                                </div>
                                                <div className="h-10 w-px bg-slate-100 hidden sm:block" />
                                                <Select value={selectedCohortId} onValueChange={setSelectedCohortId}>
                                                    <SelectTrigger className="w-[240px] h-12 bg-slate-50 border-none rounded-2xl px-6 font-black text-[10px] uppercase tracking-widest text-slate-600 focus:ring-0 shadow-inner">
                                                        <SelectValue placeholder="All Cohorts" />
                                                    </SelectTrigger>
                                                    <SelectContent className="rounded-2xl border-slate-100 shadow-2xl">
                                                        <SelectItem value="all">All Global Cohorts</SelectItem>
                                                        {cohorts.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <div className="px-8 py-3 bg-[#1A1A2E] rounded-[24px] flex items-center gap-4 shadow-xl shadow-navy-900/10">
                                                <Users className="w-4 h-4 text-[#006BFF]" />
                                                <span className="text-[10px] font-black text-white uppercase tracking-[0.2em]">{filteredResponses.length} NODES ENGAGED</span>
                                            </div>
                                        </CardHeader>
                                        <ScrollArea className="flex-1 px-8 custom-scrollbar">
                                            <CardContent className="px-4 py-8">
                                                {responsesLoading ? (
                                                    <div className="py-32 flex flex-col items-center justify-center gap-8 animate-pulse text-slate-400">
                                                        <div className="w-16 h-16 border-[6px] border-[#006BFF] border-t-transparent rounded-full animate-spin shadow-2xl shadow-blue-500/20" />
                                                        <p className="text-[10px] font-black uppercase tracking-[0.5em]">De-encrypting Signals...</p>
                                                    </div>
                                                ) : filteredResponses.length === 0 ? (
                                                    <div className="py-40 text-center flex flex-col items-center gap-8">
                                                        <div className="p-12 bg-slate-50 rounded-[48px] shadow-inner border border-slate-100 opacity-20">
                                                            <MessageSquare className="w-24 h-24 text-slate-400" />
                                                        </div>
                                                        <div className="space-y-2">
                                                            <p className="font-black text-[#1A1A2E] uppercase tracking-[0.4em] text-xs">Awaiting Global Response</p>
                                                            <p className="text-[10px] text-slate-400 uppercase font-bold tracking-widest opacity-60">Manifesting debate signals in progress.</p>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <div className="space-y-6 pb-12">
                                                        {filteredResponses.map((res) => (
                                                            <div key={res.messageId} className="group relative bg-[#F8FAFF] rounded-[40px] border border-slate-100 shadow-sm hover:shadow-2xl hover:shadow-blue-500/10 hover:bg-white transition-all duration-500 p-8 flex flex-col gap-6 overflow-hidden">
                                                                <div className="flex justify-between items-start relative z-10">
                                                                    <div className="flex items-center gap-6">
                                                                        <div className={cn(
                                                                            "w-16 h-16 rounded-[24px] flex items-center justify-center font-black text-2xl shadow-2xl transition-all group-hover:-rotate-3 duration-500",
                                                                            getAvatarColor(res.user.fullName)
                                                                        )}>
                                                                            {res.user.fullName[0].toUpperCase()}
                                                                        </div>
                                                                        <div className="space-y-1">
                                                                            <div className="font-black text-[#1A1A2E] text-2xl tracking-tighter uppercase leading-none">
                                                                                {res.user.fullName}
                                                                            </div>
                                                                            <div className="flex items-center gap-4">
                                                                                <Badge className="bg-[#006BFF] text-white border-none text-[9px] font-black uppercase px-4 py-1.5 rounded-xl shadow-lg shadow-blue-500/20 tracking-widest">
                                                                                    {res.cohort.name}
                                                                                </Badge>
                                                                                <span className="text-[10px] text-slate-300 font-bold tracking-widest uppercase">
                                                                                    {new Date(res.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                                                </span>
                                                                            </div>
                                                                        </div>
                                                                    </div>
                                                                    <div className="flex items-center gap-3 py-3 px-6 bg-white rounded-3xl border border-slate-50 shadow-sm group-hover:bg-[#006BFF] group-hover:text-white transition-all duration-500">
                                                                        <Star className="w-5 h-5 fill-amber-400 text-amber-400 group-hover:fill-white group-hover:text-white transition-colors" />
                                                                        <span className="font-black text-xl tabular-nums leading-none">{res._count.stars}</span>
                                                                    </div>
                                                                </div>
                                                                
                                                                <div className="relative pl-2">
                                                                    <p className="text-slate-600 text-lg font-bold leading-relaxed tracking-tight italic opacity-90">
                                                                        "{res.body}"
                                                                    </p>
                                                                    
                                                                    {viewMode === 'history' && (
                                                                        <div className="mt-8 flex items-center gap-3 py-4 px-6 bg-slate-50 rounded-2xl border border-slate-100 opacity-60">
                                                                            <AlertCircle className="w-4 h-4 text-[#006BFF]" />
                                                                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest truncate">Signal Context: "{res.prompt.promptText}"</span>
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}
                                            </CardContent>
                                        </ScrollArea>
                                    </Card>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </SiteLayout>
    );
}
