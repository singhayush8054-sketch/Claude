import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Loader2,
  Play,
  RotateCcw,
} from 'lucide-react';
import { DELEGATION_MODE_META } from '../data/catalog';
import type {
  DelegationTask,
  DescriptionApproach,
  ExecutionLoopIteration,
  ProjectPlan,
  TaskExecutionRecord,
} from '../types/project';
import { runExecutionLoop } from '../utils/coachApi';

interface ExecutionLoopsViewProps {
  plan: ProjectPlan;
  onUpdateApproach: (patch: Partial<DescriptionApproach>) => void;
  onUpdateTaskRecord: (taskId: string, record: TaskExecutionRecord) => void;
  onToggleTaskComplete: (taskId: string, completed: boolean) => void;
  onJumpToDelegation: () => void;
  onContinueToDiligence: () => void;
}

const DECISION_OPTIONS: Array<{
  id: ExecutionLoopIteration['decision'];
  label: string;
  activeClass: string;
}> = [
  { id: 'keep', label: 'Keep', activeClass: 'bg-[#F0FDFA] border-[#99F6E4] text-[#0F766E]' },
  { id: 'refine', label: 'Refine next round', activeClass: 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]' },
  { id: 'discard', label: 'Discard', activeClass: 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]' },
];

export function ExecutionLoopsView({
  plan,
  onUpdateApproach,
  onUpdateTaskRecord,
  onToggleTaskComplete,
  onJumpToDelegation,
  onContinueToDiligence,
}: ExecutionLoopsViewProps) {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(
    plan.tasks[0]?.id ?? null
  );
  const [productPrompt, setProductPrompt] = useState('');
  const [processPrompt, setProcessPrompt] = useState('');
  const [performancePrompt, setPerformancePrompt] = useState('');
  const [refinementFeedback, setRefinementFeedback] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [loopError, setLoopError] = useState<string | null>(null);

  useEffect(() => {
    if (plan.tasks.length === 0) {
      setSelectedTaskId(null);
    } else if (!selectedTaskId || !plan.tasks.some((t) => t.id === selectedTaskId)) {
      setSelectedTaskId(plan.tasks[0].id);
    }
  }, [plan.tasks, selectedTaskId]);

  const activeTask = plan.tasks.find((t) => t.id === selectedTaskId) ?? null;
  const activeRecord: TaskExecutionRecord = activeTask
    ? plan.execution.taskRecords[activeTask.id] ?? {
        taskId: activeTask.id,
        iterations: [],
        finalIntegratedOutput: '',
      }
    : { taskId: '', iterations: [], finalIntegratedOutput: '' };

  const lastIteration =
    activeRecord.iterations[activeRecord.iterations.length - 1] ?? null;

  const handleRunLoop = async (task: DelegationTask, isRefinement: boolean) => {
    if (!productPrompt.trim() && !isRefinement) {
      setLoopError('Describe what specific output you need (Product) before running a loop.');
      return;
    }
    setLoopError(null);
    setIsRunning(true);
    try {
      const response = await runExecutionLoop({
        project: {
          title: plan.title,
          category: plan.category,
          summary: plan.summary,
        },
        vision: plan.vision,
        approach: plan.execution.approach,
        task,
        productPrompt: productPrompt.trim() || lastIteration?.productPrompt || '',
        processPrompt: processPrompt.trim() || lastIteration?.processPrompt || '',
        performancePrompt:
          performancePrompt.trim() || lastIteration?.performancePrompt || '',
        previousOutput: isRefinement ? lastIteration?.aiOutput : undefined,
        refinementFeedback: isRefinement ? refinementFeedback.trim() : undefined,
      });

      const nextIteration: ExecutionLoopIteration = {
        id: `loop-${Date.now()}`,
        round: activeRecord.iterations.length + 1,
        productPrompt: productPrompt.trim() || lastIteration?.productPrompt || '',
        processPrompt: processPrompt.trim() || lastIteration?.processPrompt || '',
        performancePrompt:
          performancePrompt.trim() || lastIteration?.performancePrompt || '',
        aiOutput: response.aiOutput,
        productDiscernment: '',
        processDiscernment: '',
        performanceDiscernment: '',
        decision: 'pending',
        refinementFeedback: isRefinement ? refinementFeedback.trim() : '',
        createdAt: new Date().toISOString(),
      };

      onUpdateTaskRecord(task.id, {
        ...activeRecord,
        taskId: task.id,
        iterations: [...activeRecord.iterations, nextIteration],
      });
      setRefinementFeedback('');
    } catch (err) {
      setLoopError(
        err instanceof Error ? err.message : 'Could not run this execution loop.'
      );
    } finally {
      setIsRunning(false);
    }
  };

  const updateIteration = (
    iterationId: string,
    patch: Partial<ExecutionLoopIteration>
  ) => {
    if (!activeTask) return;
    onUpdateTaskRecord(activeTask.id, {
      ...activeRecord,
      iterations: activeRecord.iterations.map((iter) =>
        iter.id === iterationId ? { ...iter, ...patch } : iter
      ),
    });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#E5E7EB] pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs text-[#64748B]">
            Module 3 of 5 · Execution with Description–Discernment Loops
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827] text-balance">
            Execute tasks through tight iteration
          </h1>
          <p className="text-sm text-[#4B5563] max-w-2xl">
            Set clear expectations for Product, Process, and Performance, run iterative loops on
            each planned task, discern what works, and integrate your own judgment into the final
            result.
          </p>
        </div>

        <button
          type="button"
          onClick={onContinueToDiligence}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-[#1E40AF] cursor-pointer"
        >
          Draft Diligence Statement
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Step 2: Project-wide Description Agreement */}
      <section
        aria-labelledby="description-approach-heading"
        className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id="description-approach-heading" className="font-display text-xl font-semibold text-[#111827]">
              01. Your Description approach
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              These collaboration defaults guide every task loop below.
            </p>
          </div>
          <button
            type="button"
            onClick={onJumpToDelegation}
            className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
          >
            Review Delegation Plan
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label
              htmlFor="approach-product"
              className="block text-xs font-semibold text-[#111827] mb-1.5"
            >
              Product Description
            </label>
            <textarea
              id="approach-product"
              rows={4}
              value={plan.execution.approach.productDescription}
              onChange={(e) =>
                onUpdateApproach({ productDescription: e.target.value })
              }
              placeholder="Format, style, length, and level of detail needed across tasks."
              className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm leading-relaxed text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="approach-process"
              className="block text-xs font-semibold text-[#111827] mb-1.5"
            >
              Process Description
            </label>
            <textarea
              id="approach-process"
              rows={4}
              value={plan.execution.approach.processDescription}
              onChange={(e) =>
                onUpdateApproach({ processDescription: e.target.value })
              }
              placeholder="Specific methods, frameworks, or step sequences to follow."
              className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm leading-relaxed text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="approach-performance"
              className="block text-xs font-semibold text-[#111827] mb-1.5"
            >
              Performance Description
            </label>
            <textarea
              id="approach-performance"
              rows={4}
              value={plan.execution.approach.performanceDescription}
              onChange={(e) =>
                onUpdateApproach({ performanceDescription: e.target.value })
              }
              placeholder="Concise vs. detailed, challenging vs. supportive, ideas vs. analysis."
              className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm leading-relaxed text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
        </div>
      </section>

      {/* Step 3: Task Rail + Iterative Loop Workbench */}
      {plan.tasks.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-14 text-center space-y-3">
          <p className="font-display text-xl font-medium text-[#111827]">
            No tasks planned yet
          </p>
          <p className="text-sm text-[#4B5563]">
            Add tasks in Module 1 (Delegation) first, then return here to execute each task
            through Description–Discernment loops.
          </p>
          <button
            type="button"
            onClick={onJumpToDelegation}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#111827] px-4 py-2 text-xs font-medium text-white hover:bg-[#1F2937] cursor-pointer"
          >
            Go to Task Delegation
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Task Selector Rail */}
          <aside className="lg:col-span-4 rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
            <div className="border-b border-[#E5E7EB] px-4 py-3.5">
              <h2 className="text-sm font-semibold text-[#111827]">
                02. Select task to execute
              </h2>
            </div>
            <div className="divide-y divide-[#F1F5F9]">
              {plan.tasks.map((task, idx) => {
                const isSelected = task.id === selectedTaskId;
                const meta = DELEGATION_MODE_META[task.mode];
                const rec = plan.execution.taskRecords[task.id];
                const loopCount = rec?.iterations.length ?? 0;
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => {
                      setSelectedTaskId(task.id);
                      setLoopError(null);
                    }}
                    className={`w-full flex items-start gap-2.5 px-4 py-3.5 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#EFF6FF]/70' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        task.completed
                          ? 'border-[#0F766E] bg-[#0F766E] text-white'
                          : 'border-[#CBD5E1] bg-white'
                      }`}
                    >
                      {task.completed && <Check className="h-3 w-3" aria-hidden="true" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[#111827] leading-snug">
                        {idx + 1}. {task.title}
                      </p>
                      <p className="mt-1 text-xs text-[#64748B] font-mono tabular-nums">
                        <span className={meta.textClass}>{meta.label}</span>
                        <span aria-hidden="true"> · </span>
                        {loopCount} loop{loopCount === 1 ? '' : 's'}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Active Loop Workbench */}
          {activeTask && (
            <section className="lg:col-span-8 space-y-6">
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F1F5F9] pb-4">
                  <div>
                    <p className="text-xs text-[#64748B]">
                      {DELEGATION_MODE_META[activeTask.mode].label}
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums">
                        {activeTask.estimatedMinutes} min planned
                      </span>
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-semibold text-[#111827]">
                      {activeTask.title}
                    </h3>
                    {activeTask.description && (
                      <p className="mt-1 text-sm text-[#4B5563]">{activeTask.description}</p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onToggleTaskComplete(activeTask.id, !activeTask.completed)
                    }
                    className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                      activeTask.completed
                        ? 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                        : 'border-[#D1D5DB] bg-white text-[#374151] hover:bg-[#F3F4F6]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    {activeTask.completed ? 'Task Done' : 'Mark Done'}
                  </button>
                </div>

                {/* New Loop Description Inputs */}
                <div className="space-y-3">
                  <p className="text-xs font-semibold text-[#111827]">
                    Describe what you need for Round {activeRecord.iterations.length + 1}
                  </p>
                  <div>
                    <label
                      htmlFor="loop-product-prompt"
                      className="block text-xs font-medium text-[#374151] mb-1"
                    >
                      Product (specific output, format, length)
                    </label>
                    <textarea
                      id="loop-product-prompt"
                      rows={2}
                      value={productPrompt}
                      onChange={(e) => setProductPrompt(e.target.value)}
                      placeholder="e.g., Draft 3 opening hooks under 40 words each for renters."
                      className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="loop-process-prompt"
                        className="block text-xs font-medium text-[#374151] mb-1"
                      >
                        Process (steps or method)
                      </label>
                      <input
                        id="loop-process-prompt"
                        type="text"
                        value={processPrompt}
                        onChange={(e) => setProcessPrompt(e.target.value)}
                        placeholder="e.g., List one trade-off per option"
                        className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="loop-performance-prompt"
                        className="block text-xs font-medium text-[#374151] mb-1"
                      >
                        Performance (engagement style)
                      </label>
                      <input
                        id="loop-performance-prompt"
                        type="text"
                        value={performancePrompt}
                        onChange={(e) => setPerformancePrompt(e.target.value)}
                        placeholder="e.g., Direct, zero clichés, push back"
                        className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                  </div>

                  {loopError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-xs text-[#991B1B]"
                    >
                      <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{loopError}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    {lastIteration && (
                      <button
                        type="button"
                        disabled={isRunning}
                        onClick={() => handleRunLoop(activeTask, true)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3.5 py-2 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] disabled:opacity-50 cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Refine Previous Round
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isRunning}
                      onClick={() => handleRunLoop(activeTask, false)}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
                    >
                      {isRunning ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      Run Loop Round {activeRecord.iterations.length + 1}
                    </button>
                  </div>
                </div>
              </div>

              {/* Recorded Iterations */}
              {activeRecord.iterations.map((iter) => (
                <article
                  key={iter.id}
                  className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
                    <h4 className="font-mono text-xs font-semibold text-[#111827] tabular-nums">
                      Round {iter.round}
                    </h4>
                    <div className="flex items-center gap-1.5">
                      {DECISION_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => updateIteration(iter.id, { decision: opt.id })}
                          aria-pressed={iter.decision === opt.id}
                          className={`rounded border px-2.5 py-1 text-[11px] font-medium cursor-pointer ${
                            iter.decision === opt.id
                              ? opt.activeClass
                              : 'border-[#E5E7EB] text-[#4B5563] hover:bg-[#F8FAFC]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-4 text-sm leading-relaxed text-[#111827] whitespace-pre-wrap">
                    {iter.aiOutput}
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#374151] mb-1">
                        Product Discernment
                      </label>
                      <input
                        type="text"
                        value={iter.productDiscernment}
                        onChange={(e) =>
                          updateIteration(iter.id, { productDiscernment: e.target.value })
                        }
                        placeholder="Quality & accuracy?"
                        className="w-full rounded-md border border-[#D1D5DB] px-2.5 py-1.5 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#374151] mb-1">
                        Process Discernment
                      </label>
                      <input
                        type="text"
                        value={iter.processDiscernment}
                        onChange={(e) =>
                          updateIteration(iter.id, { processDiscernment: e.target.value })
                        }
                        placeholder="Approach sound?"
                        className="w-full rounded-md border border-[#D1D5DB] px-2.5 py-1.5 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#374151] mb-1">
                        Performance Discernment
                      </label>
                      <input
                        type="text"
                        value={iter.performanceDiscernment}
                        onChange={(e) =>
                          updateIteration(iter.id, {
                            performanceDiscernment: e.target.value,
                          })
                        }
                        placeholder="Helpful tone?"
                        className="w-full rounded-md border border-[#D1D5DB] px-2.5 py-1.5 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                  </div>
                </article>
              ))}

              {/* Refinement feedback cue if prior iteration exists */}
              {lastIteration && (
                <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-2">
                  <label
                    htmlFor="refinement-feedback"
                    className="block text-xs font-semibold text-[#111827]"
                  >
                    Feedback for next refinement round
                  </label>
                  <textarea
                    id="refinement-feedback"
                    rows={2}
                    value={refinementFeedback}
                    onChange={(e) => setRefinementFeedback(e.target.value)}
                    placeholder="What worked, what missed, and what should change in Round next?"
                    className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
              )}

              {/* Final Human-Integrated Output */}
              <div className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA]/50 p-6 space-y-3">
                <label
                  htmlFor="final-integrated-output"
                  className="block font-display text-lg font-semibold text-[#0F766E]"
                >
                  Final integrated output (your judgment &amp; voice)
                </label>
                <p className="text-xs text-[#4B5563]">
                  Record the final decision, edited excerpt, or verified deliverable you are taking
                  ownership of for this task.
                </p>
                <textarea
                  id="final-integrated-output"
                  rows={4}
                  value={activeRecord.finalIntegratedOutput}
                  onChange={(e) =>
                    onUpdateTaskRecord(activeTask.id, {
                      ...activeRecord,
                      taskId: activeTask.id,
                      finalIntegratedOutput: e.target.value,
                    })
                  }
                  placeholder="Paste or summarize your final chosen output in your own words…"
                  className="w-full rounded-md border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F766E] focus:outline-none"
                />
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
