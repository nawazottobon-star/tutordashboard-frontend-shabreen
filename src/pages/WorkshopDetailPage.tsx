import { useState, useMemo } from "react";
import { useLocation, useRoute } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { readStoredSession } from "@/utils/session";
import { API_BASE_URL } from "@/lib/api";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
    ChevronLeft, Calendar, Video, Users, ExternalLink, ClipboardList,
    Mail, Info, X, Check, Loader2, Pencil, Save, Plus, Trash2,
    AlertTriangle, Clock, CheckCircle2, XCircle, Zap, Sparkles
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

interface Registration {
    registrationId: string;
    fullName: string;
    email: string;
    phoneNumber: string;
    collegeName: string;
    status: "pending" | "assessed" | "approved" | "rejected";
    createdAt: string;
    answersJson: any;
}

export default function WorkshopDetailPage() {
    const [, params] = useRoute("/tutors/workshops/:id");
    const id = params?.id;
    const [, setLocation] = useLocation();
    const { toast } = useToast();
    const qc = useQueryClient();
    const session = readStoredSession();

    const headers = useMemo(() => {
        if (!session?.accessToken) return undefined;
        return { Authorization: `Bearer ${session.accessToken}`, "Content-Type": "application/json" };
    }, [session?.accessToken]);

    const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
    const [activeSection, setActiveSection] = useState<"submissions" | "questions">("submissions");
    const [viewAnswersReg, setViewAnswersReg] = useState<Registration | null>(null);

    /* ── custom approval state ─────────────────────────── */
    const [customApprovalReg, setCustomApprovalReg] = useState<Registration | null>(null);
    const [customEmailContent, setCustomEmailContent] = useState("");
    const [isCustomApprovalModalOpen, setIsCustomApprovalModalOpen] = useState(false);

    /* ── queries ─────────────────────────────────────── */
    const { data: workshopData, isLoading: wLoading } = useQuery({
        queryKey: ["workshop", id],
        queryFn: async () => {
            const r = await fetch(`${API_BASE_URL}/api/workshops/${id}`, { headers });
            if (!r.ok) throw new Error("failed");
            return r.json();
        },
        enabled: !!id,
    });

    const workshop = workshopData?.workshop;
    const sessions: any[] = workshop?.offering?.workshopSessions ?? [];
    const activeSessionId = selectedSessionId ?? sessions[0]?.sessionId ?? null;

    const { data: regsData, isLoading: rLoading } = useQuery({
        queryKey: ["regs", id, activeSessionId],
        queryFn: async () => {
            const url = activeSessionId
                ? `${API_BASE_URL}/api/workshops/${id}/registrations?sessionId=${activeSessionId}`
                : `${API_BASE_URL}/api/workshops/${id}/registrations`;
            const r = await fetch(url, { headers });
            if (!r.ok) throw new Error("failed");
            return r.json();
        },
        enabled: !!id,
    });

    const registrations: Registration[] = regsData?.registrations ?? [];
    // treat 'assessed' as pending (legacy status from public form)
    const pending = registrations.filter((r) => r.status === "pending" || r.status === "assessed");
    const approved = registrations.filter((r) => r.status === "approved");
    const rejected = registrations.filter((r) => r.status === "rejected");


    /* ── status mutation ─────────────────────────────── */
    const statusM = useMutation({
        mutationFn: async ({ regId, status, customEmail }: { regId: string; status: string; customEmail?: string }) => {
            const r = await fetch(`${API_BASE_URL}/api/workshops/${id}/registrations/${regId}`, {
                method: "PATCH", 
                headers, 
                body: JSON.stringify({ status, customEmail }),
            });
            if (!r.ok) throw new Error("failed");
            return r.json();
        },
        onSuccess: (_, v) => {
            qc.invalidateQueries({ queryKey: ["regs", id] });
            toast({ title: v.status === "approved" ? "✅ Approved — email sent!" : "❌ Application rejected" });
            setIsCustomApprovalModalOpen(false);
            setCustomApprovalReg(null);
        },
    });

    /* ── edit state ────────────────────────────────── */
    const [showEdit, setShowEdit] = useState(false);
    const [editForm, setEditForm] = useState({ googleMeetLink: "", maxSeats: "", scheduledAt: "" });
    const [editQuestions, setEditQuestions] = useState<any[]>([]);

    const openEdit = () => {
        if (!workshop) return;
        const cur = sessions[0];
        setEditForm({
            googleMeetLink: workshop.googleMeetLink ?? "",
            maxSeats: workshop.maxSeats ? String(workshop.maxSeats) : "",
            scheduledAt: cur ? new Date(cur.scheduledAt).toISOString().slice(0, 16) : "",
        });
        setEditQuestions(
            (workshop.offering.questions ?? []).map((q: any) => ({
                id: q.questionId, number: q.questionNumber, text: q.questionText,
                type: q.questionType, options: q.mcqOptions ? q.mcqOptions.join(", ") : "",
            }))
        );
        setShowEdit(true);
    };

    const updateDetailsM = useMutation({
        mutationFn: async () => {
            const r = await fetch(`${API_BASE_URL}/api/workshops/${id}`, {
                method: "PATCH", headers,
                body: JSON.stringify({ googleMeetLink: editForm.googleMeetLink || undefined, maxSeats: editForm.maxSeats || undefined, scheduledAt: editForm.scheduledAt || undefined }),
            });
            if (!r.ok) throw new Error("failed");
            return r.json();
        },
        onSuccess: () => { qc.invalidateQueries({ queryKey: ["workshop", id] }); toast({ title: "✅ Details saved!" }); },
    });

    const updateQsM = useMutation({
        mutationFn: async () => {
            const r = await fetch(`${API_BASE_URL}/api/workshops/${id}/questions`, {
                method: "POST", headers,
                body: JSON.stringify({
                    questions: editQuestions.map((q) => ({
                        number: q.number, text: q.text, type: q.type,
                        options: q.type === "mcq" ? q.options.split(",").map((s: string) => s.trim()).filter(Boolean) : undefined,
                    })),
                }),
            });
            if (!r.ok) throw new Error("failed");
            return r.json();
        },
        onSuccess: () => { qc.invalidateQueries({ queryKey: ["workshop", id] }); toast({ title: "✅ Questions saved!" }); },
    });

    const addEQ = () => setEditQuestions((p) => [...p, { id: Date.now(), number: p.length + 1, text: "", type: "text", options: "" }]);
    const removeEQ = (eid: any) => setEditQuestions((p) => p.filter((q) => q.id !== eid).map((q, i) => ({ ...q, number: i + 1 })));
    const updateEQ = (eid: any, f: string, v: string) => setEditQuestions((p) => p.map((q) => (q.id === eid ? { ...q, [f]: v } : q)));

    /* ── schedule new run ────────────────────────────── */
    const [showSchedule, setShowSchedule] = useState(false);
    const [newDate, setNewDate] = useState("");
    const [newRunForm, setNewRunForm] = useState({ googleMeetLink: "", maxSeats: "" });
    const [newQs, setNewQs] = useState<any[]>([]);

    const latestSession = sessions[0];
    const isActive = latestSession && new Date(latestSession.scheduledAt) > new Date();

    const openSchedule = () => {
        if (!workshop) return;
        setNewDate("");
        setNewRunForm({ googleMeetLink: workshop.googleMeetLink ?? "", maxSeats: workshop.maxSeats ? String(workshop.maxSeats) : "" });
        setNewQs((workshop.offering.questions ?? []).map((q: any) => ({
            id: q.questionId, number: q.questionNumber, text: q.questionText, type: q.questionType,
            options: q.mcqOptions ? q.mcqOptions.join(", ") : "",
        })));
        setShowSchedule(true);
    };

    const scheduleM = useMutation({
        mutationFn: async () => {
            const r = await fetch(`${API_BASE_URL}/api/workshops/${id}/sessions`, {
                method: "POST", headers,
                body: JSON.stringify({
                    scheduledAt: newDate, googleMeetLink: newRunForm.googleMeetLink || undefined,
                    maxSeats: newRunForm.maxSeats || undefined,
                    questions: newQs.map((q) => ({
                        number: q.number, text: q.text, type: q.type,
                        options: q.type === "mcq" ? q.options.split(",").map((s: string) => s.trim()).filter(Boolean) : undefined,
                    })),
                }),
            });
            if (!r.ok) throw new Error("failed");
            return r.json();
        },
        onSuccess: () => {
            qc.invalidateQueries({ queryKey: ["workshop", id] });
            setShowSchedule(false);
            toast({ title: "🚀 New run scheduled!" });
        },
        onError: () => toast({ title: "❌ Error scheduling run" }),
    });

    const addNQ = () => setNewQs((p) => [...p, { id: Date.now(), number: p.length + 1, text: "", type: "text", options: "" }]);
    const removeNQ = (nid: any) => setNewQs((p) => p.filter((q) => q.id !== nid).map((q, i) => ({ ...q, number: i + 1 })));
    const updateNQ = (nid: any, f: string, v: string) => setNewQs((p) => p.map((q) => (q.id === nid ? { ...q, [f]: v } : q)));

    /* ── loading ─────────────────────────────────────── */
    if (wLoading) return (
        <div className="flex h-screen items-center justify-center bg-[#F8FAFF]">
            <div className="flex flex-col items-center gap-4">
                <div className="relative w-16 h-16">
                    <div className="absolute inset-0 rounded-3xl bg-blue-100 animate-ping opacity-40" />
                    <div className="relative w-16 h-16 rounded-3xl bg-[#006BFF] flex items-center justify-center shadow-xl shadow-blue-500/20">
                        <Zap className="w-8 h-8 text-white fill-current" />
                    </div>
                </div>
                <p className="text-[10px] font-black text-[#006BFF] uppercase tracking-[0.3em] animate-pulse">Syncing Signal…</p>
            </div>
        </div>
    );

    const currentSession = sessions.find((s: any) => s.sessionId === activeSessionId) ?? sessions[0];

    return (
        <>
        <div className="min-h-screen bg-[#F8FAFF]" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>

            {/* ── HERO HEADER ── */}
            <div className="bg-white border-b border-slate-100 shadow-sm">
                <div className="max-w-7xl mx-auto px-10">
                    {/* Breadcrumb */}
                    <div className="pt-6 pb-2">
                        <button onClick={() => setLocation("/tutors")}
                            className="flex items-center gap-2 text-[10px] font-black text-slate-400 hover:text-[#006BFF] uppercase tracking-widest transition-all group p-0">
                            <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                            Command Center
                        </button>
                    </div>

                    {/* Workshop title row */}
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 pt-4">
                        <div>
                            <div className="flex items-center gap-3 mb-3">
                                <span className={`inline-flex items-center gap-2 text-[9px] font-black uppercase tracking-[0.2em] px-4 py-1.5 rounded-full ${workshop?.offering.isActive ? "bg-blue-50 text-[#006BFF] border border-blue-100" : "bg-slate-50 text-slate-400 border border-slate-100"}`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${workshop?.offering.isActive ? "bg-[#006BFF] animate-pulse shadow-[0_0_8px_#006BFF]" : "bg-slate-300"}`} />
                                    {workshop?.offering.isActive ? "Active Signal" : "Draft node"}
                                </span>
                                <span className="text-[9px] font-black uppercase tracking-widest text-slate-300">ID: {id?.toString().slice(0, 8)}</span>
                            </div>
                            <h1 className="text-4xl font-black text-[#1A1A2E] leading-none uppercase tracking-tighter">{workshop?.offering.title}</h1>
                            {workshop?.offering.description && (
                                <p className="text-slate-500 text-[11px] font-black uppercase tracking-tight mt-3 max-w-2xl leading-relaxed opacity-70">{workshop.offering.description}</p>
                            )}
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-3 shrink-0 self-start md:self-end">
                            <button
                                onClick={() => {
                                    if (isActive) { toast({ title: "Session is still upcoming", description: "You can schedule a new run only after the current session passes." }); return; }
                                    openSchedule();
                                }}
                                disabled={!!isActive}
                                className="flex items-center gap-2.5 h-11 px-6 rounded-2xl bg-[#006BFF] hover:bg-[#1A1A2E] active:scale-95 text-white text-[10px] font-black uppercase tracking-widest disabled:bg-slate-100 disabled:text-slate-300 disabled:cursor-not-allowed transition-all shadow-xl shadow-blue-500/20"
                            >
                                <Plus className="w-4 h-4 stroke-[3px]" /> Manifest New Run
                            </button>
                            <button onClick={openEdit}
                                className="flex items-center gap-2.5 h-11 px-6 rounded-2xl border border-slate-100 bg-white hover:bg-[#F8FAFF] text-slate-600 text-[10px] font-black uppercase tracking-widest transition-all shadow-sm">
                                <Pencil className="w-4 h-4 stroke-[3px]" /> Config
                            </button>
                            <button onClick={() => window.open(workshop?.googleMeetLink)}
                                className="flex items-center gap-2.5 h-11 px-6 rounded-2xl bg-[#1A1A2E] hover:bg-[#006BFF] active:scale-95 text-white text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-navy-900/10">
                                <ExternalLink className="w-4 h-4 stroke-[3px]" /> Uplink
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="max-w-7xl mx-auto px-10 py-10 space-y-8">
                {workshop?.type === 'marketing' && (
                    <div className="bg-blue-50/50 border border-blue-100 rounded-[32px] p-6 flex items-start gap-4 animate-in fade-in slide-in-from-top-4 duration-700 shadow-sm">
                        <div className="w-10 h-10 rounded-2xl bg-[#006BFF] flex items-center justify-center shrink-0">
                            <AlertTriangle className="w-5 h-5 text-white fill-current" />
                        </div>
                        <div>
                            <p className="text-xs font-black text-[#1A1A2E] uppercase tracking-widest">Legacy Marketing Entry Detected</p>
                            <p className="text-[10px] text-[#006BFF] font-black uppercase tracking-wider mt-1.5 leading-relaxed opacity-80">
                                Formal parameters (uplink, capacity) are unconfigured. Manual intervention required via <strong>Custom Approval Manifest</strong>.
                            </p>
                        </div>
                    </div>
                )}

                {/* Operational Details Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="flex items-center gap-4 bg-white rounded-[32px] border border-slate-100 px-6 py-6 shadow-sm group hover:shadow-xl hover:shadow-blue-500/5 transition-all">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 shadow-inner"><Calendar className="w-5 h-5 text-[#006BFF]" /></div>
                        <div className="min-w-0">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Deployment sequence</p>
                            <p className="text-[11px] font-black text-[#1A1A2E] uppercase tracking-tight truncate">
                                {currentSession
                                    ? new Date(currentSession.scheduledAt).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
                                    : "OFFLINE"}
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4 bg-white rounded-[32px] border border-slate-100 px-6 py-6 shadow-sm group hover:shadow-xl hover:shadow-blue-500/5 transition-all">
                        <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 shadow-inner"><Video className="w-5 h-5 text-[#1A1A2E]" /></div>
                        <div className="min-w-0 flex-1">
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Signal Node (GMeet)</p>
                            <a href={workshop?.googleMeetLink} target="_blank" rel="noreferrer"
                                className="text-[11px] font-black text-[#006BFF] uppercase tracking-widest hover:underline truncate block">{workshop?.googleMeetLink?.replace('https://', '') || "UNLINKED"}</a>
                        </div>
                    </div>
                    <div className="flex items-center gap-4 bg-white rounded-[32px] border border-slate-100 px-6 py-6 shadow-sm group hover:shadow-xl hover:shadow-blue-500/5 transition-all">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 shadow-inner"><Users className="w-5 h-5 text-[#006BFF]" /></div>
                        <div>
                            <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Node Capacity</p>
                            <p className="text-[11px] font-black text-[#1A1A2E] uppercase tracking-widest">{workshop?.maxSeats ? `${workshop.maxSeats} UNITS` : "UNLIMITED"}</p>
                        </div>
                    </div>
                </div>

                {/* Real-time Status Chips */}
                <div className="flex items-center gap-4 flex-wrap">
                    <span className="flex items-center gap-2.5 px-6 py-2.5 rounded-full bg-blue-50/50 border border-blue-100 text-[#006BFF] text-[10px] font-black uppercase tracking-widest shadow-sm">
                        <Clock className="w-4 h-4 opacity-70" /> {pending.length} QUEUED
                    </span>
                    <span className="flex items-center gap-2.5 px-6 py-2.5 rounded-full bg-blue-600 text-white text-[10px] font-black uppercase tracking-widest shadow-xl shadow-blue-500/20">
                        <CheckCircle2 className="w-4 h-4" /> {approved.length} DEPLOYED
                    </span>
                    <span className="flex items-center gap-2.5 px-6 py-2.5 rounded-full bg-slate-50 border border-slate-100 text-slate-400 text-[10px] font-black uppercase tracking-widest">
                        <XCircle className="w-4 h-4 opacity-40" /> {rejected.length} TERMINATED
                    </span>

                    {/* session run pills — right side */}
                    {sessions.length > 1 && (
                        <div className="ml-auto flex items-center gap-2">
                            <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest mr-2">Signal History:</span>
                            {sessions.map((s: any, i: number) => (
                                <button key={s.sessionId}
                                    onClick={() => setSelectedSessionId(s.sessionId)}
                                    className={`h-8 px-4 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${activeSessionId === s.sessionId ? "bg-[#1A1A2E] text-white shadow-lg" : "bg-white border border-slate-100 text-slate-400 hover:text-[#006BFF] hover:bg-blue-50"}`}>
                                    Node {s.sessionNo}{i === 0 ? " ★" : ""}
                                </button>
                            ))}
                        </div>
                    )}
                </div>

                {/* ══════════════════════════════════════════════
                    SECTION SWITCHER (Submissions / Questions)
                ══════════════════════════════════════════════ */}
                <div className="flex items-center gap-2 border-b border-slate-100 px-2 mt-4">
                    {(["submissions", "questions"] as const).map((tab) => (
                        <button key={tab} onClick={() => setActiveSection(tab)}
                            className={`relative pb-4 px-6 text-[10px] font-black uppercase tracking-widest transition-all ${activeSection === tab ? "text-[#006BFF]" : "text-slate-400 hover:text-slate-600"}`}>
                            {tab === "submissions" ? "Signal Ingress" : "Encryption Logic"}
                            {activeSection === tab && <span className="absolute bottom-[-1px] left-0 right-0 h-1 bg-[#006BFF] rounded-full shadow-[0_0_12px_#006BFF]" />}
                            {tab === "submissions" && pending.length > 0 && activeSection !== "submissions" && (
                                <span className="ml-2 inline-flex items-center justify-center w-5 h-5 rounded-lg bg-[#006BFF] text-white text-[9px] font-black shadow-lg shadow-blue-500/20">{pending.length}</span>
                            )}
                        </button>
                    ))}
                </div>

                {/* ══════════════════════════════════════════════
                    PENDING ALERT BANNER (only when there are pending)
                ══════════════════════════════════════════════ */}
                {activeSection === "submissions" && pending.length > 0 && (
                    <div className="flex items-center gap-4 px-8 py-5 bg-blue-50/50 border border-blue-100 rounded-[32px] mx-1 shadow-sm">
                        <div className="w-10 h-10 rounded-2xl bg-[#006BFF] flex items-center justify-center shrink-0 shadow-lg shadow-blue-500/10">
                            <Clock className="w-5 h-5 text-white stroke-[3px]" />
                        </div>
                        <div>
                            <p className="text-xs font-black text-[#1A1A2E] uppercase tracking-tight">Critical Review Required</p>
                            <p className="text-[10px] text-[#006BFF] font-black uppercase tracking-widest mt-1 opacity-70">
                                {pending.length} entities are awaiting authorization protocols.
                            </p>
                        </div>
                    </div>
                )}

                {/* ══════════════════════════════════════════════
                    MAIN CONTENT PANEL
                ══════════════════════════════════════════════ */}
                <div className="bg-white rounded-[40px] border border-slate-100 shadow-2xl shadow-blue-500/[0.02] overflow-hidden">

                    {/* SUBMISSIONS */}
                    {activeSection === "submissions" && (
                        <>
                            {rLoading ? (
                                <div className="py-32 flex flex-col items-center justify-center gap-4">
                                    <Loader2 className="w-10 h-10 animate-spin text-blue-100" />
                                    <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest">Scanning Uplink…</p>
                                </div>
                            ) : registrations.length === 0 ? (
                                <div className="py-32 flex flex-col items-center justify-center gap-8 text-center px-10">
                                    <div className="w-24 h-24 rounded-[40px] bg-slate-50 border border-slate-100 flex items-center justify-center shadow-inner">
                                        <Mail className="w-10 h-10 text-slate-200" />
                                    </div>
                                    <div className="space-y-3">
                                        <p className="font-black text-[#1A1A2E] text-2xl uppercase tracking-tighter leading-none">Vacuum Detected</p>
                                        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest max-w-[240px] leading-relaxed opacity-60 mx-auto">No inbound signals detected from potential learners yet.</p>
                                    </div>
                                </div>
                            ) : (
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-slate-100 bg-slate-50/50">
                                            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-10 py-5">Learner Node</th>
                                            <th className="text-left text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 py-5">Academic Affiliation</th>
                                            <th className="text-center text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 py-5">Operational Status</th>
                                            <th className="text-right text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 px-10 py-5">Protocols</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-50">
                                        {registrations.map((reg) => (
                                            <tr key={reg.registrationId}
                                                className="hover:bg-[#F8FAFF] transition-all group cursor-default">
                                                <td className="px-10 py-6">
                                                    <div className="flex items-center gap-4">
                                                        {/* Avatar with initial */}
                                                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#006BFF] to-[#1A1A2E] flex items-center justify-center text-white font-black text-lg shrink-0 shadow-lg shadow-blue-500/10">
                                                            {reg.fullName.charAt(0).toUpperCase()}
                                                        </div>
                                                        <div>
                                                            <p className="font-black text-[#1A1A2E] text-sm uppercase tracking-tight">{reg.fullName}</p>
                                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-0.5 opacity-60">{reg.email}</p>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-6">
                                                    <p className="text-[10px] text-slate-600 font-black uppercase tracking-tight leading-relaxed max-w-[200px]">{reg.collegeName}</p>
                                                    {/* View Answers button */}
                                                    <button
                                                        className="mt-2 flex items-center gap-2 text-[9px] font-black text-[#006BFF] hover:text-[#1A1A2E] uppercase tracking-widest transition-all px-0"
                                                        onClick={() => setViewAnswersReg(reg)}
                                                    >
                                                        <Info className="w-3.5 h-3.5" /> Decode Manifest
                                                    </button>

                                                </td>
                                                <td className="py-6 text-center">
                                                    <span className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${reg.status === "approved" ? "bg-blue-50 text-[#006BFF] border-blue-100" : reg.status === "rejected" ? "bg-slate-50 text-slate-400 border-slate-100" : "bg-blue-600 text-white border-blue-600 shadow-lg shadow-blue-500/20"}`}>
                                                        {reg.status === "approved" ? <CheckCircle2 className="w-3 h-3" /> : reg.status === "rejected" ? <XCircle className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                                                        {reg.status === "assessed" ? "queued" : reg.status}
                                                    </span>
                                                </td>
                                                <td className="px-10 py-6 text-right">
                                                    <div className="flex items-center justify-end gap-3">
                                                        {(reg.status === "pending" || reg.status === "assessed") ? (

                                                            <>
                                                                <button
                                                                    title="Terminate"
                                                                    onClick={() => statusM.mutate({ regId: reg.registrationId, status: "rejected" })}
                                                                    disabled={statusM.isPending}
                                                                    className="flex items-center gap-2 h-9 px-4 rounded-xl border border-slate-100 text-slate-400 hover:text-red-500 hover:bg-red-50 hover:border-red-100 text-[10px] font-black uppercase tracking-widest transition-all">
                                                                    <X className="w-4 h-4 stroke-[3px]" /> Reject
                                                                </button>
                                                                <button
                                                                    title="Authorize"
                                                                    onClick={() => {
                                                                        if (workshop?.type === 'marketing') {
                                                                            setCustomApprovalReg(reg);
                                                                            setCustomEmailContent(`
<div style="font-family: sans-serif; line-height: 1.6; color: #1A1A2E;">
    <h2 style="color: #006BFF;">SIGNAL AUTHORIZED 🎉</h2>
    <p>Hi ${reg.fullName},</p>
    <p>Your manifestation for the session <strong>"${workshop?.offering.title}"</strong> has been successfully authorized.</p>
    
    <div style="background: #F8FAFF; padding: 24px; border-radius: 16px; border: 1px solid #E2E8F0; margin: 24px 0;">
        <p style="margin: 0; color: #94A3B8; font-size: 11px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.2em;">Operational Protocol</p>
        <p style="margin: 12px 0 0 0; font-size: 14px;">Secure your node position by completing the transaction below:</p>
        <p style="margin: 16px 0 0 0; font-weight: 900; color: #006BFF; font-size: 16px; text-decoration: none;">[PASTE YOUR SECURE TRANSACTION LINK HERE]</p>
    </div>

    <div style="background: #006BFF; padding: 24px; border-radius: 16px; margin: 24px 0; color: #FFFFFF;">
        <p style="margin: 0; opacity: 0.7; font-size: 11px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.2em;">Direct Uplink</p>
        <p style="margin: 12px 0 0 0; font-size: 14px;">Once manifesting is complete, uplink via:</p>
        <p style="margin: 16px 0 0 0; font-weight: 900; color: #FFFFFF; font-size: 16px;">[PASTE GOOGLE MEET LINK HERE]</p>
    </div>

    <p style="font-size: 12px; color: #94A3B8;">Transmission ending. Prepare for session start.</p>
    <p style="font-weight: 900; color: #1A1A2E;">Best regards,<br/>ASCEND COMMAND</p>
</div>
                                                                            `.trim());
                                                                            setIsCustomApprovalModalOpen(true);
                                                                        } else {
                                                                            statusM.mutate({ regId: reg.registrationId, status: "approved" });
                                                                        }
                                                                    }}
                                                                    disabled={statusM.isPending}
                                                                    className="flex items-center gap-2 h-9 px-5 rounded-xl bg-[#006BFF] hover:bg-[#1A1A2E] text-white text-[10px] font-black uppercase tracking-widest transition-all shadow-lg shadow-blue-500/20">
                                                                    <Check className="w-4 h-4 stroke-[3px]" /> Approve
                                                                </button>
                                                            </>
                                                        ) : (
                                                            <div className="flex items-center gap-2 px-3 py-1 bg-slate-50 rounded-lg">
                                                                <span className="text-[9px] text-slate-300 font-black uppercase tracking-widest">Protocol Stored</span>
                                                                <CheckCircle2 className="w-3 h-3 text-slate-200" />
                                                            </div>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            )}
                        </>
                    )}

                    {/* QUESTIONS */}
                    {activeSection === "questions" && (
                        <div className="px-10 py-12">
                            {(workshop?.offering.questions ?? []).length === 0 ? (
                                <div className="py-20 flex flex-col items-center gap-6 text-center">
                                    <div className="w-16 h-16 rounded-[24px] bg-slate-50 border border-slate-100 flex items-center justify-center">
                                        <ClipboardList className="w-8 h-8 text-slate-200" />
                                    </div>
                                    <div className="space-y-1.5">
                                        <p className="font-black text-[#1A1A2E] text-xl uppercase tracking-tighter">No Logic Nodes Manifested</p>
                                        <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest opacity-60">Click <strong>CONFIG</strong> in the header to initialize encryption logic.</p>
                                    </div>
                                </div>
                            ) : (
                                <div className="grid md:grid-cols-2 gap-4">
                                    {workshop?.offering.questions.map((q: any) => (
                                        <div key={q.questionId} className="p-6 bg-white border border-slate-100 rounded-[28px] hover:border-[#006BFF]/30 hover:shadow-xl hover:shadow-blue-500/5 transition-all group">
                                            <div className="flex items-center gap-3 mb-4">
                                                <span className="w-7 h-7 rounded-lg bg-blue-50 text-[#006BFF] text-[10px] font-black flex items-center justify-center shrink-0 border border-blue-100 shadow-sm">{q.questionNumber}</span>
                                                <span className="text-[9px] font-black text-slate-300 group-hover:text-[#006BFF] transition-colors uppercase tracking-[0.2em]">{q.questionType === "mcq" ? "Multichannel boolean" : "Alpha-numeric stream"}</span>
                                            </div>
                                            <p className="text-xs font-black text-[#1A1A2E] leading-relaxed uppercase tracking-tight">{q.questionText}</p>
                                            {q.questionType === "mcq" && Array.isArray(q.mcqOptions) && (
                                                <div className="flex flex-wrap gap-2 mt-4">
                                                    {q.mcqOptions.map((opt: string, i: number) => (
                                                        <span key={i} className="px-3 py-1.5 bg-[#F8FAFF] border border-slate-50 rounded-xl text-[9px] font-black text-slate-400 uppercase tracking-widest">{opt}</span>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
            </div>
        </div>
    </div>

            {/* ── SCHEDULE NEW RUN DIALOG ── */}
            <Dialog open={showSchedule} onOpenChange={(o) => !o && setShowSchedule(false)}>
                <DialogContent className="max-w-md bg-white border-0 rounded-[40px] shadow-2xl p-8">
                    <DialogHeader className="mb-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-blue-50 flex items-center justify-center shadow-inner"><Calendar className="w-5 h-5 text-[#006BFF]" /></div>
                            <div>
                                <DialogTitle className="text-xl font-black text-[#1A1A2E] uppercase tracking-tighter">Manifest New Run</DialogTitle>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Initialize secondary operational node.</p>
                            </div>
                        </div>
                    </DialogHeader>
                    <div className="space-y-6">
                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Sequence Start (Date/Time) *</label>
                            <input type="datetime-local" value={newDate} onChange={(e) => setNewDate(e.target.value)}
                                className="w-full h-12 px-5 rounded-2xl border border-slate-100 bg-[#F8FAFF] text-[11px] font-black text-[#1A1A2E] uppercase tracking-wider outline-none focus:ring-2 focus:ring-[#006BFF]/20 focus:border-[#006BFF] transition-all" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Signal Node (GMeet)</label>
                            <input type="url" value={newRunForm.googleMeetLink} onChange={(e) => setNewRunForm({ ...newRunForm, googleMeetLink: e.target.value })}
                                placeholder="HTTPS://MEET.GOOGLE.COM/..."
                                className="w-full h-12 px-5 rounded-2xl border border-slate-100 bg-[#F8FAFF] text-[11px] font-black text-[#1A1A2E] uppercase tracking-wider outline-none focus:ring-2 focus:ring-[#006BFF]/20 focus:border-[#006BFF] transition-all placeholder:opacity-30" />
                        </div>
                        <div className="space-y-1.5">
                            <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Subscriber Limit <span className="normal-case opacity-40 font-medium">(optional)</span></label>
                            <input type="number" value={newRunForm.maxSeats} onChange={(e) => setNewRunForm({ ...newRunForm, maxSeats: e.target.value })}
                                className="w-full h-12 px-5 rounded-2xl border border-slate-100 bg-[#F8FAFF] text-[11px] font-black text-[#1A1A2E] uppercase tracking-wider outline-none focus:ring-2 focus:ring-[#006BFF]/20 focus:border-[#006BFF] transition-all" />
                        </div>

                        <div className="pt-4 border-t border-slate-50">
                            <div className="flex items-center justify-between mb-4">
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Encryption Logic</p>
                                <button onClick={addNQ} className="flex items-center gap-2 text-[9px] font-black text-[#006BFF] hover:text-[#1A1A2E] uppercase tracking-widest"><Plus className="w-3.5 h-3.5 stroke-[3px]" /> Append</button>
                            </div>
                            <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
                                {newQs.map((q, idx) => (
                                    <div key={q.id} className="p-4 bg-[#F8FAFF] rounded-2xl border border-slate-50 space-y-3 group relative transition-all hover:border-blue-100">
                                        <button onClick={() => removeNQ(q.id)} className="absolute top-3 right-3 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"><Trash2 className="w-4 h-4" /></button>
                                        <input value={q.text} onChange={(e) => updateNQ(q.id, "text", e.target.value)} placeholder={`FIELD ${idx + 1} LABEL`}
                                            className="w-full bg-transparent text-[11px] font-black text-[#1A1A2E] uppercase tracking-tight outline-none placeholder:opacity-20 pr-8" />
                                        <div className="flex gap-2">
                                            <select value={q.type} onChange={(e) => updateNQ(q.id, "type", e.target.value)} className="bg-white border border-slate-100 text-[9px] rounded-xl px-3 py-1.5 outline-none font-black text-slate-500 uppercase tracking-widest cursor-pointer hover:border-blue-200">
                                                <option value="text">SHORT ANSWER</option>
                                                <option value="mcq">MULTICHOICE</option>
                                            </select>
                                            {q.type === "mcq" && (
                                                <input value={q.options} onChange={(e) => updateNQ(q.id, "options", e.target.value)} placeholder="OPT1, OPT2…"
                                                    className="flex-1 text-[9px] bg-white border border-slate-100 rounded-xl px-3 py-1.5 outline-none font-black text-[#006BFF] uppercase tracking-widest placeholder:opacity-20" />
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="flex gap-3 pt-2">
                            <button onClick={() => setShowSchedule(false)} className="flex-1 h-12 rounded-2xl border border-slate-100 text-[10px] font-black text-slate-400 hover:text-slate-600 hover:bg-[#F8FAFF] uppercase tracking-widest transition-all">Abort</button>
                            <button onClick={() => scheduleM.mutate()} disabled={!newDate || scheduleM.isPending}
                                className="flex-[2] h-12 rounded-2xl bg-[#006BFF] hover:bg-[#1A1A2E] disabled:opacity-30 text-white text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-blue-500/20">
                                {scheduleM.isPending ? "Manifesting…" : "🚀 Commit Node"}
                            </button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

            {/* ── NODE CONFIG DIALOG ── */}
            <Dialog open={showEdit} onOpenChange={(o) => !o && setShowEdit(false)}>
                <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto bg-white border-0 rounded-[40px] shadow-2xl p-10">
                    <DialogHeader className="mb-8">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center shadow-inner text-[#1A1A2E]"><Pencil className="w-5 h-5 stroke-[3px]" /></div>
                            <div>
                                <DialogTitle className="text-2xl font-black text-[#1A1A2E] uppercase tracking-tighter">Node Config</DialogTitle>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Reconfigure operational parameters.</p>
                            </div>
                        </div>
                    </DialogHeader>

                    <div className="space-y-10">
                        {/* Session details section */}
                        <div className="space-y-6">
                            <div className="flex items-center justify-between">
                                <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#006BFF]">Core parameters</p>
                                <span className="h-px flex-1 bg-blue-50 ml-6" />
                            </div>
                            
                            <div className="flex items-start gap-4 bg-blue-50/50 border border-blue-100 rounded-[24px] px-6 py-4">
                                <AlertTriangle className="w-4 h-4 text-[#006BFF] shrink-0 mt-0.5" />
                                <p className="text-[9px] font-black text-[#006BFF] uppercase tracking-widest leading-relaxed">Structural changes (date/uplink) auto-broadcast to all authorized nodes.</p>
                            </div>

                            <div className="space-y-5">
                                {[
                                    { label: "Temporal Sequence", type: "datetime-local", value: editForm.scheduledAt, onChange: (v: string) => setEditForm((f) => ({ ...f, scheduledAt: v })) },
                                    { label: "Signal Node (Uplink)", type: "text", value: editForm.googleMeetLink, onChange: (v: string) => setEditForm((f) => ({ ...f, googleMeetLink: v })), placeholder: "HTTPS://MEET.GOOGLE.COM/..." },
                                    { label: "Node Capacity", type: "number", value: editForm.maxSeats, onChange: (v: string) => setEditForm((f) => ({ ...f, maxSeats: v })), placeholder: "UNLIMITED" },
                                ].map(({ label, type, value, onChange, placeholder }) => (
                                    <div key={label} className="space-y-1.5">
                                        <label className="block text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">{label}</label>
                                        <input type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
                                            className="w-full h-12 px-5 rounded-2xl border border-slate-100 bg-[#F8FAFF] text-[11px] font-black text-[#1A1A2E] uppercase tracking-wider outline-none focus:ring-2 focus:ring-[#006BFF]/20 focus:border-[#006BFF] transition-all placeholder:opacity-20" />
                                    </div>
                                ))}
                            </div>
                            <button onClick={() => updateDetailsM.mutate()} disabled={updateDetailsM.isPending}
                                className="w-full h-12 bg-[#1A1A2E] hover:bg-[#006BFF] disabled:opacity-30 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-3 transition-all shadow-xl shadow-blue-500/10">
                                <Save className="w-4 h-4" /> {updateDetailsM.isPending ? "Syncing…" : "Commit Changes"}
                            </button>
                        </div>

                        {/* Questions section */}
                        <div className="space-y-6">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <p className="text-[10px] font-black uppercase tracking-[0.3em] text-[#006BFF]">Ingress Logic</p>
                                    <button onClick={addEQ} className="flex items-center gap-2 text-[9px] font-black text-[#006BFF] hover:text-[#1A1A2E] uppercase tracking-widest transition-colors"><Plus className="w-4 h-4 stroke-[3px]" /> Append</button>
                                </div>
                                <span className="h-px flex-1 bg-blue-50 ml-6" />
                            </div>
                            
                            <p className="text-[9px] font-black text-slate-300 uppercase tracking-widest ml-1">Logic modifications only apply to future ingress signals.</p>
                            
                            <div className="space-y-3">
                                {editQuestions.map((q) => (
                                    <div key={q.id} className="p-5 bg-[#F8FAFF] rounded-[28px] border border-slate-50 space-y-4 group relative hover:border-blue-100 transition-all">
                                        <div className="flex items-center gap-4">
                                            <span className="w-7 h-7 rounded-lg bg-white text-[#006BFF] text-[10px] font-black flex items-center justify-center shrink-0 border border-slate-100 shadow-sm">{q.number}</span>
                                            <input value={q.text} onChange={(e) => updateEQ(q.id, "text", e.target.value)} placeholder="FIELD LABEL…"
                                                className="flex-1 bg-transparent text-[11px] font-black text-[#1A1A2E] uppercase tracking-tight outline-none placeholder:opacity-20" />
                                            <button onClick={() => removeEQ(q.id)} className="text-slate-300 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"><Trash2 className="w-4 h-4" /></button>
                                        </div>
                                        <div className="flex gap-3 pl-11">
                                            <select value={q.type} onChange={(e) => updateEQ(q.id, "type", e.target.value)} className="bg-white border border-slate-100 text-[9px] rounded-xl px-4 py-2 outline-none font-black text-slate-500 uppercase tracking-widest cursor-pointer hover:border-blue-200">
                                                <option value="text">SHORT ANSWER</option>
                                                <option value="mcq">MULTICHOICE</option>
                                            </select>
                                            {q.type === "mcq" && (
                                                <input value={q.options} onChange={(e) => updateEQ(q.id, "options", e.target.value)} placeholder="OPTIONS (SEPARATED BY COMMA)"
                                                    className="flex-1 bg-white border border-slate-100 rounded-xl text-[9px] px-4 py-2 font-black text-[#006BFF] uppercase tracking-widest outline-none placeholder:opacity-20" />
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <button onClick={() => updateQsM.mutate()} disabled={updateQsM.isPending}
                                className="w-full h-12 bg-[#006BFF] hover:bg-[#1A1A2E] disabled:opacity-30 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-3 transition-all shadow-xl shadow-blue-500/20">
                                <Save className="w-4 h-4" /> {updateQsM.isPending ? "Updating…" : "Deploy New Logic"}
                            </button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>

        {/* ── INGRESS MANIFEST MODAL ── */}
        <Dialog open={!!viewAnswersReg} onOpenChange={(open) => { if (!open) setViewAnswersReg(null); }}>
            <DialogContent className="max-w-xl w-full max-h-[85vh] flex flex-col bg-white border-0 rounded-[40px] shadow-2xl p-10">
                <DialogHeader className="mb-6">
                    <div className="flex items-center gap-4">
                        <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center text-[#006BFF] font-black text-xl shadow-inner border border-blue-100/50">
                            {viewAnswersReg?.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <DialogTitle className="text-2xl font-black text-[#1A1A2E] uppercase tracking-tighter">
                                Ingress Manifest
                            </DialogTitle>
                            <p className="text-[10px] font-black text-[#006BFF] uppercase tracking-widest mt-1 opacity-70">Entity: {viewAnswersReg?.fullName}</p>
                        </div>
                    </div>
                </DialogHeader>

                {/* Answers */}
                <div className="flex-1 overflow-y-auto space-y-6 py-4 pr-2 custom-scrollbar">
                    {(() => {
                        const answersObj: Record<string, string> = viewAnswersReg?.answersJson ?? {};
                        const questions: any[] = workshop?.offering.questions ?? [];
                        const entries = Object.entries(answersObj);

                        if (entries.length === 0) {
                            return (
                                <div className="py-12 flex flex-col items-center justify-center gap-4 opacity-30">
                                    <ClipboardList className="w-10 h-10" />
                                    <p className="text-[10px] font-black uppercase tracking-[0.3em]">No logic data found</p>
                                </div>
                            );
                        }

                        return entries.map(([qId, answerValue], i) => {
                            const q = questions.find((q: any) => q.questionId === qId);
                            const isText = !q || q.questionType === "text";
                            const opts: string[] = q?.mcqOptions ?? [];
                            return (
                                <div key={i} className="space-y-3 bg-[#F8FAFF] p-6 rounded-[28px] border border-slate-50 hover:border-blue-100 transition-all group">
                                    <div className="flex items-center gap-3">
                                        <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest group-hover:text-[#006BFF] transition-colors">Fragment {i + 1}</span>
                                        <span className="h-px flex-1 bg-slate-100" />
                                    </div>
                                    <p className="text-[11px] font-black text-[#1A1A2E] uppercase tracking-tight leading-relaxed">{q?.questionText ?? `UNKNOWN_FIELD_${qId.slice(0, 8)}`}</p>
                                    {isText ? (
                                        <div className="px-5 py-4 bg-white rounded-2xl text-[11px] font-black text-[#006BFF] uppercase tracking-wider border border-slate-100 shadow-sm">{answerValue}</div>
                                    ) : (
                                        <div className="flex flex-wrap gap-2">
                                            {opts.map((opt, j) => (
                                                <span key={j} className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest border transition-all ${opt === answerValue ? "bg-[#006BFF] text-white border-[#006BFF] shadow-lg shadow-blue-500/20" : "bg-white text-slate-300 border-slate-100"}`}>{opt}</span>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        });
                    })()}
                </div>

                {/* Action buttons */}
                {(viewAnswersReg?.status === "pending" || viewAnswersReg?.status === "assessed") && (
                    <div className="flex gap-4 pt-8 border-t border-slate-50 mt-4">
                        <button
                            onClick={() => { statusM.mutate({ regId: viewAnswersReg!.registrationId, status: "rejected" }); setViewAnswersReg(null); }}
                            disabled={statusM.isPending}
                            className="flex-1 flex items-center justify-center gap-2 h-14 rounded-2xl border border-slate-100 text-slate-400 hover:text-red-500 hover:bg-red-50 hover:border-red-100 text-[10px] font-black uppercase tracking-widest transition-all"
                        >
                            <X className="w-5 h-5 stroke-[3px]" /> Terminate
                        </button>
                        <button
                            onClick={() => { statusM.mutate({ regId: viewAnswersReg!.registrationId, status: "approved" }); setViewAnswersReg(null); }}
                            disabled={statusM.isPending}
                            className="flex-[2] flex items-center justify-center gap-2 h-14 rounded-2xl bg-[#006BFF] hover:bg-[#1A1A2E] text-white text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-blue-500/20"
                        >
                            <Check className="w-5 h-5 stroke-[3px]" /> Authorize Node
                        </button>
                    </div>
                )}
                {(viewAnswersReg?.status === "approved" || viewAnswersReg?.status === "rejected") && (
                    <div className="pt-8 border-t border-slate-50 mt-4 text-center">
                        <div className={`inline-flex items-center gap-3 px-6 py-3 rounded-full text-[10px] font-black uppercase tracking-[0.2em] ${viewAnswersReg.status === "approved" ? "bg-blue-50 text-[#006BFF] border border-blue-100" : "bg-slate-50 text-slate-400 border border-slate-100"}`}>
                            {viewAnswersReg.status === "approved" ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                            {viewAnswersReg.status === "approved" ? "AUTHORIZED SIGNAL" : "SIGNAL TERMINATED"}
                        </div>
                    </div>
                )}
            </DialogContent>
        </Dialog>

        {/* ── CUSTOM PROTOCOL MODAL ── */}
        <Dialog open={isCustomApprovalModalOpen} onOpenChange={setIsCustomApprovalModalOpen}>
            <DialogContent className="max-w-3xl w-full bg-white border-0 rounded-[44px] shadow-2xl p-12">
                <DialogHeader className="mb-10">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-14 h-14 rounded-2xl bg-blue-50 flex items-center justify-center shadow-inner"><Sparkles className="w-6 h-6 text-[#006BFF]" /></div>
                        <div>
                            <p className="text-[10px] font-black uppercase tracking-[0.4em] text-[#006BFF] mb-1">Custom Protocol Manifest</p>
                            <DialogTitle className="text-3xl font-black text-[#1A1A2E] uppercase tracking-tighter">
                                Compose Uplink Details
                            </DialogTitle>
                        </div>
                    </div>
                    <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest leading-relaxed">
                        Authorizing node <strong>{customApprovalReg?.fullName}</strong>. Manual modulation of authorization parameters required below.
                    </p>
                </DialogHeader>

                <div className="space-y-6 mb-10">
                    <div className="space-y-2.5">
                        <div className="flex items-center justify-between ml-1">
                            <Label className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Transmission Payload (HTML Logic Enabled)</Label>
                            <span className="text-[9px] font-black text-[#006BFF] uppercase tracking-widest opacity-50">UTF-8 Encoding Active</span>
                        </div>
                        <Textarea 
                            value={customEmailContent}
                            onChange={(e) => setCustomEmailContent(e.target.value)}
                            className="min-h-[350px] font-mono text-[10px] leading-relaxed border-slate-100 bg-[#F8FAFF] rounded-[32px] p-8 focus:border-[#006BFF] focus:ring-[#006BFF]/10 text-[#1A1A2E] shadow-inner transition-all custom-scrollbar"
                            placeholder="INITIALIZE TRANSMISSION…"
                        />
                    </div>
                </div>

                <div className="flex gap-4">
                    <Button 
                        variant="outline" 
                        onClick={() => setIsCustomApprovalModalOpen(false)}
                        className="flex-1 h-16 rounded-2xl border-slate-100 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:bg-[#F8FAFF] transition-all"
                    >
                        Abort Broadcast
                    </Button>
                    <Button 
                        onClick={() => {
                            statusM.mutate({ regId: customApprovalReg!.registrationId, status: "approved", customEmail: customEmailContent });
                        }}
                        disabled={statusM.isPending}
                        className="flex-[2] h-16 rounded-2xl bg-[#006BFF] hover:bg-[#1A1A2E] text-white text-[10px] font-black uppercase tracking-widest transition-all shadow-2xl shadow-blue-500/30"
                    >
                        {statusM.isPending ? "Broadcasting…" : "🚀 Execute Authorization"}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
        </>
    );
}
