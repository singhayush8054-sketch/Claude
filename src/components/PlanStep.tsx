import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Circle,
  Copy,
  Download,
  FileText,
  Loader2,
  Printer,
  Sparkles,
} from 'lucide-react';
import { CATEGORY_LABELS, DELEGATION_MODE_META } from '../data/catalog';
import type {
  CoachReflection,
  PersonalPolicyState,
  PrimarySection,
  ProjectPlan,
} from '../types/project';
import { requestPlanReflection } from '../utils/coachApi';
import { calculatePolicyCompleteness } from '../utils/policyLogic';
import {
  calculateDelegationSummary,
  calculateFourDProgress,
  calculatePlanReadiness,
  exportPlanToMarkdown,
} from '../utils/projectLogic';

interface PlanStepProps {
  plan: ProjectPlan;
  policy: PersonalPolicyState;
  onSaveReflection: (reflection: CoachReflection) => void;
  onOpenExportModal: () => void;
  onJumpToSection: (section: PrimarySection) => void;
}

function downloadFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function PlanStep({
  plan,
  policy,
  onSaveReflection,
  onOpenExportModal,
  onJumpToSection,
}: PlanStepProps) {
  const [isReviewing, setIsReviewing] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [copiedNotice, setCopiedNotice] = useState(false);

  const summary = calculateDelegationSummary(plan.tasks, plan.targetMinutes);
  const readiness = calculatePlanReadiness(plan);
  const progress = calculateFourDProgress(plan);
  const policyStatus = calculatePolicyCompleteness(policy);

  const safeSlug = (plan.title || 'project-blueprint')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);

  const handleCopyMarkdown = async () => {
    const md = exportPlanToMarkdown(plan);
    try {
      await navigator.clipboard.writeText(md);
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 2000);
    } catch {
      onOpenExportModal();
    }
  };

  const handleDownloadMarkdown = () => {
    downloadFile(
      exportPlanToMarkdown(plan),
      `${safeSlug || 'project-blueprint'}.md`,
      'text/markdown;charset=utf-8'
    );
  };

  const handleDownloadJson = () => {
    downloadFile(
      JSON.stringify(plan, null, 2),
      `${safeSlug || 'project-blueprint'}.json`,
      'application/json;charset=utf-8'
    );
  };

  const handleRequestReview = async () => {
    setReviewError(null);
    setIsReviewing(true);
    try {
      const reflection = await requestPlanReflection(plan);
      onSaveReflection(reflection);
    } catch (err) {
      setReviewError(
        err instanceof Error ? err.message : 'Could not generate a coaching review right now.'
      );
    } finally {
      setIsReviewing(false);
    }
  };

  const readinessItems = [
    { done: readiness.hasProject, label: 'Project selected and summarized' },
    { done: readiness.hasVisionSuccess, label: 'Success criteria defined' },
    { done: readiness.hasVisionMeaning, label: 'Personal value articulated' },
    { done: readiness.hasTasks, label: 'Major tasks broken down' },
    { done: readiness.hasFullDelegationAnalysis, label: 'Every task analyzed (Human / AI / Collab)' },
    { done: readiness.hasDiscernmentLab, label: 'Expert Discernment comparison refined' },
    { done: readiness.hasExecutionLoops, label: 'Description–Discernment loop executed' },
    { done: readiness.hasDiligenceStatement, label: 'Diligence Statement attached' },
  ];

  const diligenceVisible =
    plan.diligence.attachedToProject && plan.diligence.statementDraft.trim().length > 0;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Toolbar */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between no-print">
        <div className="space-y-1">
          <p className="text-xs text-[#64748B]">
            Module 6 of 6 · Complete 4D Project Blueprint
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827]">
            Your unified project blueprint
          </h1>
          <p className="text-sm text-[#4B5563]">
            Combines Delegation, Expert Discernment, Description–Discernment Execution Loops, and
            your attached Diligence Statement.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCopyMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-xs font-medium text-[#111827] whitespace-nowrap hover:bg-[#F3F4F6] cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            {copiedNotice ? 'Copied' : 'Copy Markdown'}
          </button>
          <button
            type="button"
            onClick={onOpenExportModal}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-xs font-medium text-[#111827] whitespace-nowrap hover:bg-[#F3F4F6] cursor-pointer"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            Preview Export
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-xs font-medium text-[#111827] whitespace-nowrap hover:bg-[#F3F4F6] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            .md
          </button>
          <button
            type="button"
            onClick={handleDownloadJson}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-xs font-medium text-[#111827] whitespace-nowrap hover:bg-[#F3F4F6] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            JSON
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#111827] px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap hover:bg-[#1F2937] cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
            Print
          </button>
        </div>
      </div>

      {/* Checklist Bar */}
      <section
        aria-label="Blueprint completeness checklist"
        className="rounded-xl border border-[#E5E7EB] bg-white p-5 no-print"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F1F5F9]">
          <h2 className="text-sm font-semibold text-[#111827]">
            Merged curriculum checklist
          </h2>
          <span className="font-mono text-xs text-[#64748B] tabular-nums">
            {readiness.completedMilestones} of {readiness.totalMilestones} complete ·{' '}
            {progress.completedModules} of 4 modules finished
          </span>
        </div>
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {readinessItems.map((item) => (
            <div key={item.label} className="flex items-center gap-2 text-xs text-[#374151]">
              {item.done ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F766E]" aria-hidden="true" />
              ) : (
                <Circle className="h-4 w-4 shrink-0 text-[#CBD5E1]" aria-hidden="true" />
              )}
              <span className={item.done ? 'text-[#111827]' : 'text-[#64748B]'}>
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* Printable Blueprint Sheet */}
      <article className="print-sheet rounded-xl border border-[#E5E7EB] bg-white p-6 sm:p-10 space-y-10">
        {/* Document Header */}
        <header className="border-b border-[#E5E7EB] pb-6 space-y-3">
          <p className="text-xs text-[#64748B]">
            {CATEGORY_LABELS[plan.category]}
            <span aria-hidden="true"> · </span>
            <span className="font-mono tabular-nums">{plan.targetMinutes} min target</span>
            <span aria-hidden="true"> · </span>
            <span className="font-mono tabular-nums">{summary.totalMinutes} min planned</span>
            <span aria-hidden="true"> · </span>
            <span className="font-mono tabular-nums">
              {progress.executionLoopCount} {progress.executionLoopCount === 1 ? 'loop' : 'loops'}
            </span>
            <span aria-hidden="true"> · </span>
            <span>Updated {new Date(plan.updatedAt).toLocaleDateString()}</span>
          </p>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-[#111827] text-balance">
            {plan.title || 'Untitled Project Blueprint'}
          </h2>
          <p className="text-base leading-relaxed text-[#4B5563] max-w-3xl">
            {plan.summary || 'Add a concise project summary in 1. Delegation.'}
          </p>

          {diligenceVisible && plan.diligence.placement === 'metadata' && (
            <div className="mt-4 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1">
              <p className="text-[11px] font-semibold text-[#111827]">
                Diligence Statement (Metadata)
              </p>
              <p className="text-xs leading-relaxed text-[#374151]">
                {plan.diligence.statementDraft}
              </p>
            </div>
          )}
        </header>

        {/* 01. Vision & Goals */}
        <section className="space-y-4">
          <h3 className="font-display text-xl font-semibold text-[#111827]">
            01. Vision &amp; goals
          </h3>
          <dl className="grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-[#64748B]">Audience</dt>
              <dd className="mt-1 text-sm leading-relaxed text-[#111827]">
                {plan.vision.audience || 'Not yet specified.'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#64748B]">Deliverable format</dt>
              <dd className="mt-1 text-sm leading-relaxed text-[#111827]">
                {plan.vision.deliverableFormat || 'Not yet specified.'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#64748B]">What success looks like</dt>
              <dd className="mt-1 text-sm leading-relaxed text-[#111827]">
                {plan.vision.successCriteria || 'Not yet defined.'}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-[#64748B]">Why this matters to me</dt>
              <dd className="mt-1 text-sm leading-relaxed text-[#111827]">
                {plan.vision.personalValue || 'Not yet articulated.'}
              </dd>
            </div>
          </dl>
        </section>

        {/* 02. Task Breakdown & Delegation */}
        <section className="space-y-5 border-t border-[#E5E7EB] pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-xl font-semibold text-[#111827]">
              02. Task breakdown &amp; delegation
            </h3>
            <p className="text-xs font-mono text-[#64748B] tabular-nums">
              Human {summary.humanPercent}% · Collab {summary.collaborativePercent}% · AI{' '}
              {summary.aiPercent}%
            </p>
          </div>

          {plan.tasks.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              No tasks added yet. Visit{' '}
              <button
                type="button"
                onClick={() => onJumpToSection('delegation')}
                className="font-medium text-[#1D4ED8] hover:underline cursor-pointer"
              >
                1. Delegation
              </button>{' '}
              to map your tasks.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[#E5E7EB] text-xs font-medium text-[#64748B]">
                    <th className="py-2.5 pr-4">#</th>
                    <th className="py-2.5 pr-4">Task &amp; rationale</th>
                    <th className="py-2.5 pr-4 whitespace-nowrap">Mode</th>
                    <th className="py-2.5 pr-4 text-right whitespace-nowrap">Minutes</th>
                    <th className="py-2.5 text-right whitespace-nowrap">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F1F5F9]">
                  {plan.tasks.map((task, idx) => {
                    const meta = DELEGATION_MODE_META[task.mode];
                    return (
                      <tr key={task.id} className="align-top">
                        <td className="py-3.5 pr-4 font-mono text-xs text-[#64748B] tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 pr-4 space-y-1">
                          <p className="font-medium text-[#111827]">{task.title}</p>
                          {task.rationale && (
                            <p className="text-xs text-[#4B5563]">{task.rationale}</p>
                          )}
                        </td>
                        <td className={`py-3.5 pr-4 text-xs font-medium whitespace-nowrap ${meta.textClass}`}>
                          {meta.label}
                        </td>
                        <td className="py-3.5 pr-4 text-right font-mono text-xs tabular-nums text-[#111827]">
                          {task.estimatedMinutes}
                        </td>
                        <td className="py-3.5 text-right text-xs text-[#64748B] whitespace-nowrap">
                          {task.completed ? 'Done' : 'Planned'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* 03. Expert Discernment Lab Summary */}
        <section className="space-y-4 border-t border-[#E5E7EB] pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-xl font-semibold text-[#111827]">
              03. Expert Discernment Lab
            </h3>
            <button
              type="button"
              onClick={() => onJumpToSection('discernment')}
              className="no-print text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Open lab
            </button>
          </div>

          {plan.discernmentLab.explanations.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              Compare three explanations in your area of expertise to record your discernment findings here.
            </p>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-[#64748B]">
                Domain: <strong className="font-medium text-[#111827]">{plan.discernmentLab.domainTopic}</strong>
                {plan.discernmentLab.specificAspect && (
                  <>
                    <span aria-hidden="true"> · </span>
                    Aspect: <strong className="font-medium text-[#111827]">{plan.discernmentLab.specificAspect}</strong>
                  </>
                )}
              </p>

              {(plan.discernmentLab.strongestReason || plan.discernmentLab.weakestReason) && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
                  {plan.discernmentLab.strongestReason && (
                    <div>
                      <p className="text-xs font-semibold text-[#0F766E]">Why strongest worked</p>
                      <p className="mt-1 text-[#374151]">{plan.discernmentLab.strongestReason}</p>
                    </div>
                  )}
                  {plan.discernmentLab.weakestReason && (
                    <div>
                      <p className="text-xs font-semibold text-[#991B1B]">What weakest missed</p>
                      <p className="mt-1 text-[#374151]">{plan.discernmentLab.weakestReason}</p>
                    </div>
                  )}
                </div>
              )}

              {plan.discernmentLab.improvedVersion && (
                <div className="rounded-lg bg-[#EFF6FF]/60 border border-[#BFDBFE] p-4 space-y-1">
                  <p className="text-xs font-semibold text-[#1E3A8A]">Improved explanation</p>
                  <p className="text-sm leading-relaxed text-[#111827]">
                    {plan.discernmentLab.improvedVersion}
                  </p>
                </div>
              )}

              {plan.discernmentLab.reflection.discernmentLesson && (
                <p className="text-sm text-[#4B5563]">
                  <strong className="font-medium text-[#111827]">Key lesson:</strong>{' '}
                  {plan.discernmentLab.reflection.discernmentLesson}
                </p>
              )}
            </div>
          )}
        </section>

        {/* 04. Execution Loops & Final Outputs */}
        <section className="space-y-4 border-t border-[#E5E7EB] pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-xl font-semibold text-[#111827]">
              04. Execution loops &amp; final outputs
            </h3>
            <button
              type="button"
              onClick={() => onJumpToSection('execution')}
              className="no-print text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Open execution workbench
            </button>
          </div>

          {progress.executionLoopCount === 0 && progress.finalizedTaskCount === 0 ? (
            <p className="text-sm text-[#64748B]">
              Run Description–Discernment loops on your planned tasks in Module 3 to capture final outputs here.
            </p>
          ) : (
            <div className="space-y-4">
              {plan.tasks.map((task, idx) => {
                const record = plan.execution.taskRecords[task.id];
                if (!record || (record.iterations.length === 0 && !record.finalIntegratedOutput.trim())) {
                  return null;
                }
                return (
                  <div
                    key={task.id}
                    className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] p-4 space-y-2"
                  >
                    <p className="text-xs text-[#64748B] font-mono tabular-nums">
                      Task {idx + 1} · {record.iterations.length}{' '}
                      {record.iterations.length === 1 ? 'loop' : 'loops'}
                    </p>
                    <p className="text-sm font-semibold text-[#111827]">{task.title}</p>
                    {record.finalIntegratedOutput.trim() && (
                      <p className="text-sm leading-relaxed text-[#374151] whitespace-pre-wrap">
                        {record.finalIntegratedOutput}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* 05. Mentor Review */}
        <section className="space-y-4 border-t border-[#E5E7EB] pt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-xl font-semibold text-[#111827]">
              05. Mentor review &amp; blind spots
            </h3>
            <button
              type="button"
              disabled={isReviewing || plan.tasks.length === 0}
              onClick={handleRequestReview}
              className="no-print inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3.5 py-1.5 text-xs font-medium text-[#111827] whitespace-nowrap hover:bg-[#F3F4F6] disabled:opacity-50 cursor-pointer"
            >
              {isReviewing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
              )}
              {plan.reflection ? 'Refresh Review' : 'Generate Coaching Review'}
            </button>
          </div>

          {reviewError && (
            <div
              role="alert"
              className="no-print flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{reviewError}</span>
            </div>
          )}

          {plan.reflection ? (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-[#374151]">
                {plan.reflection.summary}
              </p>
              {plan.reflection.blindSpots.length > 0 && (
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#4B5563]">
                  {plan.reflection.blindSpots.map((spot) => (
                    <li key={spot}>{spot}</li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <p className="text-sm text-[#64748B]">
              Run a mentor review to surface over-delegation risks and blind spots across your full plan.
            </p>
          )}
        </section>

        {/* 06. Diligence Statement (Footer or Appendix) */}
        {diligenceVisible && plan.diligence.placement !== 'metadata' && (
          <section className="space-y-3 border-t border-[#E5E7EB] pt-8">
            <h3 className="font-display text-xl font-semibold text-[#111827]">
              {plan.diligence.placement === 'appendix'
                ? '06. Appendix: Diligence Statement'
                : '06. Diligence Statement'}
            </h3>
            <p className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-5 text-sm leading-relaxed text-[#374151]">
              {plan.diligence.statementDraft}
            </p>
          </section>
        )}

        {/* Personal AI Policy Link */}
        <section className="space-y-2 border-t border-[#E5E7EB] pt-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="font-display text-lg font-semibold text-[#111827]">
              Governing Personal AI Policy ({policy.versionLabel || 'v1.0'})
            </h3>
            <button
              type="button"
              onClick={() => onJumpToSection('policy')}
              className="no-print text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Open policy studio
            </button>
          </div>
          <p className="text-xs leading-relaxed text-[#4B5563]">
            {policy.ownerName || 'My Practice'}
            {policy.fieldAndRole ? ` · ${policy.fieldAndRole}` : ''} —{' '}
            <span className="font-mono tabular-nums">
              {policyStatus.completedSections} of {policyStatus.totalSections}
            </span>{' '}
            policy sections ready, with{' '}
            <span className="font-mono tabular-nums">{policy.attributionTemplates.length}</span>{' '}
            reusable disclosure template{policy.attributionTemplates.length === 1 ? '' : 's'}.
          </p>
        </section>
      </article>
    </div>
  );
}
