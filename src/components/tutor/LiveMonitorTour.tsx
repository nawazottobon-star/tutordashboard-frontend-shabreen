import { useCallback, useMemo, useState, useEffect } from "react";
import { Joyride, CallBackProps, Step } from "react-joyride";
import { useQueryClient } from "@tanstack/react-query";

interface LiveMonitorTourProps {
  run: boolean;
  onFinish: () => void;
  selectedLearnerId: string | null;
  hasLearners: boolean;
  selectedCohortId: string | null;
}

const CustomTooltip = ({ index, isLastStep, step, backProps, primaryProps, skipProps, tooltipProps }: any) => {
  return (
    <div {...tooltipProps} className="bg-white rounded-3xl p-7 shadow-[0_30px_60px_-15px_rgba(0,0,0,0.3)] border border-slate-100 max-w-sm flex flex-col pointer-events-auto">
      <div className="text-[13px] font-bold text-slate-700 leading-relaxed mb-8 whitespace-pre-wrap">
        {step.content}
      </div>
      <div className="flex items-center justify-between mt-auto">
        {!isLastStep ? (
          <button {...skipProps} className="text-[11px] font-black text-slate-400 hover:text-slate-800 transition-colors uppercase tracking-widest px-2 py-1">
            Skip
          </button>
        ) : <div />}
        <div className="flex items-center gap-3">
          {index > 0 && (
            <button {...backProps} className="text-[11px] font-black text-[#006BFF] hover:text-blue-800 transition-colors uppercase tracking-widest px-2 py-1">
              Back
            </button>
          )}
          {(!step.data || !step.data.hideNextButton) ? (
            <button {...primaryProps} className="bg-gradient-to-r from-[#006BFF] to-[#4F46E5] hover:opacity-90 text-white text-[11px] font-black py-2.5 px-6 rounded-xl transition-all shadow-lg shadow-blue-500/30 uppercase tracking-widest active:scale-95">
              {isLastStep ? 'Finish Tour' : 'Next'}
            </button>
          ) : (
            <div className="bg-slate-100 text-slate-400 text-[10px] font-black py-2.5 px-4 rounded-xl uppercase tracking-widest border border-slate-200 border-dashed">
              Waiting for Selection
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default function LiveMonitorTour({ run, onFinish, selectedLearnerId, hasLearners, selectedCohortId }: LiveMonitorTourProps) {
  const [initialCohortId, setInitialCohortId] = useState<string | null>(selectedCohortId);
  const queryClient = useQueryClient();

  const steps = useMemo<Step[]>(() => {
    // Check if the user physically has more than 1 cohort across any course in the cache
    const cachedCohorts = queryClient.getQueriesData<{ cohorts: any[] }>({ queryKey: ["tutor-cohorts"] });
    const hasMultipleCohorts = cachedCohorts.some(([_, data]) => (data?.cohorts?.length || 0) > 1);

    const isCohortChanged = initialCohortId && initialCohortId !== selectedCohortId;
    const hideCohortNext = hasMultipleCohorts ? !isCohortChanged : false;

    const cohortContent = hasMultipleCohorts
      ? "Click the dropdown right here to explicitly select a different Cohort or Batch. Once changed, the tour will automatically unlock!"
      : "This is where you'll switch between Cohorts when you have multiple assigned. For now, let's keep moving!";

    return [
      {
        target: '#tour-cohort-selector',
        content: cohortContent,
        disableBeacon: true,
        placement: 'left' as const,
        spotlightClicks: true,
        data: { hideNextButton: hideCohortNext },
      },
      {
        target: '#tour-diag-legend',
        content: "The Rules. Open this guide to see the exact math (Σf - mo) and behavioral patterns the AI uses to flag learners.",
        placement: 'bottom' as const,
        spotlightPadding: 4,
        disableBeacon: true,
      },
      {
        target: '#tour-friction-radar',
        content: "The Macro View. Instantly identify class-wide struggle patterns across four behavioral categories.",
        placement: 'bottom' as const,
        disableBeacon: true,
      },
    {
      target: '#tour-triage-feed',
      content: !selectedLearnerId && hasLearners
        ? "Your Triage Feed. 👉 Click on any learner in this list right now to load their profile. Once selected, you can continue the tour!"
        : "Your Triage Feed. Learners are automatically prioritized by severity so you know exactly who to help first.",
      placement: 'right' as const,
      spotlightClicks: true,
      data: { hideNextButton: !selectedLearnerId && hasLearners },
    },
    {
      target: '#tour-intel-header',
      content: "Selecting a student reveals their unique profile, including their 'Persona' and real-time behavioral health status.",
      placement: 'left' as const,
    },
    {
      target: '#tour-root-cause',
      content: "**[CORE FEATURE]** The AI's plain-English verdict. It interprets thousands of signals to tell you exactly why the student is stuck.",
      placement: 'left' as const,
    },
    {
      target: '#tour-timeline',
      content: "The Proof. Review every milestone ('Making Progress') and struggle that led to the AI's diagnosis.",
      placement: 'left' as const,
    },
      {
        target: '#tour-reach-out',
        content: "Bridge the Gap. Finalize your intervention by reaching out to the student with one click.",
        placement: 'top' as const,
        disableBeacon: true,
      }
    ];
  }, [selectedLearnerId, hasLearners, selectedCohortId, initialCohortId, queryClient]);

  const handleJoyrideCallback = useCallback((data: CallBackProps) => {
    const { status, type, index } = data;
    const finishedStatuses: string[] = ['finished', 'skipped'];
    
    if (finishedStatuses.includes(status as string)) {
      onFinish();
    }

    // Force Cinematic Smooth Scrolling Custom Override
    if (type === 'tooltip' || type === 'step:before') {
      const target = steps[index]?.target;
      if (typeof target === 'string') {
        const el = document.querySelector(target);
        if (el) {
          if (index > 0) {
            // Apply a robust, continuous center-screen cinematic pan for every step after the first.
            // This guarantees elements are NEVER clipped in half by sticky headers, 
            // and fulfills the requested "smooth scroll effect" consistently!
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }
      }
    }
  }, [onFinish, steps]);

  if (!run) return null;

  return (
    <Joyride
      callback={handleJoyrideCallback}
      continuous
      disableScroll={true}
      hideCloseButton
      run={run}
      scrollToFirstStep={false}
      showProgress={false}
      showSkipButton
      steps={steps}
      tooltipComponent={CustomTooltip}
      styles={{
        options: {
          zIndex: 10000,
          overlayColor: 'rgba(15, 23, 42, 0.4)',
        }
      }}
    />
  );
}
