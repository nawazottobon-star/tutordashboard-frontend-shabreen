import { useState, useMemo, useRef } from "react";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { readStoredSession } from "@/utils/session";
import { API_BASE_URL } from "@/lib/api";
import {
    Trash2, Plus, Minus, ChevronLeft, HelpCircle,
    Calendar as CalendarIcon, Video, Users, Zap,
    BookOpen, Settings2,
} from "lucide-react";

interface Question {
    id: string;
    number: number;
    text: string;
    type: "mcq" | "text";
    options: string[] | null;
}
interface Course { courseId: string; title: string; }

export default function WorkshopCreatePage() {
    const [, setLocation] = useLocation();
    const { toast } = useToast();
    const session = readStoredSession();
    const [questions, setQuestions] = useState<Question[]>([]);
    const [seatCount, setSeatCount] = useState<number | "">("");

    const headers = useMemo(() => {
        if (!session?.accessToken) return undefined;
        return { Authorization: `Bearer ${session.accessToken}`, "Content-Type": "application/json" };
    }, [session?.accessToken]);

    const { data: coursesResponse } = useQuery<{ courses: Course[] }>({
        queryKey: ["tutor-courses"],
        queryFn: async () => {
            const res = await fetch(`${API_BASE_URL}/api/tutors/me/courses`, { headers });
            if (!res.ok) throw new Error("failed");
            return res.json();
        },
        enabled: !!headers,
    });
    const courses = coursesResponse?.courses ?? [];

    const { register, handleSubmit, setValue } = useForm({
        defaultValues: { title: "", topic: "", description: "", googleMeetLink: "", maxSeats: "", scheduledAt: "", courseId: "" },
    });

    const createM = useMutation({
        mutationFn: async (data: any) => {
            const res = await fetch(`${API_BASE_URL}/api/workshops`, { method: "POST", headers, body: JSON.stringify(data) });
            if (!res.ok) throw new Error("failed");
            return res.json();
        },
    });
    const saveQsM = useMutation({
        mutationFn: async ({ workshopId, questions }: { workshopId: string; questions: any[] }) => {
            const res = await fetch(`${API_BASE_URL}/api/workshops/${workshopId}/questions`, { method: "POST", headers, body: JSON.stringify({ questions }) });
            if (!res.ok) throw new Error("failed");
            return res.json();
        },
    });

    const onSubmit = async (data: any) => {
        if (questions.length === 0) {
            toast({ title: "Questions required", description: "Add at least one registration question.", variant: "destructive" });
            return;
        }
        try {
            const { workshopId } = await createM.mutateAsync({
                ...data,
                maxSeats: seatCount !== "" ? String(seatCount) : undefined,
            });
            await saveQsM.mutateAsync({ workshopId, questions });
            toast({ title: "Workshop Created! 🚀", description: "Your workshop is live for registrations." });
            setLocation("/tutors");
        } catch (e) {
            toast({ title: "Error", description: `Something went wrong: ${e}`, variant: "destructive" });
        }
    };

    const addQ = () => setQuestions(p => [...p, { id: Math.random().toString(36).substr(2, 9), number: p.length + 1, text: "", type: "text", options: null }]);
    const removeQ = (id: string) => setQuestions(p => p.filter(q => q.id !== id).map((q, i) => ({ ...q, number: i + 1 })));
    const updateQ = (id: string, field: keyof Question, value: any) => setQuestions(p => p.map(q => q.id === id ? { ...q, [field]: value } : q));

    const isPending = createM.isPending || saveQsM.isPending;

    return (
        <div className="h-screen flex flex-col bg-[#F8FAFF] overflow-hidden" style={{ fontFamily: "'Inter', system-ui, sans-serif" }}>

            {/* ── TOP NAV ── */}
            <nav className="shrink-0 h-16 bg-white border-b border-slate-100 flex items-center justify-between px-10 z-10 shadow-sm">
                <button onClick={() => setLocation("/tutors")}
                    className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-[#006BFF] transition-all group p-0">
                    <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                    Command Center
                </button>

                {/* center title */}
                <div className="absolute left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none">
                    <p className="text-sm font-black text-[#1A1A2E] tracking-tighter uppercase leading-none">Workshop Architect</p>
                    <p className="text-[9px] text-[#006BFF] font-black uppercase tracking-[0.2em] mt-1">Manifest New Signal</p>
                </div>

                <button form="wf" type="submit" disabled={isPending}
                    className="flex items-center gap-2.5 h-10 px-6 rounded-xl bg-[#006BFF] hover:bg-[#1A1A2E] active:scale-95 disabled:opacity-50 text-white text-[10px] font-black uppercase tracking-widest transition-all shadow-lg shadow-blue-500/20">
                    <Zap className="w-3.5 h-3.5 fill-current" />
                    {isPending ? "Manifesting…" : "Launch Signal"}
                </button>
            </nav>

            {/* ── MAIN BODY ── */}
            <form id="wf" onSubmit={handleSubmit(onSubmit)} className="flex-1 flex overflow-hidden">

                {/* ══ LEFT — Details + Logistics ══ */}
                <div className="flex-1 overflow-y-auto bg-[#F8FAFF]">
                    <div className="max-w-2xl mx-auto px-10 py-12 space-y-12">

                        {/* ─ Section A: Workshop Details ─ */}
                        <section className="space-y-6">
                            <SectionHeader
                                icon={<BookOpen className="w-4 h-4 text-[#006BFF]" />}
                                label="Signal Parameters"
                                sub="Core metadata for this session"
                            />
                            <div className="grid grid-cols-2 gap-4">
                                <Field label="Course Label" required>
                                    <input {...register("title", { required: true })}
                                        placeholder="e.g. ADVANCED NEURAL MAPPING"
                                        className="w-inp" />
                                </Field>
                                <Field label="Parent Course" required>
                                    <Select onValueChange={v => setValue("courseId", v)} required>
                                        <SelectTrigger className="w-inp h-12 border-slate-100 focus:ring-[#006BFF] focus:border-[#006BFF] text-sm font-black text-[#1A1A2E] bg-white rounded-2xl shadow-sm uppercase tracking-tight">
                                            <SelectValue placeholder="Link to anchor" />
                                        </SelectTrigger>
                                        <SelectContent className="rounded-2xl border-slate-100 shadow-xl overflow-hidden">
                                            {courses.map(c => (
                                                <SelectItem key={c.courseId} value={c.courseId} className="rounded-xl text-xs font-black py-3 uppercase tracking-widest">{c.title}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </Field>
                            </div>
                            <Field label="Key Topic Cluster" required>
                                <input {...register("topic", { required: true })}
                                    placeholder="e.g. SCALABILITY, DISTRIBUTED SYSTEMS"
                                    className="w-inp" />
                            </Field>
                            <Field label="Operational Intent / Description" required>
                                <textarea {...register("description", { required: true })} rows={3}
                                    placeholder="Define the value manifest for participants..."
                                    className="w-inp resize-none py-4 h-32" />
                            </Field>
                        </section>

                        {/* Divider */}
                        <div className="flex items-center gap-4">
                            <div className="flex-1 h-px bg-slate-200" />
                            <span className="text-[9px] font-black uppercase tracking-[0.4em] text-slate-300">Logistic Protocol</span>
                            <div className="flex-1 h-px bg-slate-200" />
                        </div>

                        {/* ─ Section B: Logistics ─ */}
                        <section className="space-y-6">
                            <SectionHeader
                                icon={<Settings2 className="w-4 h-4 text-[#006BFF]" />}
                                label="Operational Logistics"
                                sub="Execution timing and connectivity"
                            />
                            <div className="grid grid-cols-2 gap-4">
                                <Field label="Virtual Node / GMeet" required>
                                    <label className="relative block cursor-text">
                                        <Video className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#006BFF] pointer-events-none z-10" />
                                        <input {...register("googleMeetLink", { required: true })}
                                            placeholder="https://meet.google.com/…"
                                            className="w-inp pl-12" />
                                    </label>
                                </Field>
                                <Field label="Sequence Time" required>
                                    <DateTimeField registerProps={register("scheduledAt", { required: true })} />
                                </Field>
                            </div>
                            <div className="max-w-[280px]">
                                <Field label="Capacity / Max Seats" hint="optional">
                                    <div className="relative">
                                        <Users className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#006BFF] pointer-events-none z-10" />
                                        <input type="number"
                                            {...register("maxSeats")}
                                            placeholder="50 UNITS"
                                            className="w-inp pl-12 no-spin font-black uppercase tracking-widest" />
                                    </div>
                                </Field>
                            </div>
                        </section>
                    </div>
                </div>

                {/* Vertical divider */}
                <div className="w-px bg-slate-100 shrink-0" />

                {/* ══ RIGHT — Registration Questions ══ */}
                <div className="w-[380px] shrink-0 bg-white border-l border-slate-100 flex flex-col shadow-2xl">
                    {/* Panel header */}
                    <div className="shrink-0 flex items-center justify-between px-8 py-6 bg-white border-b border-slate-100">
                        <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-xl bg-blue-50 flex items-center justify-center">
                                <HelpCircle className="w-5 h-5 text-[#006BFF]" />
                            </div>
                            <div>
                                <p className="text-xs font-black text-[#1A1A2E] uppercase tracking-tight">Signal Filters</p>
                                <p className="text-[9px] text-[#006BFF] font-black uppercase tracking-widest">Registration Questions</p>
                            </div>
                        </div>
                        <button type="button" onClick={addQ}
                            className="flex items-center gap-1.5 h-8 px-4 rounded-xl bg-blue-50 hover:bg-[#006BFF] text-[#006BFF] hover:text-white text-[9px] font-black uppercase tracking-widest transition-all">
                            <Plus className="w-3.5 h-3.5" /> ADD
                        </button>
                    </div>

                    {/* Questions list */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
                        {questions.length === 0 ? (
                            <div className="h-full flex flex-col items-center justify-center gap-6 text-center px-8">
                                <div className="w-16 h-16 rounded-[24px] bg-blue-50/50 flex items-center justify-center shadow-sm border border-blue-100/50">
                                    <HelpCircle className="w-8 h-8 text-[#006BFF] opacity-40" />
                                </div>
                                <div className="space-y-2">
                                    <p className="text-[10px] font-black text-[#1A1A2E] uppercase tracking-widest">No Active Filters</p>
                                    <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest leading-relaxed">
                                        Primary signal filters are empty. <br/>Add criteria to scan applicants.
                                    </p>
                                </div>
                                <button type="button" onClick={addQ}
                                    className="flex items-center gap-2 h-10 px-6 rounded-2xl bg-[#006BFF] text-white text-[9px] font-black uppercase tracking-widest hover:bg-[#1A1A2E] transition-all shadow-lg shadow-blue-500/20">
                                    <Plus className="w-4 h-4" /> Initialize Filter
                                </button>
                            </div>
                        ) : (
                            <>
                                {questions.map((q, idx) => (
                                    <div key={q.id}
                                        className="bg-white rounded-2xl border border-slate-100 p-4 space-y-3 group hover:border-[#006BFF]/30 hover:shadow-xl hover:shadow-blue-500/5 transition-all">
                                        <div className="flex items-center gap-3">
                                            <span className="w-7 h-7 rounded-lg bg-blue-50 text-[#006BFF] text-[10px] font-black flex items-center justify-center shrink-0 shadow-sm border border-blue-100/50">
                                                {q.number}
                                            </span>
                                            <input
                                                value={q.text}
                                                onChange={e => updateQ(q.id, "text", e.target.value)}
                                                placeholder={`FILTER CRITERIA ${idx + 1}…`}
                                                className="flex-1 h-9 px-3 rounded-xl border border-slate-50 bg-slate-50 text-[10px] font-black text-[#1A1A2E] uppercase tracking-tight placeholder:text-slate-300 outline-none focus:bg-white focus:border-[#006BFF]/30 focus:ring-4 focus:ring-blue-500/5 transition-all"
                                            />
                                            <button type="button" onClick={() => removeQ(q.id)}
                                                className="w-8 h-8 rounded-xl text-slate-200 hover:text-red-500 hover:bg-red-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                        <div className="flex items-center gap-3 pl-10">
                                            <Select value={q.type} onValueChange={(val: any) => updateQ(q.id, "type", val)}>
                                                <SelectTrigger className="w-36 h-8 rounded-xl border border-slate-50 bg-slate-50 text-[9px] font-black uppercase tracking-widest text-slate-400 px-3 focus:ring-0 focus:ring-offset-0 transition-all hover:bg-white hover:border-[#006BFF]/20">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent className="rounded-2xl border-slate-100 shadow-xl">
                                                    <SelectItem value="text" className="rounded-xl text-[9px] font-black uppercase tracking-widest py-3">Alpha Input</SelectItem>
                                                    <SelectItem value="mcq" className="rounded-xl text-[9px] font-black uppercase tracking-widest py-3">Boolean / MCQ</SelectItem>
                                                </SelectContent>
                                            </Select>
                                            {q.type === "mcq" && (
                                                <input placeholder="YES, NO, MAYBE…"
                                                    className="flex-1 h-8 px-3 rounded-xl border border-slate-50 bg-slate-50 text-[9px] font-black text-[#1A1A2E] uppercase tracking-widest placeholder:text-slate-300 outline-none focus:bg-white focus:border-[#006BFF]/30 transition-all"
                                                    onChange={e => updateQ(q.id, "options", e.target.value.split(",").map(s => s.trim()))}
                                                />
                                            )}
                                        </div>
                                    </div>
                                ))}
                                <button type="button" onClick={addQ}
                                    className="w-full flex items-center justify-center gap-1.5 h-10 rounded-2xl border-2 border-dashed border-slate-100 hover:border-[#006BFF]/30 text-[9px] font-black text-slate-300 hover:text-[#006BFF] uppercase tracking-widest transition-all">
                                    <Plus className="w-3.5 h-3.5" /> Add another filter node
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </form>

            <style>{`
                .w-inp {
                    display: block;
                    width: 100%;
                    height: 3rem;
                    padding: 0 1.25rem;
                    border-radius: 1rem;
                    border: 1px solid #f1f5f9;
                    background: #fff;
                    font-size: 0.8125rem;
                    font-weight: 900;
                    text-transform: uppercase;
                    letter-spacing: -0.01em;
                    color: #1A1A2E;
                    outline: none;
                    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
                    box-shadow: 0 1px 2px rgba(0,0,0,0.02);
                }
                .w-inp::placeholder { color: #cbd5e1; font-weight: 700; text-transform: uppercase; letter-spacing: 0.1em; font-size: 10px; }
                .w-inp:focus { border-color: #006BFF; box-shadow: 0 0 0 4px rgba(0,107,255,0.08); background: #fff; }
                .w-inp::-webkit-calendar-picker-indicator { opacity: 0.5; cursor: pointer; filter: invert(34%) sepia(87%) saturate(5432%) hue-rotate(205deg) brightness(101%) contrast(106%); }
                .no-spin::-webkit-inner-spin-button, .no-spin::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
                .no-spin { -moz-appearance: textfield; }
                
                textarea.w-inp { height: auto; min-height: 100px; padding-top: 1rem; padding-bottom: 1rem; text-transform: none; font-weight: 600; letter-spacing: 0; }
            `}</style>
        </div>
    );
}

function SectionHeader({ icon, label, sub }: { icon: React.ReactNode; label: string; sub: string }) {
    return (
        <div className="flex items-center gap-3.5 mb-1">
            <div className="w-10 h-10 rounded-2xl bg-blue-50 flex items-center justify-center shrink-0 shadow-sm border border-blue-100/50">
                {icon}
            </div>
            <div>
                <p className="text-sm font-black text-[#1A1A2E] uppercase tracking-tighter leading-tight">{label}</p>
                <p className="text-[10px] text-[#006BFF] font-black uppercase tracking-widest mt-0.5 opacity-80">{sub}</p>
            </div>
        </div>
    );
}

function Field({ label, required, hint, children }: { label: string; required?: boolean; hint?: string; children: React.ReactNode }) {
    return (
        <div className="space-y-2">
            <label className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">
                {label}
                {required && <span className="text-[#006BFF] text-[10px]">*</span>}
                {hint && <span className="ml-0.5 normal-case font-black text-slate-300 opacity-60">[{hint}]</span>}
            </label>
            {children}
        </div>
    );
}

function DateTimeField({ registerProps }: { registerProps: any }) {
    const inputRef = useRef<HTMLInputElement>(null);
    const { ref: hookRef, ...rest } = registerProps;

    const openPicker = () => {
        if (inputRef.current) {
            inputRef.current.focus();
            try { (inputRef.current as any).showPicker?.(); } catch { /* unsupported browser */ }
        }
    };

    return (
        <div className="relative cursor-pointer" onClick={openPicker}>
            <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400 pointer-events-none z-10" />
            <input
                type="datetime-local"
                {...rest}
                ref={(e) => { hookRef(e); (inputRef as any).current = e; }}
                className="w-inp cursor-pointer"
                style={{ paddingLeft: '2.25rem' }}
            />
        </div>
    );
}
