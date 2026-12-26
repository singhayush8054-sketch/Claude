import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { EXAMPLE_DILIGENCE_STATEMENT } from '../data/catalog';
import type {
  DiligencePlacement,
  DiligenceReflections,
  DiligenceState,
  ProjectPlan,
} from '../types/project';
import { draftDiligenceStatement } from '../utils/coachApi';
import { calculateFourDProgress } from '../utils/projectLogic';

interface DiligenceViewProps {
  plan: ProjectPlan;
  onUpdateDiligence: (patch: Partial<DiligenceState>) => void;
  onOpenPolicy: () => void;
  onContinueToBlueprint: () => void;
}

const PLACEMENT_OPTIONS: Array<{ id: DiligencePlacement; label: string }> = [
  { id: 'footer', label: 'Project Footer' },
  { id: 'appendix', label: 'Appendix' },
  { id: 'metadata', label: 'Top Metadata' },
];

export function DiligenceView({
  plan,
  onUpdateDiligence,
  onOpenPolicy,
  onContinueToBlueprint,
}: DiligenceViewProps) {
  const { diligence } = plan;
  const progress = calculateFourDProgress(plan);
  const [isDrafting, setIsDrafting] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);

  const updateReflection = (patch: Partial<DiligenceReflections>) => {
    onUpdateDiligence({
      reflections: { ...diligence.reflections, ...patch },
    });
  };

  const handleDraftStatement = async () => {
    setDraftError(null);
    setIsDrafting(true);
    try {
      const response = await draftDiligenceStatement({
        plan: {
          title: plan.title,
          category: plan.category,
          summary: plan.summary,
          vision: plan.vision,
          tasks: plan.tasks,
        },
        executionLoopCount: progress.executionLoopCount,
        reflections: diligence.reflections,
      });
      onUpdateDiligence({
        statementDraft: response.statementDraft,
        updatedAt: new Date().toISOString(),
      });
    } catch (err) {
      setDraftError(
        err instanceof Error ? err.message : 'Could not draft the diligence statement.'
      );
    } finally {
      setIsDrafting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#E5E7EB] pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs text-[#64748B]">
            Module 4 of 6 · Creating a Diligence Statement
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827] text-balance">
            Acknowledge AI honestly and own the work
          </h1>
          <p className="text-sm text-[#4B5563] max-w-2xl">
            Reflect across Creation, Transparency, and Deployment Diligence, draft a statement
            tailored to your project, and attach it directly to your saved blueprint.
          </p>
        </div>

        <button
          type="button"
          onClick={onContinueToBlueprint}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-[#1E40AF] cursor-pointer"
        >
          Personal AI Policy
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Step 1: Reference Example */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-[#111827]">
            01. Anatomy of a strong diligence statement
          </h2>
        </div>
        <p className="rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-4 text-sm italic leading-relaxed text-[#374151]">
          “{EXAMPLE_DILIGENCE_STATEMENT}”
        </p>
        <p className="text-xs text-[#64748B]">
          Strong statements name what AI helped with, how you reviewed and verified outputs, any
          context-specific care taken, and your unambiguous ownership of the final product.
        </p>
      </section>

      {/* Step 2: Reflect across 3 Diligence Pillars */}
      <section className="space-y-5">
        <h2 className="font-display text-2xl font-semibold text-[#111827]">
          02. Reflect on your AI collaboration
        </h2>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          {/* Creation Diligence */}
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#111827]">
              Creation Diligence
            </h3>
            <div>
              <label htmlFor="dil-systems" className="block text-xs font-medium text-[#374151] mb-1">
                Which AI systems did you choose and why?
              </label>
              <textarea
                id="dil-systems"
                rows={3}
                value={diligence.reflections.aiSystemsChosen}
                onChange={(e) => updateReflection({ aiSystemsChosen: e.target.value })}
                className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="dil-data" className="block text-xs font-medium text-[#374151] mb-1">
                What data or context did you share?
              </label>
              <textarea
                id="dil-data"
                rows={3}
                value={diligence.reflections.dataShared}
                onChange={(e) => updateReflection({ dataShared: e.target.value })}
                className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="dil-privacy" className="block text-xs font-medium text-[#374151] mb-1">
                Any privacy, security, or ethical considerations?
              </label>
              <textarea
                id="dil-privacy"
                rows={3}
                value={diligence.reflections.privacyEthics}
                onChange={(e) => updateReflection({ privacyEthics: e.target.value })}
                className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>

          {/* Transparency Diligence */}
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#111827]">
              Transparency Diligence
            </h3>
            <div>
              <label htmlFor="dil-audience" className="block text-xs font-medium text-[#374151] mb-1">
                Who is your audience &amp; what disclosure do they expect?
              </label>
              <textarea
                id="dil-audience"
                rows={4}
                value={diligence.reflections.audienceExpectations}
                onChange={(e) => updateReflection({ audienceExpectations: e.target.value })}
                className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="dil-contrib" className="block text-xs font-medium text-[#374151] mb-1">
                How specifically did AI contribute to each task?
              </label>
              <textarea
                id="dil-contrib"
                rows={4}
                value={diligence.reflections.aiContributions}
                onChange={(e) => updateReflection({ aiContributions: e.target.value })}
                className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>

          {/* Deployment Diligence */}
          <div className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4">
            <h3 className="font-display text-lg font-semibold text-[#111827]">
              Deployment Diligence
            </h3>
            <div>
              <label htmlFor="dil-verify" className="block text-xs font-medium text-[#374151] mb-1">
                What steps verified accuracy &amp; appropriateness?
              </label>
              <textarea
                id="dil-verify"
                rows={3}
                value={diligence.reflections.verificationSteps}
                onChange={(e) => updateReflection({ verificationSteps: e.target.value })}
                className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="dil-standards" className="block text-xs font-medium text-[#374151] mb-1">
                How did you enforce your quality standards?
              </label>
              <textarea
                id="dil-standards"
                rows={3}
                value={diligence.reflections.qualityStandards}
                onChange={(e) => updateReflection({ qualityStandards: e.target.value })}
                className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="dil-own" className="block text-xs font-medium text-[#374151] mb-1">
                What responsibility are you taking for the final result?
              </label>
              <textarea
                id="dil-own"
                rows={3}
                value={diligence.reflections.responsibilityTaken}
                onChange={(e) => updateReflection({ responsibilityTaken: e.target.value })}
                className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Step 3 & 4: Draft, Place & Attach */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#111827]">
              03. Draft &amp; attach your project statement
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              Drafted from your actual tasks ({plan.tasks.length}), execution loops ({progress.executionLoopCount}), and reflections above.{' '}
              <button
                type="button"
                onClick={onOpenPolicy}
                className="font-medium text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Browse policy templates
              </button>
            </p>
          </div>
          <button
            type="button"
            disabled={isDrafting}
            onClick={handleDraftStatement}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#111827] px-4 py-2 text-xs font-medium text-white whitespace-nowrap hover:bg-[#1F2937] disabled:opacity-50 cursor-pointer"
          >
            {isDrafting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {diligence.statementDraft ? 'Regenerate Draft' : 'Co-Draft Statement'}
          </button>
        </div>

        {draftError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{draftError}</span>
          </div>
        )}

        <div>
          <label
            htmlFor="diligence-statement-draft"
            className="sr-only"
          >
            Your Diligence Statement
          </label>
          <textarea
            id="diligence-statement-draft"
            rows={5}
            value={diligence.statementDraft}
            onChange={(e) =>
              onUpdateDiligence({
                statementDraft: e.target.value,
                updatedAt: new Date().toISOString(),
              })
            }
            placeholder="Write or co-draft your transparent AI diligence statement here…"
            className="w-full rounded-md border border-[#D1D5DB] bg-white px-4 py-3 text-sm leading-relaxed text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
          />
        </div>

        <div className="flex flex-col gap-4 border-t border-[#F1F5F9] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#4B5563]">Placement:</span>
            <div className="inline-flex items-center gap-1 rounded-lg bg-[#F1F5F9] p-1">
              {PLACEMENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onUpdateDiligence({ placement: opt.id })}
                  aria-pressed={diligence.placement === opt.id}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium cursor-pointer ${
                    diligence.placement === opt.id
                      ? 'bg-white text-[#111827] shadow-sm'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={!diligence.statementDraft.trim()}
            onClick={() =>
              onUpdateDiligence({ attachedToProject: !diligence.attachedToProject })
            }
            className={`inline-flex items-center justify-center gap-1.5 rounded-md border px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors disabled:opacity-40 cursor-pointer ${
              diligence.attachedToProject
                ? 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E]'
                : 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]'
            }`}
          >
            {diligence.attachedToProject && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
            {diligence.attachedToProject ? 'Attached to Blueprint' : 'Attach to Blueprint'}
          </button>
        </div>
      </section>
    </div>
  );
}
