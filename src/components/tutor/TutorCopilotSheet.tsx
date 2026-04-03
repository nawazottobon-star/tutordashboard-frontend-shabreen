import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Sparkles, MessageSquare, Loader2 } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useTutorDashboard } from "@/contexts/TutorDashboardContext";

type TutorAssistantMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
};

const QUICK_PROMPTS = [
  "Which learners are inactive this week?",
  "Summarize course completion by module",
  "Show engagement trends for my classes",
];

type TutorCopilotSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export default function TutorCopilotSheet({ open, onOpenChange }: TutorCopilotSheetProps) {
  const { selectedCourseId, selectedCohortId, headers } = useTutorDashboard();
  const { toast } = useToast();
  const [assistantMessages, setAssistantMessages] = useState<TutorAssistantMessage[]>([]);
  const [assistantInput, setAssistantInput] = useState("");
  const [assistantLoading, setAssistantLoading] = useState(false);
  const assistantChatRef = useRef<HTMLDivElement>(null);
  const lastMessageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAssistantMessages([]);
  }, [selectedCourseId]);

  const scrollAssistantToBottom = () => {
    if (assistantChatRef.current) {
      assistantChatRef.current.scrollTo({
        top: assistantChatRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  };

  const scrollAssistantToLastMessage = () => {
    if (lastMessageRef.current) {
      lastMessageRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const performAssistantQuery = async (question: string) => {
    if (!selectedCourseId || !question.trim()) {
      return;
    }

    if (!headers) {
      toast({ variant: "destructive", title: "Session missing", description: "Please sign in again." });
      return;
    }

    const trimmedQuestion = question.trim();
    const userMessage: TutorAssistantMessage = {
      id: `${Date.now()}-${Math.random()}`,
      role: "user",
      content: trimmedQuestion,
      timestamp: new Date().toISOString(),
    };

    setAssistantMessages((prev) => [...prev, userMessage]);
    setAssistantInput("");
    setAssistantLoading(true);
    setTimeout(scrollAssistantToBottom, 100);

    try {
      const history = assistantMessages.slice(-10).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const response = await apiRequest(
        "POST",
        "/api/tutors/assistant/query",
        {
          courseId: selectedCourseId,
          cohortId: selectedCohortId,
          question: trimmedQuestion,
          history,
        },
        { headers }
      );
      const payload = await response.json();
      const assistantMessage: TutorAssistantMessage = {
        id: `${Date.now()}-${Math.random()}`,
        role: "assistant",
        content: payload?.answer ?? "No response available.",
        timestamp: new Date().toISOString(),
      };
      setAssistantMessages((prev) => [...prev, assistantMessage]);
      setTimeout(scrollAssistantToLastMessage, 100);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Assistant unavailable",
        description: error?.message ?? "Unable to fetch response",
      });
    } finally {
      setAssistantLoading(false);
    }
  };

  const handleAssistantSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await performAssistantQuery(assistantInput);
  };

  useEffect(() => {
    if (!open) {
      return;
    }
    setTimeout(scrollAssistantToBottom, 50);
  }, [open]);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-[400px] md:max-w-[450px] p-0 border-l border-slate-200 bg-white flex flex-col">
        <SheetHeader className="p-6 border-b border-slate-200">
          <div className="flex items-center gap-2 text-[#006BFF] mb-1">
            <Sparkles className="w-4 h-4" />
            <p className="text-[10px] uppercase tracking-[0.3em] font-bold">AI Copilot</p>
          </div>
          <SheetTitle className="text-xl font-bold text-slate-900">Classroom Analyst</SheetTitle>
        </SheetHeader>

        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200">
          <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold mb-3">Quick Suggestions</p>
          <div className="flex flex-col gap-2">
            {QUICK_PROMPTS.map((prompt, i) => (
              <button
                key={i}
                onClick={() => performAssistantQuery(prompt)}
                className="text-left text-sm p-3 rounded-xl border-2 border-blue-100 bg-white hover:border-blue-500 hover:bg-blue-50/50 transition-all text-slate-700 hover:text-blue-700 font-medium shadow-sm"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        <div ref={assistantChatRef} className="flex-1 overflow-y-auto p-6 space-y-4">
          {assistantMessages.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-4 opacity-60">
              <div className="p-4 rounded-full bg-slate-100">
                <MessageSquare className="w-8 h-8 text-slate-400" />
              </div>
              <p className="text-sm text-slate-500 max-w-[200px]">
                Ask about enrollments, stuck learners, or classroom engagement.
              </p>
            </div>
          ) : (
            assistantMessages.map((message, idx) => (
              <div
                key={message.id}
                ref={idx === assistantMessages.length - 1 ? lastMessageRef : null}
                className={`flex flex-col ${message.role === "assistant" ? "items-start" : "items-end"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${message.role === "assistant"
                    ? "bg-slate-100 text-slate-900 rounded-tl-none"
                    : "bg-[#006BFF] text-white rounded-tr-none shadow-md shadow-blue-600/20"
                    }`}
                >
                  <p className="text-[9px] uppercase tracking-wider opacity-60 font-bold mb-1">
                    {message.role === "assistant" ? "Copilot" : "You"}
                  </p>
                  <div className="leading-relaxed assistant-markdown">
                    {message.role === "assistant" ? (
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {message.content}
                      </ReactMarkdown>
                    ) : (
                      message.content
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
          {assistantLoading && (
            <div className="flex items-start">
              <div className="bg-slate-100 text-slate-900 rounded-2xl rounded-tl-none px-4 py-3 text-sm flex items-center gap-2">
                <Loader2 className="w-3 h-3 animate-spin opacity-60" />
                <span className="text-xs font-medium opacity-60">Analysing classroom data...</span>
              </div>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-[#EDF2F7] bg-white">
          <form onSubmit={handleAssistantSubmit} className="flex flex-row flex-nowrap items-center gap-2">
            <Input
              value={assistantInput}
              onChange={(event) => setAssistantInput(event.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  handleAssistantSubmit(e as any);
                }
              }}
              placeholder="Ask about learners..."
              disabled={!selectedCourseId}
              className="flex-1 border-[#E2E8F0] focus:border-[#2D3748] bg-white text-[#1A202C] placeholder:text-[#A0AEC0] rounded-xl h-11"
            />
            <Button
              type="submit"
              disabled={!selectedCourseId || assistantLoading || !assistantInput.trim()}
              className="bg-[#006BFF] text-white hover:bg-[#0052CC] shadow-lg shadow-blue-500/20 rounded-xl px-6 h-11 shrink-0 font-black tracking-wide whitespace-nowrap transition-all active:scale-95"
            >
              {assistantLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : "ASK"}
            </Button>
          </form>
        </div>
      </SheetContent>
    </Sheet>
  );
}
