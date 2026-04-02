import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import TutorShellLayout from "@/components/layout/TutorShellLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { useLocation } from "wouter";
import { useTutorDashboard } from "@/contexts/TutorDashboardContext";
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
    return (
        <TutorShellLayout>
            <ColdCallManagerContent />
        </TutorShellLayout>
    );
}

function ColdCallManagerContent() {
    const { session, headers, selectedCourseId, courses, coursesLoading, handleCourseSelect } = useTutorDashboard();
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [, setLocation] = useLocation();

    const [selectedTopicId, setSelectedTopicId] = useState<string | null>(null);
    const [selectedCohortId, setSelectedCohortId] = useState<string>("all");
    const [isEditing, setIsEditing] = useState(false);
    const [viewMode, setViewMode] = useState<"debate" | "history">("debate");
    const [newPromptText, setNewPromptText] = useState("");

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
        <div className="min-h-screen bg-[#F8FAFF] py-20 px-4 lg:px-12">
            <div className="max-w-[1700px] mx-auto">
                {/* COMMAND HEADER */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-10 mb-16 px-4">
                    <div className="space-y-4">
                        <Button
                            variant="ghost"
                            onClick={() => setLocation('/tutors/command-center')}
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
                        <Select value={selectedCourseId || ""} onValueChange={(value) => handleCourseSelect(value || null)}>
                            <SelectTrigger className="w-[320px] bg-slate-50 border-none h-14 rounded-2xl font-black text-[11px] uppercase tracking-widest text-[#1A1A2E] focus:ring-0 shadow-inner">
                                <SelectValue placeholder={coursesLoading ? "Loading courses..." : "Manifest Course Signal"} />
                            </SelectTrigger>
                            <SelectContent className="rounded-2xl border-slate-100 shadow-2xl">
                                {courses.map(c => <SelectItem key={c.courseId} value={c.courseId}>{c.title}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
                    {/* LEFT: Module Ingress Map */}
                    <div className="md:col-span-4 h-[750px] relative">
                        <Card className="bg-gradient-to-b from-[#1A1A2E] to-[#11111E] border border-white/5 shadow-[0_20px_50px_rgba(0,0,0,0.3)] rounded-[32px] overflow-hidden flex flex-col h-full relative group">
                            {/* Decorative Lighting Elements */}
                            <div className="absolute top-0 right-0 w-64 h-64 bg-[#006BFF] rounded-full blur-[100px] opacity-10 pointer-events-none" />
                            <div className="absolute bottom-10 left-10 w-48 h-48 bg-indigo-500 rounded-full blur-[100px] opacity-5 pointer-events-none" />

                            <CardHeader className="px-8 py-8 shrink-0 border-b border-white/[0.08] relative z-10 bg-white/[0.02] backdrop-blur-xl">
                                <div className="flex items-center gap-3 mb-3">
                                    <div className="w-1.5 h-1.5 bg-[#006BFF] rounded-full shadow-[0_0_10px_#006BFF] animate-pulse" />
                                    <CardTitle className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.4em]">Ingress Architecture</CardTitle>
                                </div>
                                <h2 className="text-3xl font-black text-white tracking-tight">Module Map</h2>
                                <p className="text-xs text-slate-500 mt-2 font-medium">Select a node to intercept telemetry.</p>
                            </CardHeader>

                            <ScrollArea className="flex-1 px-2 custom-scrollbar-dark relative z-10">
                                <CardContent className="p-6 space-y-8">
                                    {Object.entries(groupedModules).map(([mNo, module]) => (
                                        <div key={mNo} className="space-y-4">
                                            <div className="flex items-center gap-4 px-2">
                                                <div className="h-px flex-1 bg-gradient-to-r from-transparent via-white/10 to-transparent" />
                                                <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">
                                                    Sequence {mNo}
                                                </span>
                                                <div className="h-px flex-1 bg-gradient-to-r from-white/10 via-white/10 to-transparent" />
                                            </div>

                                            <div className="space-y-3">
                                                {module.topics.map((topic) => {
                                                    const isActive = selectedTopicId === topic.topicId;
                                                    return (
                                                        <button
                                                            key={topic.topicId}
                                                            onClick={() => {
                                                                setSelectedTopicId(topic.topicId);
                                                                setNewPromptText(topic.activePrompt?.promptText || "");
                                                                setIsEditing(false);
                                                                setViewMode("debate");
                                                            }}
                                                            className={cn(
                                                                "w-full text-left p-4 rounded-2xl transition-all duration-300 flex items-center justify-between group/item relative overflow-hidden",
                                                                isActive
                                                                    ? "bg-gradient-to-br from-[#006BFF] to-[#0051CC] text-white shadow-[0_8px_30px_rgba(0,107,255,0.3)] ring-1 ring-white/20 scale-[1.02] transform"
                                                                    : "bg-white/[0.03] text-slate-300 hover:bg-white/[0.08] hover:text-white border border-white/[0.05] hover:scale-[1.01] transform"
                                                            )}
                                                        >
                                                            {/* Hover highlight for inactive nodes */}
                                                            {!isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#006BFF] opacity-0 group-hover/item:opacity-100 transition-opacity rounded-r-2xl" />}

                                                            <div className="flex gap-4 items-center pr-2 w-full min-w-0">
                                                                {/* Node Number */}
                                                                <div className={cn(
                                                                    "w-11 h-11 rounded-xl flex items-center justify-center shrink-0 font-black text-[11px] transition-all duration-500 relative z-10",
                                                                    isActive
                                                                        ? "bg-white/20 text-white shadow-inner"
                                                                        : topic.activePrompt
                                                                            ? "bg-[#006BFF]/15 text-[#006BFF] ring-1 ring-[#006BFF]/30"
                                                                            : "bg-slate-800 text-slate-400 ring-1 ring-white/10 group-hover/item:bg-slate-700"
                                                                )}>
                                                                    {topic.moduleNo}.{topic.topicNumber}
                                                                </div>

                                                                {/* Topic Title */}
                                                                <div className="flex flex-col gap-1 min-w-0 flex-1 relative z-10">
                                                                    <h4 className={cn(
                                                                        "font-bold text-[12px] leading-snug tracking-wide line-clamp-2",
                                                                        isActive ? "text-white" : "text-slate-200 group-hover/item:text-white"
                                                                    )}>
                                                                        {topic.topicName}
                                                                    </h4>
                                                                    {topic.activePrompt && !isActive && (
                                                                        <span className="text-[9px] font-bold text-[#006BFF] uppercase tracking-wider">Signal Active</span>
                                                                    )}
                                                                </div>

                                                                {/* Status Dot */}
                                                                <div className={cn(
                                                                    "w-2 h-2 rounded-full shrink-0 transition-all duration-300 relative z-10",
                                                                    topic.activePrompt
                                                                        ? isActive
                                                                            ? "bg-white shadow-[0_0_10px_white]"
                                                                            : "bg-[#006BFF] shadow-[0_0_8px_#006BFF] group-hover/item:scale-125"
                                                                        : isActive
                                                                            ? "bg-white/30"
                                                                            : "bg-slate-700 group-hover/item:bg-slate-600"
                                                                )} />
                                                            </div>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    ))}
                                </CardContent>
                            </ScrollArea>
                        </Card>
                    </div>

                    {/* RIGHT: Telemetry Feed */}
                    <div className="md:col-span-8 h-[750px] relative">
                        <ScrollArea className="h-full w-full pr-4 custom-scrollbar">
                            <div className="space-y-10 pb-4">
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
                                <Card className="border-none shadow-md rounded-[32px] overflow-hidden bg-white ring-1 ring-slate-100 flex-shrink-0">
                                    <CardHeader className="flex flex-row items-center justify-between bg-white border-b border-slate-50 px-6 py-5">
                                        <div className="flex items-center gap-6">
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-[#006BFF] animate-pulse" />
                                                    <CardTitle className="text-[10px] font-bold text-[#006BFF] uppercase tracking-[0.2em]">Active Dispatch Signal</CardTitle>
                                                </div>
                                                <CardDescription className="text-slate-900 text-lg font-bold tracking-tight">Transmission Source</CardDescription>
                                            </div>
                                            <div className="h-8 w-px bg-slate-100 hidden lg:block" />
                                            <div className="flex p-1 bg-slate-50 rounded-xl shadow-inner border border-slate-100">
                                                <button
                                                    onClick={() => setViewMode('debate')}
                                                    className={cn(
                                                        "px-4 py-2 text-[10px] font-bold rounded-lg transition-all uppercase tracking-wider",
                                                        viewMode === 'debate' ? "bg-white text-[#006BFF] shadow-sm border border-slate-100" : "text-slate-400 hover:text-[#1A1A2E]"
                                                    )}
                                                >
                                                    LIVE FEED
                                                </button>
                                                <button
                                                    onClick={() => setViewMode('history')}
                                                    className={cn(
                                                        "px-4 py-2 text-[10px] font-bold rounded-lg transition-all uppercase tracking-wider",
                                                        viewMode === 'history' ? "bg-white text-[#006BFF] shadow-sm border border-slate-100" : "text-slate-400 hover:text-[#1A1A2E]"
                                                    )}
                                                >
                                                    HISTORY
                                                </button>
                                            </div>
                                        </div>
                                        <div className="flex items-center gap-3">
                                            {selectedTopic?.activePrompt && !isEditing && (
                                                <Button
                                                    onClick={() => { setIsEditing(true); setViewMode('debate') }}
                                                    className="bg-[#1A1A2E] hover:bg-[#006BFF] text-white rounded-xl h-10 px-6 font-bold text-[10px] uppercase tracking-wider transition-all shadow-md shadow-navy-900/10"
                                                >
                                                    Manifest Signal
                                                </Button>
                                            )}
                                        </div>
                                    </CardHeader>
                                    <CardContent className="p-6">
                                        <AnimatePresence mode="wait">
                                            {viewMode === 'history' ? (
                                                <motion.div
                                                    initial={{ opacity: 0, scale: 0.98 }}
                                                    animate={{ opacity: 1, scale: 1 }}
                                                    exit={{ opacity: 0, scale: 0.98 }}
                                                    key="history"
                                                    className="space-y-4"
                                                >
                                                    <ScrollArea className="h-[180px]">
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pr-4 pb-2">
                                                            {promptHistoryData?.prompts.map((p) => (
                                                                <div key={p.promptId} className="group p-5 rounded-2xl border border-slate-100 bg-slate-50/50 hover:bg-white hover:shadow-md transition-all duration-300 flex flex-col gap-3">
                                                                    <div className="flex-1 min-w-0">
                                                                        <p className="text-sm font-semibold text-slate-800 leading-relaxed group-hover:text-[#006BFF] transition-colors duration-300">"{p.promptText}"</p>
                                                                        <div className="flex items-center gap-2 mt-3">
                                                                            <Badge className="bg-[#1A1A2E]/5 text-[#1A1A2E]/60 border-none text-[9px] font-bold uppercase px-2 py-0.5 rounded-md">{new Date(p.createdAt).toLocaleDateString()}</Badge>
                                                                            <div className="w-1 h-1 rounded-full bg-slate-200" />
                                                                            <span className="text-[10px] text-[#006BFF] font-bold uppercase tracking-wider">{p._count.messages} Signals</span>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </ScrollArea>
                                                </motion.div>
                                            ) : isEditing || !selectedTopic?.activePrompt ? (
                                                <motion.div
                                                    initial={{ opacity: 0, y: 10 }}
                                                    animate={{ opacity: 1, y: 0 }}
                                                    exit={{ opacity: 0, y: -10 }}
                                                    key="editor"
                                                    className="space-y-6"
                                                >
                                                    <div className="space-y-3">
                                                        <div className="flex items-center justify-between mb-2">
                                                            <div className="flex items-center gap-2">
                                                                <div className="w-8 h-8 rounded-xl bg-[#006BFF] text-white flex items-center justify-center shadow-md shadow-blue-500/20"><Send className="w-3.5 h-3.5 stroke-[2.5]" /></div>
                                                                <span className="text-[11px] font-bold uppercase tracking-widest text-[#1A1A2E]">Transmission Input</span>
                                                            </div>
                                                            <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider opacity-80">System will apply encryption quotes</span>
                                                        </div>
                                                        <Textarea
                                                            placeholder="Type your strategic mission question here..."
                                                            className="min-h-[100px] text-sm font-semibold text-[#1A1A2E] rounded-2xl border-none bg-slate-50 focus:bg-white p-5 leading-relaxed transition-all shadow-inner focus:ring-0 placeholder:text-slate-300"

                                                            value={newPromptText}
                                                            onChange={(e) => setNewPromptText(e.target.value)}
                                                        />
                                                    </div>
                                                    <div className="flex justify-end gap-3">
                                                        {selectedTopic?.activePrompt && (
                                                            <Button variant="outline" className="rounded-xl font-bold text-[10px] uppercase tracking-wider h-10 px-6 border-slate-200 text-slate-500" onClick={() => setIsEditing(false)}>Cancel Sequence</Button>
                                                        )}
                                                        <Button
                                                            className="bg-[#006BFF] hover:bg-[#1A1A2E] text-white rounded-xl px-8 h-10 shadow-md shadow-blue-500/20 font-bold text-[10px] uppercase tracking-widest transition-all"
                                                            disabled={!newPromptText.trim() || updatePromptMutation.isPending}
                                                            onClick={() => updatePromptMutation.mutate({ topicId: selectedTopicId, promptText: newPromptText })}
                                                        >
                                                            {updatePromptMutation.isPending ? "Syncing..." : "Launch Topic Dispatch"}
                                                        </Button>
                                                    </div>
                                                </motion.div>
                                            ) : (
                                                <motion.div
                                                    initial={{ opacity: 0, scale: 0.98 }}
                                                    animate={{ opacity: 1, scale: 1 }}
                                                    key="display"
                                                    className="space-y-4"
                                                >
                                                    <div className="relative p-6 rounded-3xl bg-[#1A1A2E] shadow-xl shadow-navy-900/20 overflow-hidden group">
                                                        <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:scale-110 transition-transform duration-1000">
                                                            <MessageSquare className="w-24 h-24 text-[#006BFF]" />
                                                        </div>
                                                        <div className="relative z-10 space-y-4">
                                                            <div className="p-2 bg-[#006BFF] rounded-xl w-fit shadow-md shadow-blue-500/40">
                                                                <MessageSquare className="w-4 h-4 text-white" />
                                                            </div>
                                                            <p className="text-[17px] font-semibold text-white leading-relaxed relative z-10">
                                                                "{selectedTopic.activePrompt.promptText}"
                                                            </p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center justify-between px-4 pt-2">
                                                        <div className="flex items-center gap-4">
                                                            <div className="flex items-center gap-2">
                                                                <Clock className="w-3.5 h-3.5 text-slate-400" />
                                                                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{new Date(selectedTopic.activePrompt.createdAt).toLocaleDateString()}</span>
                                                            </div>
                                                            <div className="flex items-center gap-2 py-1 px-4 bg-blue-50 rounded-full border border-blue-100">
                                                                <div className="w-1.5 h-1.5 rounded-full bg-[#006BFF] animate-pulse" />
                                                                <span className="text-[9px] font-bold text-[#006BFF] uppercase tracking-wider">Live Sequence</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </CardContent>
                                </Card>

                                {/* Learner Transmission Feed */}
                                <Card className="border-none shadow-md rounded-[32px] overflow-hidden bg-white ring-1 ring-slate-100 flex flex-col mb-4">
                                    <CardHeader className="px-6 py-5 border-b border-slate-50 flex flex-row items-center justify-between shrink-0 bg-white/80 backdrop-blur-3xl sticky top-0 z-20">
                                        <div className="flex items-center gap-6">
                                            <div>
                                                <h3 className="text-xl font-extrabold text-slate-900 tracking-tight mb-0.5">Transmission Feed</h3>
                                                <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Real-time debate analysis</p>
                                            </div>
                                            <div className="h-8 w-px bg-slate-100 hidden sm:block" />
                                            <Select value={selectedCohortId} onValueChange={setSelectedCohortId}>
                                                <SelectTrigger className="w-[180px] h-10 bg-slate-50 border-none rounded-xl px-4 font-bold text-[10px] uppercase tracking-widest text-slate-600 focus:ring-0 shadow-inner">
                                                    <SelectValue placeholder="All Cohorts" />
                                                </SelectTrigger>
                                                <SelectContent className="rounded-2xl border-slate-100 shadow-2xl">
                                                    <SelectItem value="all">All Global Cohorts</SelectItem>
                                                    {cohorts.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="px-4 py-2 bg-[#1A1A2E] rounded-xl flex items-center gap-2 shadow-md shadow-navy-900/10">
                                            <Users className="w-3.5 h-3.5 text-[#006BFF]" />
                                            <span className="text-[10px] font-bold text-white uppercase tracking-wider">{filteredResponses.length} RESPONSES</span>
                                        </div>
                                    </CardHeader>
                                    <div className="px-6 w-full">
                                        <CardContent className="px-0 py-6">
                                            {responsesLoading ? (
                                                <div className="py-20 flex flex-col items-center justify-center gap-4 animate-pulse text-slate-400">
                                                    <div className="w-10 h-10 border-4 border-[#006BFF] border-t-transparent rounded-full animate-spin shadow-lg shadow-blue-500/20" />
                                                    <p className="text-[10px] font-bold uppercase tracking-widest">Loading Signals...</p>
                                                </div>
                                            ) : filteredResponses.length === 0 ? (
                                                <div className="py-20 text-center flex flex-col items-center gap-6">
                                                    <div className="p-8 bg-slate-50 rounded-3xl shadow-inner border border-slate-100 opacity-30">
                                                        <MessageSquare className="w-12 h-12 text-slate-400" />
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        <p className="font-bold text-[#1A1A2E] uppercase tracking-widest text-[11px]">Awaiting Global Response</p>
                                                        <p className="text-[10px] text-slate-400 font-medium tracking-wider opacity-80">Students are formulating responses.</p>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="space-y-4 pb-8">
                                                    {filteredResponses.map((res) => (
                                                        <div key={res.messageId} className="group relative bg-[#F8FAFF] rounded-[24px] border border-slate-100 shadow-sm hover:shadow-md hover:shadow-blue-500/10 hover:bg-white transition-all duration-300 p-5 flex flex-col gap-4 overflow-hidden">
                                                            <div className="flex justify-between items-start relative z-10 w-full">
                                                                <div className="flex items-center gap-4">
                                                                    <div className={cn(
                                                                        "w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-sm shadow-sm transition-all duration-300",
                                                                        getAvatarColor(res.user.fullName)
                                                                    )}>
                                                                        {res.user.fullName[0].toUpperCase()}
                                                                    </div>
                                                                    <div className="space-y-0.5">
                                                                        <div className="font-bold text-slate-800 text-[15px] tracking-tight leading-none">
                                                                            {res.user.fullName}
                                                                        </div>
                                                                        <div className="flex items-center gap-3">
                                                                            <Badge className="bg-[#006BFF] text-white border-none text-[9px] font-bold uppercase px-3 py-1 rounded-lg tracking-widest shadow-sm shadow-blue-500/10">
                                                                                {res.cohort.name}
                                                                            </Badge>
                                                                            <span className="text-[10px] text-slate-400 font-medium tracking-wide">
                                                                                {new Date(res.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                                                            </span>
                                                                        </div>
                                                                    </div>
                                                                </div>
                                                                <div className="flex items-center gap-1.5 py-1.5 px-3 bg-white rounded-xl border border-slate-100 shadow-sm transition-all duration-300">
                                                                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                                                    <span className="font-bold text-sm tabular-nums leading-none text-slate-700">{res._count.stars}</span>
                                                                </div>
                                                            </div>

                                                            <div className="relative pl-1">
                                                                <p className="text-slate-700 text-[14px] font-normal leading-relaxed">
                                                                    {res.body}
                                                                </p>

                                                                {viewMode === 'history' && (
                                                                    <div className="mt-4 flex items-center gap-2 py-3 px-4 bg-slate-50 rounded-xl border border-slate-100 opacity-80">
                                                                        <AlertCircle className="w-3.5 h-3.5 text-[#006BFF]" />
                                                                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest truncate">Signal: "{res.prompt.promptText}"</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </CardContent>
                                    </div>
                                </Card>
                            </>
                        )}
                        </div>
                        </ScrollArea>
                    </div>
                </div>
            </div>
        </div>
    );
}
