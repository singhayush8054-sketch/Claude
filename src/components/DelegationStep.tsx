import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bot,
  Check,
  Handshake,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { DELEGATION_MODE_META } from '../data/catalog';
import type {
  ChatMessage,
  DelegationMode,
  DelegationTask,
  ProjectPlan,
} from '../types/project';
import {
  askDelegationCoach,
  requestSuggestedTasks,
  type DelegationCoachResponse,
} from '../utils/coachApi';
import { calculateDelegationSummary, clampMinutes } from '../utils/projectLogic';

interface DelegationStepProps {
  plan: ProjectPlan;
  onAddTask: (task: DelegationTask) => void;
  onAddMultipleTasks: (tasks: DelegationTask[]) => void;
  onUpdateTask: (taskId: string, patch: Partial<DelegationTask>) => void;
  onDeleteTask: (taskId: string) => void;
  onMoveTask: (taskId: string, direction: 'up' | 'down') => void;
  onBackToVision: () => void;
  onContinueToPlan: () => void;
}

const MODE_OPTIONS: Array<{ id: DelegationMode; label: string; Icon: typeof User }> = [
  { id: 'human', label: 'Human-led', Icon: User },
  { id: 'collaborative', label: 'Collaborative', Icon: Handshake },
  { id: 'ai', label: 'AI-accelerated', Icon: Bot },
];

export function DelegationStep({
  plan,
  onAddTask,
  onAddMultipleTasks,
  onUpdateTask,
  onDeleteTask,
  onMoveTask,
  onBackToVision,
  onContinueToPlan,
}: DelegationStepProps) {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(
    plan.tasks[0]?.id ?? null
  );
  const [newTitle, setNewTitle] = useState('');
  const [newMinutes, setNewMinutes] = useState(15);
  const [addError, setAddError] = useState('');

  const [isSuggestingTasks, setIsSuggestingTasks] = useState(false);
  const [suggestError, setSuggestError] = useState<string | null>(null);

  const [chatDraft, setChatDraft] = useState('');
  const [isCoaching, setIsCoaching] = useState(false);
  const [coachError, setCoachError] = useState<string | null>(null);
  const [pendingTaskSuggestions, setPendingTaskSuggestions] = useState<
    DelegationCoachResponse['analysisSuggestions'] | null
  >(null);

  useEffect(() => {
    if (plan.tasks.length === 0) {
      setSelectedTaskId(null);
      return;
    }
    if (!selectedTaskId || !plan.tasks.some((t) => t.id === selectedTaskId)) {
      setSelectedTaskId(plan.tasks[0].id);
    }
  }, [plan.tasks, selectedTaskId]);

  useEffect(() => {
    setPendingTaskSuggestions(null);
    setCoachError(null);
  }, [selectedTaskId]);

  const activeTask = plan.tasks.find((t) => t.id === selectedTaskId) ?? null;
  const summary = calculateDelegationSummary(plan.tasks, plan.targetMinutes);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTitle.trim().length < 3) {
      setAddError('Enter a clear task name (at least 3 characters).');
      return;
    }
    setAddError('');
    const task: DelegationTask = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: newTitle.trim(),
      description: '',
      estimatedMinutes: clampMinutes(newMinutes),
      mode: 'collaborative',
      requiredSkills: '',
      humanStrengths: '',
      aiCapabilities: '',
      collaborationImpact: '',
      rationale: '',
      completed: false,
      coachMessages: [],
    };
    onAddTask(task);
    setSelectedTaskId(task.id);
    setNewTitle('');
    setNewMinutes(15);
  };

  const handleProposeStarterTasks = async () => {
    setSuggestError(null);
    setIsSuggestingTasks(true);
    try {
      const response = await requestSuggestedTasks({
        project: {
          title: plan.title,
          category: plan.category,
          summary: plan.summary,
          targetMinutes: plan.targetMinutes,
        },
        vision: plan.vision,
        existingTaskTitles: plan.tasks.map((t) => t.title),
      });

      const created: DelegationTask[] = (response.tasks ?? []).map((item, idx) => {
        const mode: DelegationMode =
          item.mode === 'human' || item.mode === 'ai' ? item.mode : 'collaborative';
        return {
          id: `task-gen-${Date.now()}-${idx}`,
          title: String(item.title || `Task ${idx + 1}`),
          description: String(item.description || ''),
          estimatedMinutes: clampMinutes(Number(item.estimatedMinutes) || 15),
          mode,
          requiredSkills: String(item.requiredSkills || ''),
          humanStrengths: String(item.humanStrengths || ''),
          aiCapabilities: String(item.aiCapabilities || ''),
          collaborationImpact: String(item.collaborationImpact || ''),
          rationale: String(item.rationale || ''),
          completed: false,
          coachMessages: [],
        };
      });

      if (created.length === 0) {
        setSuggestError('No tasks were returned. Try adding a task manually below.');
        return;
      }
      onAddMultipleTasks(created);
      if (!selectedTaskId) {
        setSelectedTaskId(created[0].id);
      }
    } catch (err) {
      setSuggestError(
        err instanceof Error ? err.message : 'Could not generate starter tasks right now.'
      );
    } finally {
      setIsSuggestingTasks(false);
    }
  };

  const handleTaskCoach = async (text?: string) => {
    if (!activeTask) return;
    const trimmed = text?.trim();
    const isOpening = trimmed === undefined;
    if (!isOpening && !trimmed) return;

    setCoachError(null);
    setIsCoaching(true);

    const prior = activeTask.coachMessages;
    let nextHistory = prior;

    if (!isOpening && trimmed) {
      const userMsg: ChatMessage = {
        id: `d-user-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
      };
      nextHistory = [...prior, userMsg];
      onUpdateTask(activeTask.id, { coachMessages: nextHistory });
      setChatDraft('');
    }

    try {
      const response = await askDelegationCoach({
        project: {
          title: plan.title,
          category: plan.category,
          summary: plan.summary,
          targetMinutes: plan.targetMinutes,
        },
        vision: plan.vision,
        task: activeTask,
        history: prior,
        userMessage: trimmed,
      });

      const assistantMsg: ChatMessage = {
        id: `d-asst-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        timestamp: new Date().toISOString(),
      };
      onUpdateTask(activeTask.id, { coachMessages: [...nextHistory, assistantMsg] });

      const s = response.analysisSuggestions;
      const hasAny =
        s &&
        (s.requiredSkills?.trim() ||
          s.humanStrengths?.trim() ||
          s.aiCapabilities?.trim() ||
          s.collaborationImpact?.trim() ||
          s.recommendedMode?.trim() ||
          s.rationale?.trim());

      if (hasAny) {
        setPendingTaskSuggestions(s);
      }
    } catch (err) {
      setCoachError(
        err instanceof Error ? err.message : 'Could not reach the delegation coach right now.'
      );
    } finally {
      setIsCoaching(false);
    }
  };

  const applyTaskSuggestions = () => {
    if (!activeTask || !pendingTaskSuggestions) return;
    const patch: Partial<DelegationTask> = {};
    if (pendingTaskSuggestions.requiredSkills.trim()) {
      patch.requiredSkills = pendingTaskSuggestions.requiredSkills.trim();
    }
    if (pendingTaskSuggestions.humanStrengths.trim()) {
      patch.humanStrengths = pendingTaskSuggestions.humanStrengths.trim();
    }
    if (pendingTaskSuggestions.aiCapabilities.trim()) {
      patch.aiCapabilities = pendingTaskSuggestions.aiCapabilities.trim();
    }
    if (pendingTaskSuggestions.collaborationImpact.trim()) {
      patch.collaborationImpact = pendingTaskSuggestions.collaborationImpact.trim();
    }
    if (pendingTaskSuggestions.rationale.trim()) {
      patch.rationale = pendingTaskSuggestions.rationale.trim();
    }
    if (
      pendingTaskSuggestions.recommendedMode === 'human' ||
      pendingTaskSuggestions.recommendedMode === 'collaborative' ||
      pendingTaskSuggestions.recommendedMode === 'ai'
    ) {
      patch.mode = pendingTaskSuggestions.recommendedMode;
    }
    onUpdateTask(activeTask.id, patch);
    setPendingTaskSuggestions(null);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#E5E7EB] pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs text-[#64748B]">
            Step 3 of 4
            <span aria-hidden="true"> · </span>
            Task breakdown &amp; delegation analysis
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827] text-balance">
            Decide who leads each task
          </h1>
          <p className="text-sm text-[#4B5563] max-w-2xl">
            Walk through one task at a time: map required skills, uniquely human strengths, AI
            capabilities, and where genuine collaboration creates the most impact.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onBackToVision}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3.5 py-2 text-sm font-medium text-[#374151] whitespace-nowrap hover:bg-[#F3F4F6] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Vision
          </button>
          <button
            type="button"
            onClick={onContinueToPlan}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white whitespace-nowrap hover:bg-[#1E40AF] cursor-pointer"
          >
            Expert Discernment Lab
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Time & Delegation Balance Strip */}
      <section
        aria-label="Delegation balance summary"
        className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
            <span className="font-semibold text-[#111827] font-mono tabular-nums">
              {summary.totalMinutes} / {summary.targetMinutes} min planned
            </span>
            <span
              className={`text-xs font-medium ${
                summary.isOverBudget ? 'text-[#B45309]' : 'text-[#0F766E]'
              }`}
            >
              {summary.isOverBudget
                ? `${summary.minuteDelta} min over target budget`
                : `${Math.abs(summary.minuteDelta)} min remaining in budget`}
            </span>
            <span className="text-xs text-[#64748B] tabular-nums">
              {summary.analyzedTasks} of {summary.totalTasks} fully analyzed
            </span>
          </div>

          <button
            type="button"
            disabled={isSuggestingTasks || !plan.title.trim()}
            onClick={handleProposeStarterTasks}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3.5 py-1.5 text-xs font-medium text-[#111827] whitespace-nowrap hover:bg-[#F3F4F6] disabled:opacity-50 cursor-pointer self-start sm:self-auto"
          >
            {isSuggestingTasks ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
            )}
            Propose Starter Tasks
          </button>
        </div>

        {/* Stacked Proportional Bar */}
        <div
          className="flex h-2.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]"
          role="img"
          aria-label={`Delegation split: ${summary.humanPercent}% human-led, ${summary.collaborativePercent}% collaborative, ${summary.aiPercent}% AI-accelerated`}
        >
          {summary.humanPercent > 0 && (
            <div
              className="h-full bg-[#0F766E] transition-all duration-300"
              style={{ width: `${summary.humanPercent}%` }}
            />
          )}
          {summary.collaborativePercent > 0 && (
            <div
              className="h-full bg-[#1D4ED8] transition-all duration-300"
              style={{ width: `${summary.collaborativePercent}%` }}
            />
          )}
          {summary.aiPercent > 0 && (
            <div
              className="h-full bg-[#B45309] transition-all duration-300"
              style={{ width: `${summary.aiPercent}%` }}
            />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-[#4B5563]">
          <span className="inline-flex items-center gap-1.5">
            <User className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
            <strong className="text-[#111827] font-medium">Human-led:</strong>
            <span className="font-mono tabular-nums">
              {summary.humanCount} ({summary.humanMinutes} min · {summary.humanPercent}%)
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Handshake className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
            <strong className="text-[#111827] font-medium">Collaborative:</strong>
            <span className="font-mono tabular-nums">
              {summary.collaborativeCount} ({summary.collaborativeMinutes} min ·{' '}
              {summary.collaborativePercent}%)
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Bot className="h-3.5 w-3.5 text-[#B45309]" aria-hidden="true" />
            <strong className="text-[#111827] font-medium">AI-accelerated:</strong>
            <span className="font-mono tabular-nums">
              {summary.aiCount} ({summary.aiMinutes} min · {summary.aiPercent}%)
            </span>
          </span>
        </div>

        {suggestError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]"
          >
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{suggestError}</span>
          </div>
        )}
      </section>

      {/* Main Split: Task Rail + Task Workbench */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left Task List Rail */}
        <aside className="lg:col-span-4 rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#E5E7EB] px-4 py-3.5">
            <h2 className="text-sm font-semibold text-[#111827]">
              Tasks ({plan.tasks.length})
            </h2>
            <span className="text-xs text-[#64748B] font-mono tabular-nums">
              {summary.completedTasks} done
            </span>
          </div>

          <div className="divide-y divide-[#F1F5F9]">
            {plan.tasks.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-[#64748B]">
                No tasks yet. Add your first task below or click Propose Starter Tasks.
              </div>
            ) : (
              plan.tasks.map((task, idx) => {
                const isSelected = task.id === selectedTaskId;
                const meta = DELEGATION_MODE_META[task.mode];
                return (
                  <div
                    key={task.id}
                    className={`flex items-start gap-2.5 px-4 py-3 transition-colors ${
                      isSelected ? 'bg-[#EFF6FF]/60' : 'hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTask(task.id, { completed: !task.completed })
                      }
                      aria-label={
                        task.completed
                          ? `Mark "${task.title}" incomplete`
                          : `Mark "${task.title}" done`
                      }
                      className={`mt-0.5 flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-colors cursor-pointer ${
                        task.completed
                          ? 'border-[#0F766E] bg-[#0F766E] text-white'
                          : 'border-[#CBD5E1] bg-white hover:border-[#64748B]'
                      }`}
                    >
                      {task.completed && <Check className="h-3 w-3" aria-hidden="true" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => setSelectedTaskId(task.id)}
                      className="min-w-0 flex-1 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
                    >
                      <p
                        className={`text-sm font-medium leading-snug ${
                          task.completed
                            ? 'text-[#64748B] line-through'
                            : 'text-[#111827]'
                        }`}
                      >
                        {idx + 1}. {task.title}
                      </p>
                      <p className="mt-1 text-xs text-[#64748B] font-mono tabular-nums">
                        <span className={meta.textClass}>{meta.label}</span>
                        <span aria-hidden="true"> · </span>
                        {task.estimatedMinutes} min
                      </p>
                    </button>

                    <div className="flex shrink-0 items-center gap-0.5 pt-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveTask(task.id, 'up')}
                        aria-label={`Move "${task.title}" up`}
                        className="rounded p-1 text-[#94A3B8] hover:bg-[#E2E8F0] hover:text-[#111827] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === plan.tasks.length - 1}
                        onClick={() => onMoveTask(task.id, 'down')}
                        aria-label={`Move "${task.title}" down`}
                        className="rounded p-1 text-[#94A3B8] hover:bg-[#E2E8F0] hover:text-[#111827] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Add Task Composer */}
          <form
            onSubmit={handleAddTask}
            className="border-t border-[#E5E7EB] bg-[#F8FAFC] p-4 space-y-2.5"
          >
            <p className="text-xs font-medium text-[#374151]">Add a task</p>
            {addError && (
              <p role="alert" className="text-xs text-[#B91C1C]">
                {addError}
              </p>
            )}
            <label htmlFor="new-task-title" className="sr-only">
              New task title
            </label>
            <input
              id="new-task-title"
              type="text"
              placeholder="e.g., Outline key examples"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
            <div className="flex items-center gap-2">
              <label htmlFor="new-task-minutes" className="sr-only">
                Estimated minutes
              </label>
              <input
                id="new-task-minutes"
                type="number"
                min={5}
                max={180}
                step={5}
                value={newMinutes}
                onChange={(e) => setNewMinutes(Number(e.target.value) || 15)}
                className="w-20 rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
              <span className="text-xs text-[#64748B]">min</span>
              <button
                type="submit"
                className="ml-auto inline-flex items-center gap-1 rounded-md bg-[#111827] px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap hover:bg-[#1F2937] cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Task
              </button>
            </div>
          </form>
        </aside>

        {/* Right: Active Task Analysis Workbench */}
        <section
          aria-label="Active task delegation analysis"
          className="lg:col-span-8 space-y-6"
        >
          {!activeTask ? (
            <div className="rounded-xl border border-dashed border-[#CBD5E1] bg-white px-6 py-16 text-center space-y-3">
              <p className="font-display text-xl font-medium text-[#111827]">
                Select or add a task to analyze
              </p>
              <p className="text-sm text-[#4B5563] max-w-md mx-auto">
                Break your project into 4–6 manageable pieces, then examine each one carefully
                before deciding what to keep human-led, co-create, or accelerate with AI.
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-6">
                <div className="space-y-4 border-b border-[#F1F5F9] pb-5">
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-mono text-xs text-[#64748B] tabular-nums">
                      Task {plan.tasks.findIndex((t) => t.id === activeTask.id) + 1} of{' '}
                      {plan.tasks.length}
                    </p>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(activeTask.id)}
                      aria-label={`Delete task "${activeTask.title}"`}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] px-2.5 py-1.5 text-xs font-medium text-[#64748B] hover:border-[#FECACA] hover:bg-[#FEF2F2] hover:text-[#991B1B] shrink-0 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                    <div className="sm:col-span-9">
                      <label
                        htmlFor="task-title-edit"
                        className="block text-xs font-medium text-[#4B5563] mb-1"
                      >
                        Task title
                      </label>
                      <input
                        id="task-title-edit"
                        type="text"
                        value={activeTask.title}
                        onChange={(e) =>
                          onUpdateTask(activeTask.id, { title: e.target.value })
                        }
                        className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm font-semibold text-[#111827] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label
                        htmlFor="task-minutes-edit"
                        className="block text-xs font-medium text-[#4B5563] mb-1"
                      >
                        Minutes
                      </label>
                      <input
                        id="task-minutes-edit"
                        type="number"
                        min={5}
                        max={180}
                        step={5}
                        value={activeTask.estimatedMinutes}
                        onChange={(e) =>
                          onUpdateTask(activeTask.id, {
                            estimatedMinutes: clampMinutes(Number(e.target.value) || 15),
                          })
                        }
                        className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 font-mono text-sm tabular-nums text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="task-desc-edit"
                      className="block text-xs font-medium text-[#4B5563] mb-1"
                    >
                      Task scope
                    </label>
                    <textarea
                      id="task-desc-edit"
                      rows={2}
                      value={activeTask.description}
                      onChange={(e) =>
                        onUpdateTask(activeTask.id, { description: e.target.value })
                      }
                      placeholder="What does finishing this specific task produce?"
                      className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm leading-relaxed text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                    />
                  </div>
                </div>

                {/* Delegation Mode Segmented Control */}
                <div className="space-y-2.5">
                  <p className="text-xs font-medium text-[#374151]">
                    Delegation decision
                  </p>
                  <div
                    role="group"
                    aria-label="Choose delegation mode"
                    className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                  >
                    {MODE_OPTIONS.map(({ id, label, Icon }) => {
                      const active = activeTask.mode === id;
                      const meta = DELEGATION_MODE_META[id];
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onUpdateTask(activeTask.id, { mode: id })}
                          aria-pressed={active}
                          className={`flex items-center justify-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                            active
                              ? `${meta.bgClass} ${meta.borderClass} ${meta.textClass}`
                              : 'border-[#E5E7EB] bg-white text-[#4B5563] hover:bg-[#F8FAFC]'
                          }`}
                        >
                          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-[#64748B]">
                    {DELEGATION_MODE_META[activeTask.mode].description}
                  </p>
                </div>

                {/* Delegation Lens Fields */}
                <div className="grid grid-cols-1 gap-4 pt-2 border-t border-[#F1F5F9] sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="task-skills"
                      className="block text-xs font-medium text-[#374151] mb-1"
                    >
                      Specific skills, knowledge, or AI capabilities needed
                    </label>
                    <textarea
                      id="task-skills"
                      rows={2}
                      value={activeTask.requiredSkills}
                      onChange={(e) =>
                        onUpdateTask(activeTask.id, { requiredSkills: e.target.value })
                      }
                      placeholder="What does doing this well actually require?"
                      className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="task-human"
                      className="block text-xs font-medium text-[#0F766E] mb-1"
                    >
                      Uniquely human strengths
                    </label>
                    <textarea
                      id="task-human"
                      rows={3}
                      value={activeTask.humanStrengths}
                      onChange={(e) =>
                        onUpdateTask(activeTask.id, { humanStrengths: e.target.value })
                      }
                      placeholder="Taste, lived context, voice, ethics, or stakeholder judgment."
                      className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="task-ai"
                      className="block text-xs font-medium text-[#B45309] mb-1"
                    >
                      Strong AI capabilities
                    </label>
                    <textarea
                      id="task-ai"
                      rows={3}
                      value={activeTask.aiCapabilities}
                      onChange={(e) =>
                        onUpdateTask(activeTask.id, { aiCapabilities: e.target.value })
                      }
                      placeholder="Divergent options, synthesis, structuring, critique, or variation drafts."
                      className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#B45309] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="task-collab"
                      className="block text-xs font-medium text-[#1D4ED8] mb-1"
                    >
                      Where collaboration has the most impact
                    </label>
                    <textarea
                      id="task-collab"
                      rows={2}
                      value={activeTask.collaborationImpact}
                      onChange={(e) =>
                        onUpdateTask(activeTask.id, { collaborationImpact: e.target.value })
                      }
                      placeholder="How will you pass work back and forth so the output beats either working alone?"
                      className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label
                      htmlFor="task-rationale"
                      className="block text-xs font-medium text-[#374151] mb-1"
                    >
                      Rationale for this delegation choice
                    </label>
                    <input
                      id="task-rationale"
                      type="text"
                      value={activeTask.rationale}
                      onChange={(e) =>
                        onUpdateTask(activeTask.id, { rationale: e.target.value })
                      }
                      placeholder="One-line summary of why this division of labor fits your goals."
                      className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Per-Task Delegation Coach */}
              <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] px-5 py-3.5">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                    <h3 className="text-sm font-semibold text-[#111827]">
                      Task Coach: challenge assumptions
                    </h3>
                  </div>
                  {activeTask.coachMessages.length === 0 ? (
                    <button
                      type="button"
                      disabled={isCoaching}
                      onClick={() => handleTaskCoach()}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
                    >
                      {isCoaching && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      )}
                      Discuss This Task
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onUpdateTask(activeTask.id, { coachMessages: [] })}
                      className="text-xs text-[#64748B] hover:text-[#111827] cursor-pointer"
                    >
                      Clear thread
                    </button>
                  )}
                </div>

                {activeTask.coachMessages.length > 0 && (
                  <div className="max-h-[300px] overflow-y-auto px-5 py-4 space-y-4">
                    {activeTask.coachMessages.map((msg) => (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${
                          msg.role === 'user' ? 'items-end' : 'items-start'
                        }`}
                      >
                        <span className="mb-1 text-[11px] font-medium text-[#64748B]">
                          {msg.role === 'user' ? 'You' : 'Delegation Coach'}
                        </span>
                        <div
                          className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                            msg.role === 'user'
                              ? 'bg-[#1D4ED8] text-white'
                              : 'bg-[#F3F4F6] text-[#111827]'
                          }`}
                        >
                          {msg.content}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {pendingTaskSuggestions && (
                  <div className="border-t border-[#BFDBFE] bg-[#EFF6FF] px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <span className="font-medium text-[#1E3A8A]">
                      Coach prepared suggested updates for this task’s matrix fields.
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={applyTaskSuggestions}
                        className="font-semibold text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                      >
                        Apply suggestions
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingTaskSuggestions(null)}
                        className="text-[#4B5563] hover:text-[#111827] cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                )}

                {coachError && (
                  <div
                    role="alert"
                    className="border-t border-[#FECACA] bg-[#FEF2F2] px-5 py-3 flex items-start gap-2 text-xs text-[#991B1B]"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{coachError}</span>
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void handleTaskCoach(chatDraft);
                  }}
                  className="border-t border-[#F1F5F9] p-4 flex items-center gap-2.5"
                >
                  <label htmlFor="task-coach-input" className="sr-only">
                    Discuss this task with the Delegation Coach
                  </label>
                  <input
                    id="task-coach-input"
                    type="text"
                    value={chatDraft}
                    onChange={(e) => setChatDraft(e.target.value)}
                    placeholder="Ask a question or explain why you chose this delegation mode…"
                    className="flex-1 rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isCoaching || !chatDraft.trim()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#111827] px-3.5 text-xs font-medium text-white whitespace-nowrap hover:bg-[#1F2937] disabled:opacity-40 cursor-pointer"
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
            </>
          )}
        </section>
      </div>
    </div>
  );
}
