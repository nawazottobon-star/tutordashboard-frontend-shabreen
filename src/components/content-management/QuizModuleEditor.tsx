import { useState } from "react";
import { Button } from "@/components/ui/button";
import { QuizQuestion } from "./types";
import { cn } from "@/lib/utils";
import { X, Check, Trash2, Plus, PlusCircle, RotateCcw, Sparkles } from "lucide-react";

export function QuizModuleEditor({ data, onUpdate, viewMode = "edit" }: { data: { questions: QuizQuestion[] }; onUpdate: (data: { questions: QuizQuestion[] }) => void, viewMode?: "edit" | "preview" }) {
  const isEdit = viewMode === "edit";
  const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>({});
  const [showResults, setShowResults] = useState(false);

  const addQuestion = () => {
    if (!isEdit) return;
    const newQuestion: QuizQuestion = {
      id: `q-${Date.now()}`,
      text: "",
      options: [{ id: `o-${Date.now()}`, text: "", isCorrect: false }]
    };
    onUpdate({ questions: [...data.questions, newQuestion] });
  };

  const removeQuestion = (id: string) => {
    if (!isEdit) return;
    onUpdate({ questions: data.questions.filter(q => q.id !== id) });
  };

  const updateQuestionText = (id: string, text: string) => {
    if (!isEdit) return;
    onUpdate({ questions: data.questions.map(q => q.id === id ? { ...q, text } : q) });
  };

  const addOption = (qId: string) => {
    if (!isEdit) return;
    onUpdate({
      questions: data.questions.map(q => q.id === qId ? {
        ...q,
        options: [...q.options, { id: `o-${Date.now()}`, text: "", isCorrect: false }]
      } : q)
    });
  };

  const removeOption = (qId: string, oId: string) => {
    if (!isEdit) return;
    onUpdate({
      questions: data.questions.map(q => q.id === qId ? {
        ...q,
        options: q.options.filter(o => o.id !== oId)
      } : q)
    });
  };

  const updateOptionText = (qId: string, oId: string, text: string) => {
    if (!isEdit) return;
    onUpdate({
      questions: data.questions.map(q => q.id === qId ? {
        ...q,
        options: q.options.map(o => o.id === oId ? { ...o, text } : o)
      } : q)
    });
  };

  const setCorrectAnswer = (qId: string, oId: string) => {
    if (!isEdit) return;
    onUpdate({
      questions: data.questions.map(q => q.id === qId ? {
        ...q,
        options: q.options.map(o => ({ ...o, isCorrect: o.id === oId }))
      } : q)
    });
  };

  const handleOptionSelect = (qId: string, oId: string) => {
    if (isEdit) {
      setCorrectAnswer(qId, oId);
    } else {
      if (showResults) return;
      setSelectedOptions(prev => ({ ...prev, [qId]: oId }));
    }
  };

  const score = data.questions.reduce((acc, q) => {
    const selectedOid = selectedOptions[q.id];
    const correctOption = q.options.find(o => o.isCorrect);
    return acc + (selectedOid === correctOption?.id ? 1 : 0);
  }, 0);

  if (!isEdit) {
    return (
      <div className="max-w-4xl mx-auto space-y-16 py-12 px-6">
        {data.questions.map((q, qIdx) => (
          <div key={q.id} className="group/quiz relative bg-white border-2 border-[#e8e1d8] hover:border-[#bf2f1f]/30 p-10 sm:p-14 rounded-[3rem] shadow-[0_20px_60px_rgba(0,0,0,0.05)] transition-all">
            <div className="space-y-10">
              <div className="flex items-start gap-8">
                <div className="w-14 h-14 rounded-2xl bg-[#bf2f1f]/5 text-[#bf2f1f] border-2 border-[#bf2f1f]/10 flex items-center justify-center text-xl font-black shrink-0 shadow-sm">
                  {qIdx + 1}
                </div>
                <div className="flex-1 space-y-4">
                  <span className="text-[11px] font-black uppercase tracking-[0.3em] text-[#bf2f1f]">Assessment Question</span>
                  <h3 className="text-3xl font-black text-[#000000] tracking-tight leading-tight">{q.text || "Untitled Question"}</h3>
                </div>
              </div>

              <div className="grid gap-4 pl-0 sm:pl-20">
                {q.options.map((option, oIdx) => {
                  const isSelected = selectedOptions[q.id] === option.id;
                  const isCorrect = option.isCorrect;
                  const showAsCorrect = showResults && isCorrect;
                  const showAsWrong = showResults && isSelected && !isCorrect;

                  return (
                    <div 
                      key={option.id} 
                      onClick={() => handleOptionSelect(q.id, option.id)}
                      className={cn(
                        "group/opt flex items-center gap-6 p-6 rounded-2xl border-2 transition-all cursor-pointer relative overflow-hidden",
                        isSelected && !showResults ? "border-[#bf2f1f] bg-[#bf2f1f]/5 shadow-xl shadow-[#bf2f1f]/5" : "border-[#e8e1d8] bg-white hover:border-[#bf2f1f]/20",
                        showAsCorrect && "border-emerald-500 bg-emerald-50 shadow-xl shadow-emerald-500/10",
                        showAsWrong && "border-red-500 bg-red-50 shadow-xl shadow-red-500/10"
                      )}
                    >
                      <div 
                        className={cn(
                          "w-8 h-8 rounded-xl flex items-center justify-center transition-all border-2 shrink-0",
                          showAsCorrect ? "bg-emerald-500 border-emerald-500 text-white" : 
                          showAsWrong ? "bg-red-500 border-red-500 text-white" :
                          isSelected ? "bg-[#bf2f1f] border-[#bf2f1f] text-white shadow-lg shadow-[#bf2f1f]/20" :
                          "border-[#e8e1d8]"
                        )}
                      >
                        {(showAsCorrect || (isSelected && !showResults)) && <Check className="w-5 h-5 stroke-[3]" />}
                        {showAsWrong && <X className="w-5 h-5 stroke-[3]" />}
                      </div>
                      
                      <p className={cn(
                        "flex-1 text-lg font-bold transition-colors leading-relaxed",
                        showAsCorrect ? "text-emerald-700" : showAsWrong ? "text-red-700" : "text-[#000000]"
                      )}>
                        {option.text || `Option ${oIdx + 1}`}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ))}

        <div className="flex flex-col items-center gap-8 py-14 bg-white rounded-[4rem] border-2 border-[#e8e1d8] shadow-[0_30px_90px_rgba(0,0,0,0.06)] px-12">
          {!showResults ? (
            <div className="text-center space-y-8">
               <div className="space-y-2">
                 <span className="text-[12px] font-black uppercase tracking-[0.4em] text-[#bf2f1f]/60">Ready to Submit?</span>
                 <p className="text-[#000000]/40 font-medium italic">Make sure you have answered all questions before checking results.</p>
               </div>
               <Button 
                onClick={() => setShowResults(true)}
                disabled={Object.keys(selectedOptions).length < data.questions.length}
                className="px-16 h-20 rounded-2xl bg-[#bf2f1f] hover:bg-[#a62619] text-white font-black text-xl uppercase tracking-widest shadow-2xl shadow-[#bf2f1f]/30 disabled:opacity-30 transition-all hover:scale-105"
              >
                <Sparkles className="w-6 h-6 mr-4" />
                Finalize & Score
              </Button>
            </div>
          ) : (
            <div className="text-center space-y-10">
              <div className="space-y-2">
                <span className="text-[12px] font-black uppercase tracking-[0.4em] text-[#bf2f1f]">Performance Summary</span>
                <div className="text-8xl font-black text-[#000000] tracking-tighter tabular-nums drop-shadow-sm">
                  {Math.round((score / data.questions.length) * 100)}%
                </div>
                <div className="text-xl font-bold text-[#000000]/60">
                   You got {score} out of {data.questions.length} correct
                </div>
              </div>
              <Button 
                variant="outline"
                onClick={() => { setShowResults(false); setSelectedOptions({}); }}
                className="rounded-2xl border-[#e8e1d8] hover:bg-[#bf2f1f]/5 hover:text-[#bf2f1f] hover:border-[#bf2f1f]/30 px-12 h-16 font-black uppercase tracking-widest transition-all"
              >
                <RotateCcw className="w-5 h-5 mr-3" />
                Retake Assessment
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      {data.questions.map((q, qIdx) => (
        <div key={q.id} className="group/quiz relative bg-[#FFF5EC]/30 p-8 rounded-[2rem] border border-[#1E3A47]/5 hover:border-purple-200 transition-all">
          {isEdit && (
            <button 
              onClick={() => removeQuestion(q.id)}
              className="absolute -right-3 -top-3 w-8 h-8 rounded-full bg-white border border-[#1E3A47]/10 flex items-center justify-center text-[#1E3A47]/20 hover:text-red-500 shadow-sm opacity-0 group-hover/quiz:opacity-100 transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          <div className="space-y-6">
            <div className="flex items-start gap-4">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center font-black shrink-0">
                {qIdx + 1}
              </div>
              <div className="flex-1 space-y-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-purple-400">Question</span>
                <textarea 
                  value={q.text}
                  onChange={(e) => updateQuestionText(q.id, e.target.value)}
                  placeholder="Enter your question here..."
                  className="w-full text-xl font-black text-[#1E3A47] bg-transparent border-none focus:ring-0 p-0 resize-none placeholder:text-[#1E3A47]/10"
                  rows={2}
                />
              </div>
            </div>

            <div className="space-y-3 pl-14">
              <span className="text-[10px] font-black uppercase tracking-widest text-[#1E3A47]/30">Options</span>
              <div className="grid gap-3">
                {q.options.map((option, oIdx) => {
                  const isCorrect = option.isCorrect;

                  return (
                    <div 
                      key={option.id} 
                      onClick={() => handleOptionSelect(q.id, option.id)}
                      className={cn(
                        "group/opt flex items-center gap-4 bg-white p-3 pr-4 rounded-xl border transition-all cursor-pointer",
                        isCorrect ? "border-emerald-500 bg-emerald-50 shadow-lg shadow-emerald-500/5" : "border-[#1E3A47]/5"
                      )}
                    >
                      <div 
                        className={cn(
                          "w-6 h-6 rounded-lg flex items-center justify-center transition-all border-2",
                          isCorrect ? "bg-emerald-500 border-emerald-500 text-white shadow-lg shadow-emerald-500/20" : "border-[#1E3A47]/10"
                        )}
                      >
                        {isCorrect && <Check className="w-4 h-4" />}
                      </div>
                      
                      <input 
                        value={option.text}
                        onChange={(e) => updateOptionText(q.id, option.id, e.target.value)}
                        placeholder={`Option ${oIdx + 1}`}
                        className="flex-1 text-sm font-bold text-[#1E3A47] bg-transparent border-none focus:ring-0 p-0 placeholder:text-[#1E3A47]/20"
                      />
                      
                      <button 
                        onClick={(e) => { e.stopPropagation(); removeOption(q.id, option.id); }}
                        className="opacity-0 group-hover/opt:opacity-40 hover:text-red-500 transition-all"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
                <div className="flex justify-start">
                  <Button 
                    variant="ghost" 
                    onClick={() => addOption(q.id)}
                    className="w-fit text-[10px] font-black uppercase tracking-widest text-purple-500 hover:text-purple-600 hover:bg-purple-50 px-4 h-8 rounded-lg"
                  >
                    <Plus className="w-3 h-3 mr-2" />
                    Add Option
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}

      <Button 
        onClick={addQuestion}
        className="w-full h-20 rounded-[2rem] border-2 border-dashed border-purple-200 bg-purple-50/30 text-purple-500 hover:bg-purple-50 hover:border-purple-300 transition-all group"
      >
        <div className="flex flex-col items-center gap-1">
          <PlusCircle className="w-6 h-6 mb-1 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-black uppercase tracking-widest">Add New Assessment Question</span>
        </div>
      </Button>
    </div>
  );
}
