import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
} from 'lucide-react';
import type {
  ChatMessage,
  DiscernmentEvaluation,
  DiscernmentExplanation,
  DiscernmentLabState,
  ProjectPlan,
} from '../types/project';
import {
  askDiscernmentReflectionCoach,
  generateThreeExplanations,
  refineExplanation,
} from '../utils/coachApi';

interface DiscernmentLabViewProps {
  plan: ProjectPlan;
  onUpdateLab: (patch: Partial<DiscernmentLabState>) => void;
  onContinueToExecution: () => void;
}

const RATING_OPTIONS: Array<{
  id: DiscernmentEvaluation['rating'];
  label: string;
  activeClass: string;
}> = [
  { id: 'weak', label: 'Weak', activeClass: 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]' },
  { id: 'solid', label: 'Solid', activeClass: 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]' },
  { id: 'strong', label: 'Strong', activeClass: 'bg-[#F0FDFA] border-[#99F6E4] text-[#0F766E]' },
];

export function DiscernmentLabView({
  plan,
  onUpdateLab,
  onContinueToExecution,
}: DiscernmentLabViewProps) {
  const lab = plan.discernmentLab;
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const [isRefining, setIsRefining] = useState(false);
  const [refineError, setRefineError] = useState<string | null>(null);

  const [chatDraft, setChatDraft] = useState('');
  const [isCoaching, setIsCoaching] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);

  const handleGenerateThree = async () => {
    if (!lab.domainTopic.trim() || !lab.specificAspect.trim()) {
      setGenError('Enter both your domain topic and a specific aspect to compare.');
      return;
    }
    setGenError(null);
    setIsGenerating(true);
    try {
      const response = await generateThreeExplanations({
        domainTopic: lab.domainTopic.trim(),
        specificAspect: lab.specificAspect.trim(),
      });
      const built: DiscernmentExplanation[] = (response.explanations ?? [])
        .slice(0, 3)
        .map((item, idx) => ({
          id: `exp-${Date.now()}-${idx}`,
          label: item.label || `Explanation ${String.fromCharCode(65 + idx)}`,
          angle: item.angle || 'Alternative perspective',
          content: item.content || '',
          evaluation: {
            productNotes: '',
            processNotes: '',
            performanceNotes: '',
            rating: 'unrated',
          },
        }));
      onUpdateLab({
        explanations: built,
        strongestId: null,
        weakestId: null,
        strongestReason: '',
        weakestReason: '',
        improvedVersion: '',
        improvedSummary: '',
      });
    } catch (err) {
      setGenError(
        err instanceof Error ? err.message : 'Could not generate three explanations.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const updateExplanationEval = (
    expId: string,
    patch: Partial<DiscernmentEvaluation>
  ) => {
    onUpdateLab({
      explanations: lab.explanations.map((exp) =>
        exp.id === expId
          ? { ...exp, evaluation: { ...exp.evaluation, ...patch } }
          : exp
      ),
    });
  };

  const handleRefine = async () => {
    if (lab.explanations.length === 0) return;
    setRefineError(null);
    setIsRefining(true);
    try {
      const response = await refineExplanation({
        domainTopic: lab.domainTopic,
        specificAspect: lab.specificAspect,
        explanations: lab.explanations,
        strongestId: lab.strongestId,
        weakestId: lab.weakestId,
        strongestReason: lab.strongestReason,
        weakestReason: lab.weakestReason,
      });
      onUpdateLab({
        improvedVersion: response.improvedVersion,
        improvedSummary: response.improvedSummary,
      });
    } catch (err) {
      setRefineError(
        err instanceof Error ? err.message : 'Could not create an improved version.'
      );
    } finally {
      setIsRefining(false);
    }
  };

  const handleReflectionCoach = async (text?: string) => {
    const trimmed = text?.trim();
    const isOpening = trimmed === undefined;
    if (!isOpening && !trimmed) return;

    setCoachError(null);
    setIsCoaching(true);
    const prior = lab.reflection.coachMessages;
    let nextHistory = prior;

    if (!isOpening && trimmed) {
      const userMsg: ChatMessage = {
        id: `dr-u-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
      };
      nextHistory = [...prior, userMsg];
      onUpdateLab({
        reflection: { ...lab.reflection, coachMessages: nextHistory },
      });
      setChatDraft('');
    }

    try {
      const response = await askDiscernmentReflectionCoach({
        domainTopic: lab.domainTopic,
        specificAspect: lab.specificAspect,
        strongestReason: lab.strongestReason,
        weakestReason: lab.weakestReason,
        domainKnowledgeUsed: lab.reflection.domainKnowledgeUsed,
        noviceBlindSpot: lab.reflection.noviceBlindSpot,
        discernmentLesson: lab.reflection.discernmentLesson,
        history: prior,
        userMessage: trimmed,
      });
      const assistantMsg: ChatMessage = {
        id: `dr-a-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        timestamp: new Date().toISOString(),
      };
      onUpdateLab({
        reflection: {
          ...lab.reflection,
          coachMessages: [...nextHistory, assistantMsg],
        },
      });
    } catch (err) {
      setCoachError(
        err instanceof Error ? err.message : 'Could not reach the reflection partner.'
      );
    } finally {
      setIsCoaching(false);
    }
  };

  const useProjectTopic = () => {
    onUpdateLab({
      domainTopic: plan.title || lab.domainTopic,
      specificAspect: plan.summary || lab.specificAspect,
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#E5E7EB] pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs text-[#64748B]">
            Module 2 of 5 · Expert Discernment Lab
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827] text-balance">
            Evaluate AI responses in your domain
          </h1>
          <p className="text-sm text-[#4B5563] max-w-2xl">
            Practice Product, Process, and Performance Discernment by generating three distinct
            explanations on a topic you know well, spotting flaws, refining the output, and
            reflecting on what expertise reveals.
          </p>
        </div>

        <button
          type="button"
          onClick={onContinueToExecution}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-[#1E40AF] cursor-pointer"
        >
          Execute Project
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Step 1 & 2: Domain Setup & Generate 3 Explanations */}
      <section
        aria-labelledby="discernment-setup-heading"
        className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="discernment-setup-heading" className="font-display text-xl font-semibold text-[#111827]">
              01. Choose a topic you know well &amp; request three perspectives
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Pick an area of genuine expertise—like photography depth of field, cooking fermentation, or a historical event.
            </p>
          </div>
          {plan.title && (
            <button
              type="button"
              onClick={useProjectTopic}
              className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap cursor-pointer"
            >
              Pull from active project
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-5">
            <label
              htmlFor="lab-domain-topic"
              className="block text-xs font-medium text-[#374151] mb-1.5"
            >
              Your area of expertise
            </label>
            <input
              id="lab-domain-topic"
              type="text"
              value={lab.domainTopic}
              onChange={(e) => onUpdateLab({ domainTopic: e.target.value })}
              placeholder="e.g., Sourdough baking, Jazz harmony, Urban heat"
              className="w-full rounded-md border border-[#D1D5DB] bg-white px-3.5 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>

          <div className="md:col-span-7">
            <label
              htmlFor="lab-specific-aspect"
              className="block text-xs font-medium text-[#374151] mb-1.5"
            >
              Specific concept or aspect to compare
            </label>
            <input
              id="lab-specific-aspect"
              type="text"
              value={lab.specificAspect}
              onChange={(e) => onUpdateLab({ specificAspect: e.target.value })}
              placeholder="e.g., Why cold retardation changes crust blistering and flavor"
              className="w-full rounded-md border border-[#D1D5DB] bg-white px-3.5 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
          </div>
        </div>

        {genError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{genError}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-[#64748B]">
            Generates three distinct angles (analogy, quick summary, technical systems view) so you can critique real trade-offs.
          </p>
          <button
            type="button"
            disabled={isGenerating}
            onClick={handleGenerateThree}
            className="inline-flex items-center gap-2 rounded-md bg-[#111827] px-4 py-2 text-sm font-medium text-white whitespace-nowrap hover:bg-[#1F2937] disabled:opacity-50 cursor-pointer"
          >
            {isGenerating ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )}
            {lab.explanations.length > 0 ? 'Regenerate 3 Explanations' : 'Generate 3 Explanations'}
          </button>
        </div>
      </section>

      {/* Step 3: Side-by-Side Evaluation */}
      {lab.explanations.length > 0 && (
        <section aria-labelledby="discernment-eval-heading" className="space-y-5">
          <div>
            <h2 id="discernment-eval-heading" className="font-display text-2xl font-semibold text-[#111827]">
              02. Apply Product, Process &amp; Performance Discernment
            </h2>
            <p className="mt-1 text-sm text-[#4B5563]">
              Evaluate accuracy and depth (Product), logical reasoning and gaps (Process), and
              terminology, responsiveness, and tone (Performance).
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            {lab.explanations.map((exp) => {
              const isStrongest = lab.strongestId === exp.id;
              const isWeakest = lab.weakestId === exp.id;
              return (
                <article
                  key={exp.id}
                  className={`flex flex-col rounded-xl border bg-white p-5 space-y-4 ${
                    isStrongest
                      ? 'border-[#0F766E]'
                      : isWeakest
                        ? 'border-[#DC2626]'
                        : 'border-[#E5E7EB]'
                  }`}
                >
                  <div className="space-y-1 border-b border-[#F1F5F9] pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-lg font-semibold text-[#111827]">
                        {exp.label}
                      </h3>
                      <span className="text-xs text-[#64748B]">{exp.angle}</span>
                    </div>
                    {(isStrongest || isWeakest) && (
                      <p
                        className={`text-xs font-semibold ${
                          isStrongest ? 'text-[#0F766E]' : 'text-[#991B1B]'
                        }`}
                      >
                        {isStrongest ? 'Marked strongest' : 'Marked weakest'}
                      </p>
                    )}
                  </div>

                  <p className="text-sm leading-relaxed text-[#374151] min-h-[120px]">
                    {exp.content}
                  </p>

                  {/* Rating Buttons */}
                  <div className="flex items-center gap-1.5" role="group" aria-label={`Rate ${exp.label}`}>
                    {RATING_OPTIONS.map((opt) => {
                      const active = exp.evaluation.rating === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateExplanationEval(exp.id, { rating: opt.id })}
                          aria-pressed={active}
                          className={`flex-1 rounded-md border py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                            active
                              ? opt.activeClass
                              : 'border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F8FAFC]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Strongest / Weakest Toggles */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLab({
                          strongestId: isStrongest ? null : exp.id,
                          weakestId: lab.weakestId === exp.id ? null : lab.weakestId,
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium cursor-pointer ${
                        isStrongest
                          ? 'bg-[#F0FDFA] text-[#0F766E]'
                          : 'text-[#4B5563] hover:bg-[#F3F4F6]'
                      }`}
                    >
                      {isStrongest && <Check className="h-3 w-3" aria-hidden="true" />}
                      Strongest
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateLab({
                          weakestId: isWeakest ? null : exp.id,
                          strongestId: lab.strongestId === exp.id ? null : lab.strongestId,
                        })
                      }
                      className={`inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-medium cursor-pointer ${
                        isWeakest
                          ? 'bg-[#FEF2F2] text-[#991B1B]'
                          : 'text-[#4B5563] hover:bg-[#F3F4F6]'
                      }`}
                    >
                      {isWeakest && <Check className="h-3 w-3" aria-hidden="true" />}
                      Weakest
                    </button>
                  </div>

                  {/* 3 Discernment Textareas */}
                  <div className="space-y-3 border-t border-[#F1F5F9] pt-3">
                    <div>
                      <label
                        htmlFor={`prod-${exp.id}`}
                        className="block text-[11px] font-semibold text-[#374151] mb-1"
                      >
                        Product (accuracy &amp; detail)
                      </label>
                      <textarea
                        id={`prod-${exp.id}`}
                        rows={2}
                        value={exp.evaluation.productNotes}
                        onChange={(e) =>
                          updateExplanationEval(exp.id, { productNotes: e.target.value })
                        }
                        placeholder="Errors, omissions, or level of detail…"
                        className="w-full rounded-md border border-[#D1D5DB] px-2.5 py-1.5 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`proc-${exp.id}`}
                        className="block text-[11px] font-semibold text-[#374151] mb-1"
                      >
                        Process (logic &amp; connections)
                      </label>
                      <textarea
                        id={`proc-${exp.id}`}
                        rows={2}
                        value={exp.evaluation.processNotes}
                        onChange={(e) =>
                          updateExplanationEval(exp.id, { processNotes: e.target.value })
                        }
                        placeholder="Gaps in reasoning or leaps…"
                        className="w-full rounded-md border border-[#D1D5DB] px-2.5 py-1.5 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`perf-${exp.id}`}
                        className="block text-[11px] font-semibold text-[#374151] mb-1"
                      >
                        Performance (terms &amp; tone)
                      </label>
                      <textarea
                        id={`perf-${exp.id}`}
                        rows={2}
                        value={exp.evaluation.performanceNotes}
                        onChange={(e) =>
                          updateExplanationEval(exp.id, { performanceNotes: e.target.value })
                        }
                        placeholder="Terminology, clarity, and voice…"
                        className="w-full rounded-md border border-[#D1D5DB] px-2.5 py-1.5 text-xs text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Step 4: Feedback & Improved Version */}
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-semibold text-[#111827]">
                  03. Provide feedback &amp; generate an improved explanation
                </h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Explain why your strongest pick succeeded and what made the weakest problematic.
                </p>
              </div>
              <button
                type="button"
                disabled={isRefining}
                onClick={handleRefine}
                className="inline-flex items-center gap-2 rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white whitespace-nowrap hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
              >
                {isRefining ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Create Improved Version
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div>
                <label
                  htmlFor="strongest-reason"
                  className="block text-xs font-medium text-[#0F766E] mb-1.5"
                >
                  Why the strongest explanation worked
                </label>
                <textarea
                  id="strongest-reason"
                  rows={3}
                  value={lab.strongestReason}
                  onChange={(e) => onUpdateLab({ strongestReason: e.target.value })}
                  placeholder="Be specific about what made it accurate, clear, or logically sound."
                  className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F766E] focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="weakest-reason"
                  className="block text-xs font-medium text-[#991B1B] mb-1.5"
                >
                  Specific issues in the weakest explanation
                </label>
                <textarea
                  id="weakest-reason"
                  rows={3}
                  value={lab.weakestReason}
                  onChange={(e) => onUpdateLab({ weakestReason: e.target.value })}
                  placeholder="Call out misconceptions, missing caveats, or misleading shortcuts."
                  className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#991B1B] focus:outline-none"
                />
              </div>
            </div>

            {refineError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{refineError}</span>
              </div>
            )}

            {lab.improvedVersion && (
              <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]/60 p-5 space-y-2">
                <p className="text-xs font-semibold text-[#1E3A8A]">
                  Improved Version
                </p>
                <p className="text-sm leading-relaxed text-[#111827]">
                  {lab.improvedVersion}
                </p>
                {lab.improvedSummary && (
                  <p className="pt-1 text-xs text-[#4B5563]">
                    {lab.improvedSummary}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Step 5: Domain Knowledge Reflection */}
      <section
        aria-labelledby="discernment-reflect-heading"
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        <div className="lg:col-span-6 rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4">
          <h2 id="discernment-reflect-heading" className="font-display text-xl font-semibold text-[#111827]">
            04. Reflect on expertise &amp; discernment
          </h2>
          <div>
            <label
              htmlFor="reflect-knowledge"
              className="block text-xs font-medium text-[#374151] mb-1"
            >
              What specific knowledge let you spot strengths or weaknesses?
            </label>
            <textarea
              id="reflect-knowledge"
              rows={2}
              value={lab.reflection.domainKnowledgeUsed}
              onChange={(e) =>
                onUpdateLab({
                  reflection: { ...lab.reflection, domainKnowledgeUsed: e.target.value },
                })
              }
              className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="reflect-novice"
              className="block text-xs font-medium text-[#374151] mb-1"
            >
              How might someone without your expertise struggle here?
            </label>
            <textarea
              id="reflect-novice"
              rows={2}
              value={lab.reflection.noviceBlindSpot}
              onChange={(e) =>
                onUpdateLab({
                  reflection: { ...lab.reflection, noviceBlindSpot: e.target.value },
                })
              }
              className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <div>
            <label
              htmlFor="reflect-lesson"
              className="block text-xs font-medium text-[#374151] mb-1"
            >
              What does this teach you about domain knowledge &amp; discernment?
            </label>
            <textarea
              id="reflect-lesson"
              rows={2}
              value={lab.reflection.discernmentLesson}
              onChange={(e) =>
                onUpdateLab({
                  reflection: { ...lab.reflection, discernmentLesson: e.target.value },
                })
              }
              className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
        </div>

        {/* Reflection Dialogue */}
        <div className="lg:col-span-6 flex flex-col rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-3.5">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <h3 className="text-sm font-semibold text-[#111827]">
                Reflection Partner
              </h3>
            </div>
            {lab.reflection.coachMessages.length === 0 ? (
              <button
                type="button"
                disabled={isCoaching}
                onClick={() => handleReflectionCoach()}
                className="rounded-md bg-[#111827] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1F2937] disabled:opacity-50 cursor-pointer"
              >
                Start Reflection
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onUpdateLab({ reflection: { ...lab.reflection, coachMessages: [] } })
                }
                className="text-xs text-[#64748B] hover:text-[#111827] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>

          <div className="flex-1 min-h-[180px] max-h-[280px] overflow-y-auto px-5 py-4 space-y-3">
            {lab.reflection.coachMessages.length === 0 ? (
              <p className="text-sm text-[#64748B] leading-relaxed py-4">
                Start a short reflective chat once you have compared the three explanations to dig
                deeper into how your expertise changed what you noticed.
              </p>
            ) : (
              lab.reflection.coachMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <span className="mb-1 text-[11px] text-[#64748B]">
                    {msg.role === 'user' ? 'You' : 'Mentor'}
                  </span>
                  <div
                    className={`max-w-[90%] rounded-xl px-3.5 py-2 text-sm leading-relaxed whitespace-pre-wrap ${
                      msg.role === 'user'
                        ? 'bg-[#1D4ED8] text-white'
                        : 'bg-[#F3F4F6] text-[#111827]'
                    }`}
                  >
                    {msg.content}
                  </div>
                </div>
              ))
            )}
            {coachError && (
              <p role="alert" className="text-xs text-[#991B1B]">
                {coachError}
              </p>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleReflectionCoach(chatDraft);
            }}
            className="border-t border-[#F1F5F9] p-4 flex items-center gap-2.5"
          >
            <label htmlFor="discernment-reflect-input" className="sr-only">
              Reply to reflection partner
            </label>
            <input
              id="discernment-reflect-input"
              type="text"
              value={chatDraft}
              onChange={(e) => setChatDraft(e.target.value)}
              placeholder="Share what surprised you most…"
              className="flex-1 rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
            />
            <button
              type="submit"
              disabled={isCoaching || !chatDraft.trim()}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#111827] px-3.5 text-xs font-medium text-white hover:bg-[#1F2937] disabled:opacity-40 cursor-pointer"
            >
              {isCoaching ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              Send
            </button>
          </form>
        </div>
      </section>
    </div>
  );
}
