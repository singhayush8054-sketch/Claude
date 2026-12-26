import { useRef, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Copy,
  Download,
  Loader2,
  Plus,
  Printer,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DISCLOSURE_LEVEL_META,
  POLICY_POSTURE_META,
  SAMPLE_PERSONAL_POLICY,
  createEmptyPolicy,
} from '../data/policyCatalog';
import type {
  DisclosureLevel,
  PersonalPolicyState,
  PolicyContextPosture,
} from '../types/project';
import { draftPolicySummary } from '../utils/coachApi';
import {
  calculatePolicyCompleteness,
  exportPolicyToMarkdown,
  parseImportedPolicy,
} from '../utils/policyLogic';
import { PolicyPartnerPanel } from './PolicyPartnerPanel';

interface PolicyViewProps {
  policy: PersonalPolicyState;
  onUpdatePolicy: (
    updater: (current: PersonalPolicyState) => PersonalPolicyState
  ) => void;
  onApplyTemplateToDiligence: (templateText: string) => void;
  onContinueToBlueprint: () => void;
}

type PolicyTab =
  | 'standards'
  | 'ethics'
  | 'stakeholders'
  | 'disclosure'
  | 'charter';

const POLICY_TABS: Array<{ id: PolicyTab; label: string }> = [
  { id: 'standards', label: '1. Standards & Data' },
  { id: 'ethics', label: '2. Quality & Ethics' },
  { id: 'stakeholders', label: '3. Stakeholders' },
  { id: 'disclosure', label: '4. Disclosure & Templates' },
  { id: 'charter', label: '5. Charter & Export' },
];

function downloadPolicyFile(content: string, filename: string, mimeType: string) {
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

export function PolicyView({
  policy,
  onUpdatePolicy,
  onApplyTemplateToDiligence,
  onContinueToBlueprint,
}: PolicyViewProps) {
  const [activeTab, setActiveTab] = useState<PolicyTab>('standards');
  const [isDraftingCharter, setIsDraftingCharter] = useState(false);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [appliedId, setAppliedId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const completeness = calculatePolicyCompleteness(policy);
  const policyMarkdown = exportPolicyToMarkdown(policy);

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  const handleGenerateCharter = async () => {
    setDraftError(null);
    setIsDraftingCharter(true);
    try {
      const response = await draftPolicySummary({ policy });
      onUpdatePolicy((curr) => ({
        ...curr,
        synthesizedPolicyDraft: response.synthesizedPolicyDraft,
      }));
    } catch (err) {
      setDraftError(
        err instanceof Error ? err.message : 'Could not generate policy charter.'
      );
    } finally {
      setIsDraftingCharter(false);
    }
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = parseImportedPolicy(text);
      if (!parsed.ok) {
        setImportError(parsed.error);
        return;
      }
      onUpdatePolicy(() => parsed.policy);
    } catch {
      setImportError('Could not read the selected file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleAddContext = () => {
    onUpdatePolicy((curr) => ({
      ...curr,
      contextStandards: [
        ...curr.contextStandards,
        {
          id: `ctx-${Date.now()}`,
          contextName: '',
          posture: 'conditional',
          approvedUses: '',
          boundaries: '',
          humanRole: '',
        },
      ],
    }));
  };

  const handleAddEthicalIssue = (presetIssue = '') => {
    onUpdatePolicy((curr) => ({
      ...curr,
      ethicalIssues: [
        ...curr.ethicalIssues,
        {
          id: `eth-${Date.now()}`,
          issue: presetIssue,
          whyItMatters: '',
          mitigationHabit: '',
        },
      ],
    }));
    if (presetIssue) setActiveTab('ethics');
  };

  const handleAddCriterion = () => {
    onUpdatePolicy((curr) => ({
      ...curr,
      decisionCriteria: [
        ...curr.decisionCriteria,
        {
          id: `crit-${Date.now()}`,
          question: '',
          guidance: '',
        },
      ],
    }));
  };

  const handleAddStakeholder = () => {
    onUpdatePolicy((curr) => ({
      ...curr,
      stakeholders: [
        ...curr.stakeholders,
        {
          id: `stk-${Date.now()}`,
          group: '',
          caresAbout: '',
          riskIfMisused: '',
          protection: '',
        },
      ],
    }));
  };

  const handleAddDisclosureRule = () => {
    onUpdatePolicy((curr) => ({
      ...curr,
      disclosureRules: [
        ...curr.disclosureRules,
        {
          id: `disc-${Date.now()}`,
          context: '',
          level: 'standard',
          placement: '',
          rationale: '',
        },
      ],
    }));
  };

  const handleAddTemplate = () => {
    onUpdatePolicy((curr) => ({
      ...curr,
      attributionTemplates: [
        ...curr.attributionTemplates,
        {
          id: `tpl-${Date.now()}`,
          name: 'Custom Attribution Template',
          useCase: '',
          templateText: '',
        },
      ],
    }));
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#E5E7EB] pb-6 md:flex-row md:items-end md:justify-between no-print">
        <div className="space-y-1.5">
          <p className="text-xs text-[#64748B]">
            Module 5 of 6 · Personal AI Policy ·{' '}
            <span className="font-mono tabular-nums">
              {completeness.completedSections} of {completeness.totalSections} sections ready
            </span>
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827] text-balance">
            Define your responsible AI guidelines
          </h1>
          <p className="text-sm text-[#4B5563] max-w-2xl">
            Set practical standards across personal and professional contexts, draw clear data
            boundaries, weigh ethical trade-offs from multiple perspectives, and keep reusable
            disclosure templates ready. This policy applies across all saved projects.
          </p>
        </div>

        <button
          type="button"
          onClick={onContinueToBlueprint}
          className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-[#1E40AF] cursor-pointer"
        >
          View Complete Blueprint
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Policy Scope & Identity Card */}
      <section className="rounded-xl border border-[#E5E7EB] bg-white p-5 sm:p-6 space-y-4 no-print">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="md:col-span-4">
            <label htmlFor="policy-owner" className="block text-xs font-medium text-[#374151] mb-1">
              Policy name / owner
            </label>
            <input
              id="policy-owner"
              type="text"
              value={policy.ownerName}
              onChange={(e) =>
                onUpdatePolicy((curr) => ({ ...curr, ownerName: e.target.value }))
              }
              placeholder="e.g., My Personal Practice"
              className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <div className="md:col-span-6">
            <label htmlFor="policy-role" className="block text-xs font-medium text-[#374151] mb-1">
              Field, role &amp; primary activities
            </label>
            <input
              id="policy-role"
              type="text"
              value={policy.fieldAndRole}
              onChange={(e) =>
                onUpdatePolicy((curr) => ({ ...curr, fieldAndRole: e.target.value }))
              }
              placeholder="e.g., Product design, civic research, newsletter writing"
              className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <div className="md:col-span-2">
            <label htmlFor="policy-version" className="block text-xs font-medium text-[#374151] mb-1">
              Version
            </label>
            <input
              id="policy-version"
              type="text"
              value={policy.versionLabel}
              onChange={(e) =>
                onUpdatePolicy((curr) => ({ ...curr, versionLabel: e.target.value }))
              }
              placeholder="v1.0"
              className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 font-mono text-sm text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
        </div>
        <div>
          <label htmlFor="policy-scope" className="block text-xs font-medium text-[#374151] mb-1">
            Scope summary
          </label>
          <textarea
            id="policy-scope"
            rows={2}
            value={policy.scopeSummary}
            onChange={(e) =>
              onUpdatePolicy((curr) => ({ ...curr, scopeSummary: e.target.value }))
            }
            placeholder="Describe where this policy applies across your personal and professional life."
            className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>
      </section>

      {/* Main Two-Column Studio Layout */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left 8 Columns: Structured Policy Builder Tabs */}
        <div className="lg:col-span-8 space-y-6">
          {/* Tab Strip */}
          <div
            role="tablist"
            aria-label="Personal AI Policy sections"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#E5E7EB]/60 p-1 no-print"
          >
            {POLICY_TABS.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white text-[#111827] shadow-sm'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* TAB 1: Context Standards & Sensitive Data Boundaries */}
          {activeTab === 'standards' && (
            <div className="space-y-6">
              <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#111827]">
                      Collaboration standards by context
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Decide when AI is encouraged, conditional, or kept strictly human-only.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddContext}
                    className="inline-flex items-center gap-1 rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Context
                  </button>
                </div>

                <div className="space-y-4">
                  {policy.contextStandards.map((ctx, idx) => {
                    const meta = POLICY_POSTURE_META[ctx.posture];
                    return (
                      <div
                        key={ctx.id}
                        className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC]/60 p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-semibold text-[#64748B] tabular-nums">
                            Context {idx + 1} · <span className={meta.textClass}>{meta.label}</span>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdatePolicy((curr) => ({
                                ...curr,
                                contextStandards: curr.contextStandards.filter(
                                  (c) => c.id !== ctx.id
                                ),
                              }))
                            }
                            aria-label={`Remove context ${ctx.contextName || idx + 1}`}
                            className="inline-flex items-center gap-1 text-[11px] text-[#64748B] hover:text-[#991B1B] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Remove
                          </button>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                          <div className="sm:col-span-8">
                            <label className="block text-[11px] font-medium text-[#374151] mb-1">
                              Context name
                            </label>
                            <input
                              type="text"
                              value={ctx.contextName}
                              onChange={(e) =>
                                onUpdatePolicy((curr) => ({
                                  ...curr,
                                  contextStandards: curr.contextStandards.map((c) =>
                                    c.id === ctx.id ? { ...c, contextName: e.target.value } : c
                                  ),
                                }))
                              }
                              placeholder="e.g., Client proposals"
                              className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-sm text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <label className="block text-[11px] font-medium text-[#374151] mb-1">
                              Posture
                            </label>
                            <select
                              value={ctx.posture}
                              onChange={(e) =>
                                onUpdatePolicy((curr) => ({
                                  ...curr,
                                  contextStandards: curr.contextStandards.map((c) =>
                                    c.id === ctx.id
                                      ? {
                                          ...c,
                                          posture: e.target.value as PolicyContextPosture,
                                        }
                                      : c
                                  ),
                                }))
                              }
                              className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-sm text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                            >
                              <option value="allow">Encouraged</option>
                              <option value="conditional">Conditional</option>
                              <option value="prohibit">Human only</option>
                            </select>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                          <div>
                            <label className="block text-[11px] font-medium text-[#374151] mb-1">
                              Approved uses
                            </label>
                            <textarea
                              rows={4}
                              value={ctx.approvedUses}
                              onChange={(e) =>
                                onUpdatePolicy((curr) => ({
                                  ...curr,
                                  contextStandards: curr.contextStandards.map((c) =>
                                    c.id === ctx.id ? { ...c, approvedUses: e.target.value } : c
                                  ),
                                }))
                              }
                              className="w-full rounded-md border border-[#D1D5DB] bg-white px-2.5 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-[#374151] mb-1">
                              Clear boundaries
                            </label>
                            <textarea
                              rows={4}
                              value={ctx.boundaries}
                              onChange={(e) =>
                                onUpdatePolicy((curr) => ({
                                  ...curr,
                                  contextStandards: curr.contextStandards.map((c) =>
                                    c.id === ctx.id ? { ...c, boundaries: e.target.value } : c
                                  ),
                                }))
                              }
                              className="w-full rounded-md border border-[#D1D5DB] bg-white px-2.5 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-[#374151] mb-1">
                              Required human role
                            </label>
                            <textarea
                              rows={4}
                              value={ctx.humanRole}
                              onChange={(e) =>
                                onUpdatePolicy((curr) => ({
                                  ...curr,
                                  contextStandards: curr.contextStandards.map((c) =>
                                    c.id === ctx.id ? { ...c, humanRole: e.target.value } : c
                                  ),
                                }))
                              }
                              className="w-full rounded-md border border-[#D1D5DB] bg-white px-2.5 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4">
                <div className="border-b border-[#F1F5F9] pb-3">
                  <h2 className="font-display text-xl font-semibold text-[#111827]">
                    Sensitive &amp; confidential data boundaries
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Define clear red lines for what never leaves your private devices vs. what needs
                    redaction first.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="pol-never-share" className="block text-xs font-semibold text-[#991B1B] mb-1">
                      Never share with AI
                    </label>
                    <textarea
                      id="pol-never-share"
                      rows={4}
                      value={policy.dataBoundaries.neverShare}
                      onChange={(e) =>
                        onUpdatePolicy((curr) => ({
                          ...curr,
                          dataBoundaries: { ...curr.dataBoundaries, neverShare: e.target.value },
                        }))
                      }
                      className="w-full rounded-md border border-[#FECACA] bg-[#FEF2F2]/40 px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#991B1B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="pol-anonymize" className="block text-xs font-semibold text-[#B45309] mb-1">
                      Anonymize or redact first
                    </label>
                    <textarea
                      id="pol-anonymize"
                      rows={4}
                      value={policy.dataBoundaries.anonymizeFirst}
                      onChange={(e) =>
                        onUpdatePolicy((curr) => ({
                          ...curr,
                          dataBoundaries: {
                            ...curr.dataBoundaries,
                            anonymizeFirst: e.target.value,
                          },
                        }))
                      }
                      className="w-full rounded-md border border-[#FDE68A] bg-[#FFFBEB]/40 px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#B45309] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="pol-safe" className="block text-xs font-semibold text-[#0F766E] mb-1">
                      Safe to share freely
                    </label>
                    <textarea
                      id="pol-safe"
                      rows={3}
                      value={policy.dataBoundaries.safeToShare}
                      onChange={(e) =>
                        onUpdatePolicy((curr) => ({
                          ...curr,
                          dataBoundaries: { ...curr.dataBoundaries, safeToShare: e.target.value },
                        }))
                      }
                      className="w-full rounded-md border border-[#99F6E4] bg-[#F0FDFA]/40 px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#0F766E] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="pol-check" className="block text-xs font-semibold text-[#111827] mb-1">
                      Pre-prompt gut check
                    </label>
                    <textarea
                      id="pol-check"
                      rows={3}
                      value={policy.dataBoundaries.prePromptCheck}
                      onChange={(e) =>
                        onUpdatePolicy((curr) => ({
                          ...curr,
                          dataBoundaries: {
                            ...curr.dataBoundaries,
                            prePromptCheck: e.target.value,
                          },
                        }))
                      }
                      className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: Quality Control, Ethical Issues & Decision Criteria */}
          {activeTab === 'ethics' && (
            <div className="space-y-6">
              <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4">
                <div className="border-b border-[#F1F5F9] pb-3">
                  <h2 className="font-display text-xl font-semibold text-[#111827]">
                    Quality control for AI-assisted work
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Guardrails that keep factual accuracy, authentic voice, and personal sign-off intact.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <label htmlFor="pol-verify" className="block text-xs font-semibold text-[#111827] mb-1">
                      Verification steps
                    </label>
                    <textarea
                      id="pol-verify"
                      rows={4}
                      value={policy.qualityControls.verificationSteps}
                      onChange={(e) =>
                        onUpdatePolicy((curr) => ({
                          ...curr,
                          qualityControls: {
                            ...curr.qualityControls,
                            verificationSteps: e.target.value,
                          },
                        }))
                      }
                      className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="pol-voice" className="block text-xs font-semibold text-[#111827] mb-1">
                      Voice &amp; originality check
                    </label>
                    <textarea
                      id="pol-voice"
                      rows={4}
                      value={policy.qualityControls.voiceOriginalityCheck}
                      onChange={(e) =>
                        onUpdatePolicy((curr) => ({
                          ...curr,
                          qualityControls: {
                            ...curr.qualityControls,
                            voiceOriginalityCheck: e.target.value,
                          },
                        }))
                      }
                      className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="pol-signoff" className="block text-xs font-semibold text-[#111827] mb-1">
                      Final sign-off criteria
                    </label>
                    <textarea
                      id="pol-signoff"
                      rows={4}
                      value={policy.qualityControls.signOffCriteria}
                      onChange={(e) =>
                        onUpdatePolicy((curr) => ({
                          ...curr,
                          qualityControls: {
                            ...curr.qualityControls,
                            signOffCriteria: e.target.value,
                          },
                        }))
                      }
                      className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                </div>
              </section>

              <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#111827]">
                      Ethical issues relevant to your field
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Name recurring risks and the concrete habits that reduce them.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleAddEthicalIssue()}
                    className="inline-flex items-center gap-1 rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Issue
                  </button>
                </div>

                <div className="space-y-3">
                  {policy.ethicalIssues.map((item, idx) => (
                    <div
                      key={item.id}
                      className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC]/60 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={item.issue}
                          onChange={(e) =>
                            onUpdatePolicy((curr) => ({
                              ...curr,
                              ethicalIssues: curr.ethicalIssues.map((el) =>
                                el.id === item.id ? { ...el, issue: e.target.value } : el
                              ),
                            }))
                          }
                          placeholder={`Ethical issue ${idx + 1}`}
                          className="flex-1 rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-sm font-medium text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePolicy((curr) => ({
                              ...curr,
                              ethicalIssues: curr.ethicalIssues.filter((el) => el.id !== item.id),
                            }))
                          }
                          aria-label={`Remove ethical issue ${item.issue || idx + 1}`}
                          className="p-1.5 text-[#64748B] hover:text-[#991B1B] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label className="block text-[11px] font-medium text-[#374151] mb-1">
                            Why it matters
                          </label>
                          <textarea
                            rows={3}
                            value={item.whyItMatters}
                            onChange={(e) =>
                              onUpdatePolicy((curr) => ({
                                ...curr,
                                ethicalIssues: curr.ethicalIssues.map((el) =>
                                  el.id === item.id
                                    ? { ...el, whyItMatters: e.target.value }
                                    : el
                                ),
                              }))
                            }
                            className="w-full rounded-md border border-[#D1D5DB] bg-white px-2.5 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-medium text-[#374151] mb-1">
                            Mitigation habit
                          </label>
                          <textarea
                            rows={3}
                            value={item.mitigationHabit}
                            onChange={(e) =>
                              onUpdatePolicy((curr) => ({
                                ...curr,
                                ethicalIssues: curr.ethicalIssues.map((el) =>
                                  el.id === item.id
                                    ? { ...el, mitigationHabit: e.target.value }
                                    : el
                                ),
                              }))
                            }
                            className="w-full rounded-md border border-[#D1D5DB] bg-white px-2.5 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#111827]">
                      Decision-making criteria for ethical dilemmas
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Tests you run when a shortcut feels tempting or rules seem gray.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddCriterion}
                    className="inline-flex items-center gap-1 rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Criterion
                  </button>
                </div>

                <div className="space-y-3">
                  {policy.decisionCriteria.map((crit, idx) => (
                    <div
                      key={crit.id}
                      className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC]/60 p-4 space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={crit.question}
                          onChange={(e) =>
                            onUpdatePolicy((curr) => ({
                              ...curr,
                              decisionCriteria: curr.decisionCriteria.map((c) =>
                                c.id === crit.id ? { ...c, question: e.target.value } : c
                              ),
                            }))
                          }
                          placeholder={`Decision question ${idx + 1}`}
                          className="flex-1 rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-sm font-medium text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onUpdatePolicy((curr) => ({
                              ...curr,
                              decisionCriteria: curr.decisionCriteria.filter(
                                (c) => c.id !== crit.id
                              ),
                            }))
                          }
                          aria-label={`Remove criterion ${idx + 1}`}
                          className="p-1.5 text-[#64748B] hover:text-[#991B1B] cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                      <textarea
                        rows={2}
                        value={crit.guidance}
                        onChange={(e) =>
                          onUpdatePolicy((curr) => ({
                            ...curr,
                            decisionCriteria: curr.decisionCriteria.map((c) =>
                              c.id === crit.id ? { ...c, guidance: e.target.value } : c
                            ),
                          }))
                        }
                        placeholder="Rule of thumb for resolving this dilemma…"
                        className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: Stakeholder Perspectives */}
          {activeTab === 'stakeholders' && (
            <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
                <div>
                  <h2 className="font-display text-xl font-semibold text-[#111827]">
                    Stakeholder perspectives
                  </h2>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    Examine how your AI interactions affect readers, colleagues, clients, and the
                    people represented in your work.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddStakeholder}
                  className="inline-flex items-center gap-1 rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Stakeholder
                </button>
              </div>

              <div className="space-y-4">
                {policy.stakeholders.map((stk, idx) => (
                  <div
                    key={stk.id}
                    className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC]/60 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={stk.group}
                        onChange={(e) =>
                          onUpdatePolicy((curr) => ({
                            ...curr,
                            stakeholders: curr.stakeholders.map((s) =>
                              s.id === stk.id ? { ...s, group: e.target.value } : s
                            ),
                          }))
                        }
                        placeholder={`Stakeholder group ${idx + 1}`}
                        className="flex-1 rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-sm font-semibold text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onUpdatePolicy((curr) => ({
                            ...curr,
                            stakeholders: curr.stakeholders.filter((s) => s.id !== stk.id),
                          }))
                        }
                        aria-label={`Remove stakeholder ${stk.group || idx + 1}`}
                        className="p-1.5 text-[#64748B] hover:text-[#991B1B] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="block text-[11px] font-medium text-[#374151] mb-1">
                          What they care about
                        </label>
                        <textarea
                          rows={3}
                          value={stk.caresAbout}
                          onChange={(e) =>
                            onUpdatePolicy((curr) => ({
                              ...curr,
                              stakeholders: curr.stakeholders.map((s) =>
                                s.id === stk.id ? { ...s, caresAbout: e.target.value } : s
                              ),
                            }))
                          }
                          className="w-full rounded-md border border-[#D1D5DB] bg-white px-2.5 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#374151] mb-1">
                          Risk if AI is misused
                        </label>
                        <textarea
                          rows={3}
                          value={stk.riskIfMisused}
                          onChange={(e) =>
                            onUpdatePolicy((curr) => ({
                              ...curr,
                              stakeholders: curr.stakeholders.map((s) =>
                                s.id === stk.id ? { ...s, riskIfMisused: e.target.value } : s
                              ),
                            }))
                          }
                          className="w-full rounded-md border border-[#D1D5DB] bg-white px-2.5 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-medium text-[#374151] mb-1">
                          How this policy protects them
                        </label>
                        <textarea
                          rows={3}
                          value={stk.protection}
                          onChange={(e) =>
                            onUpdatePolicy((curr) => ({
                              ...curr,
                              stakeholders: curr.stakeholders.map((s) =>
                                s.id === stk.id ? { ...s, protection: e.target.value } : s
                              ),
                            }))
                          }
                          className="w-full rounded-md border border-[#D1D5DB] bg-white px-2.5 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* TAB 4: Disclosure Matrix, Templates & Escalation Criteria */}
          {activeTab === 'disclosure' && (
            <div className="space-y-6">
              <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#111827]">
                      Disclosure rules by context
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Match transparency depth to audience expectations and stakes.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddDisclosureRule}
                    className="inline-flex items-center gap-1 rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Rule
                  </button>
                </div>

                <div className="space-y-3">
                  {policy.disclosureRules.map((rule, idx) => (
                    <div
                      key={rule.id}
                      className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC]/60 p-4 space-y-3"
                    >
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 items-end">
                        <div className="sm:col-span-8">
                          <label className="block text-[11px] font-medium text-[#374151] mb-1">
                            Context
                          </label>
                          <input
                            type="text"
                            value={rule.context}
                            onChange={(e) =>
                              onUpdatePolicy((curr) => ({
                                ...curr,
                                disclosureRules: curr.disclosureRules.map((r) =>
                                  r.id === rule.id ? { ...r, context: e.target.value } : r
                                ),
                              }))
                            }
                            className="w-full rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                          />
                        </div>
                        <div className="sm:col-span-3">
                          <label className="block text-[11px] font-medium text-[#374151] mb-1">
                            Disclosure level
                          </label>
                          <select
                            value={rule.level}
                            onChange={(e) =>
                              onUpdatePolicy((curr) => ({
                                ...curr,
                                disclosureRules: curr.disclosureRules.map((r) =>
                                  r.id === rule.id
                                    ? { ...r, level: e.target.value as DisclosureLevel }
                                    : r
                                ),
                              }))
                            }
                            className="w-full rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                          >
                            <option value="none">None needed</option>
                            <option value="minimal">Minimal</option>
                            <option value="standard">Standard</option>
                            <option value="detailed">Detailed</option>
                          </select>
                        </div>
                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              onUpdatePolicy((curr) => ({
                                ...curr,
                                disclosureRules: curr.disclosureRules.filter(
                                  (r) => r.id !== rule.id
                                ),
                              }))
                            }
                            aria-label={`Remove disclosure rule ${idx + 1}`}
                            className="p-1.5 text-[#64748B] hover:text-[#991B1B] cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                        <div className="sm:col-span-5">
                          <label className="block text-[11px] font-medium text-[#374151] mb-1">
                            Placement
                          </label>
                          <input
                            type="text"
                            value={rule.placement}
                            onChange={(e) =>
                              onUpdatePolicy((curr) => ({
                                ...curr,
                                disclosureRules: curr.disclosureRules.map((r) =>
                                  r.id === rule.id ? { ...r, placement: e.target.value } : r
                                ),
                              }))
                            }
                            className="w-full rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                          />
                        </div>
                        <div className="sm:col-span-7">
                          <label className="block text-[11px] font-medium text-[#374151] mb-1">
                            Rationale
                          </label>
                          <textarea
                            rows={2}
                            value={rule.rationale}
                            onChange={(e) =>
                              onUpdatePolicy((curr) => ({
                                ...curr,
                                disclosureRules: curr.disclosureRules.map((r) =>
                                  r.id === rule.id ? { ...r, rationale: e.target.value } : r
                                ),
                              }))
                            }
                            placeholder="Why this disclosure level fits…"
                            className="w-full rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs leading-relaxed text-[#374151] focus:border-[#1D4ED8] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-3">
                <label
                  htmlFor="pol-detailed-criteria"
                  className="block font-display text-lg font-semibold text-[#111827]"
                >
                  When more detailed disclosure is required
                </label>
                <p className="text-xs text-[#64748B]">
                  Explicit escalation triggers for moving from a short note to full attribution and
                  verification methods.
                </p>
                <textarea
                  id="pol-detailed-criteria"
                  rows={4}
                  value={policy.detailedDisclosureCriteria}
                  onChange={(e) =>
                    onUpdatePolicy((curr) => ({
                      ...curr,
                      detailedDisclosureCriteria: e.target.value,
                    }))
                  }
                  className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-sm leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                />
              </section>

              <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#F1F5F9] pb-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-[#111827]">
                      Attribution &amp; transparency templates
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Copy directly into any deliverable or send straight to your current project’s
                      Diligence Statement.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleAddTemplate}
                    className="inline-flex items-center gap-1 rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Template
                  </button>
                </div>

                <div className="space-y-4">
                  {policy.attributionTemplates.map((tpl) => (
                    <div
                      key={tpl.id}
                      className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC]/60 p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <input
                          type="text"
                          value={tpl.name}
                          onChange={(e) =>
                            onUpdatePolicy((curr) => ({
                              ...curr,
                              attributionTemplates: curr.attributionTemplates.map((t) =>
                                t.id === tpl.id ? { ...t, name: e.target.value } : t
                              ),
                            }))
                          }
                          className="flex-1 min-w-[200px] rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-sm font-semibold text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => copyText(tpl.id, tpl.templateText)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1 text-[11px] font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                          >
                            {copiedId === tpl.id ? (
                              <Check className="h-3 w-3 text-[#0F766E]" aria-hidden="true" />
                            ) : (
                              <Copy className="h-3 w-3" aria-hidden="true" />
                            )}
                            {copiedId === tpl.id ? 'Copied' : 'Copy'}
                          </button>
                          <button
                            type="button"
                            disabled={!tpl.templateText.trim()}
                            onClick={() => {
                              onApplyTemplateToDiligence(tpl.templateText);
                              setAppliedId(tpl.id);
                              setTimeout(
                                () => setAppliedId((prev) => (prev === tpl.id ? null : prev)),
                                2000
                              );
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2.5 py-1 text-[11px] font-semibold text-[#1D4ED8] hover:bg-[#DBEAFE] disabled:opacity-50 cursor-pointer"
                          >
                            {appliedId === tpl.id ? 'Sent to Diligence' : 'Use in Diligence'}
                          </button>
                        </div>
                      </div>
                      <input
                        type="text"
                        value={tpl.useCase}
                        onChange={(e) =>
                          onUpdatePolicy((curr) => ({
                            ...curr,
                            attributionTemplates: curr.attributionTemplates.map((t) =>
                              t.id === tpl.id ? { ...t, useCase: e.target.value } : t
                            ),
                          }))
                        }
                        placeholder="Best suited for…"
                        className="w-full rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs text-[#4B5563] focus:border-[#1D4ED8] focus:outline-none"
                      />
                      <textarea
                        rows={4}
                        value={tpl.templateText}
                        onChange={(e) =>
                          onUpdatePolicy((curr) => ({
                            ...curr,
                            attributionTemplates: curr.attributionTemplates.map((t) =>
                              t.id === tpl.id ? { ...t, templateText: e.target.value } : t
                            ),
                          }))
                        }
                        className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-xs leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 5: Unified Charter, Synthesis & Export */}
          {activeTab === 'charter' && (
            <div className="space-y-6">
              <section className="rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-4 no-print">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <h2 className="font-display text-xl font-semibold text-[#111827]">
                      Synthesize executive policy charter
                    </h2>
                    <p className="text-xs text-[#64748B] mt-0.5">
                      Turn your structured rules into one crisp first-person statement for your site
                      or handbook.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isDraftingCharter}
                    onClick={handleGenerateCharter}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#111827] px-3.5 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0 hover:bg-[#1F2937] disabled:opacity-50 cursor-pointer"
                  >
                    {isDraftingCharter ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    {policy.synthesizedPolicyDraft ? 'Regenerate Charter' : 'Draft Policy Charter'}
                  </button>
                </div>

                {draftError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-xs text-[#991B1B]"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{draftError}</span>
                  </div>
                )}

                <textarea
                  rows={6}
                  value={policy.synthesizedPolicyDraft}
                  onChange={(e) =>
                    onUpdatePolicy((curr) => ({
                      ...curr,
                      synthesizedPolicyDraft: e.target.value,
                    }))
                  }
                  placeholder="Write or generate a concise executive summary of your Personal AI Policy here…"
                  className="w-full rounded-md border border-[#D1D5DB] px-4 py-3 text-sm leading-relaxed text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => copyText('full-md', policyMarkdown)}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      {copiedId === 'full-md' ? 'Copied Markdown' : 'Copy Markdown'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadPolicyFile(
                          policyMarkdown,
                          'personal-ai-policy.md',
                          'text/markdown;charset=utf-8'
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      .md
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadPolicyFile(
                          JSON.stringify(policy, null, 2),
                          'personal-ai-policy.json',
                          'application/json;charset=utf-8'
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      JSON
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3 py-1.5 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      Import
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/json,.json"
                      onChange={handleImportFile}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#111827] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#1F2937] cursor-pointer"
                    >
                      <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                      Print
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdatePolicy(() => SAMPLE_PERSONAL_POLICY)}
                      className="inline-flex items-center gap-1 text-xs text-[#4B5563] hover:text-[#111827] cursor-pointer"
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Load Sample
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdatePolicy(() => createEmptyPolicy())}
                      className="text-xs text-[#991B1B] hover:underline cursor-pointer"
                    >
                      Clear Policy
                    </button>
                  </div>
                </div>

                {importError && (
                  <p role="alert" className="text-xs text-[#991B1B]">
                    {importError}
                  </p>
                )}
              </section>

              {/* Printable Formatted Policy Sheet */}
              <article className="print-sheet rounded-xl border border-[#E5E7EB] bg-white p-6 sm:p-8 space-y-6">
                <header className="border-b border-[#E5E7EB] pb-4 space-y-1.5">
                  <p className="font-mono text-xs text-[#64748B] tabular-nums">
                    Personal AI Policy · {policy.versionLabel || 'v1.0'} · Updated{' '}
                    {new Date(policy.updatedAt).toLocaleDateString()}
                  </p>
                  <h2 className="font-display text-2xl font-semibold text-[#111827]">
                    {policy.ownerName || 'My Practice'}
                  </h2>
                  {policy.fieldAndRole && (
                    <p className="text-sm text-[#4B5563]">{policy.fieldAndRole}</p>
                  )}
                </header>

                {policy.scopeSummary && (
                  <p className="text-sm leading-relaxed text-[#374151]">{policy.scopeSummary}</p>
                )}

                {policy.synthesizedPolicyDraft.trim() && (
                  <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-1.5">
                    <h3 className="text-xs font-semibold text-[#111827]">
                      Executive Policy Charter
                    </h3>
                    <p className="text-xs leading-relaxed text-[#374151] whitespace-pre-wrap">
                      {policy.synthesizedPolicyDraft}
                    </p>
                  </div>
                )}

                {policy.contextStandards.length > 0 && (
                  <div className="space-y-2 border-t border-[#F1F5F9] pt-4">
                    <h3 className="font-display text-lg font-semibold text-[#111827]">
                      1. Collaboration Standards
                    </h3>
                    <ul className="space-y-2 text-xs leading-relaxed text-[#374151]">
                      {policy.contextStandards.map((ctx) => (
                        <li key={ctx.id}>
                          <strong className="font-semibold text-[#111827]">
                            {ctx.contextName}
                          </strong>{' '}
                          ({POLICY_POSTURE_META[ctx.posture].label}): {ctx.approvedUses}{' '}
                          {ctx.boundaries && <span>Boundary: {ctx.boundaries}</span>}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 border-t border-[#F1F5F9] pt-4 sm:grid-cols-2 text-xs leading-relaxed">
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#111827] mb-1">
                      2. Data Boundaries
                    </h3>
                    <p className="text-[#374151]">
                      <strong className="text-[#991B1B]">Never share:</strong>{' '}
                      {policy.dataBoundaries.neverShare || '—'}
                    </p>
                    <p className="mt-1.5 text-[#374151]">
                      <strong className="text-[#B45309]">Anonymize first:</strong>{' '}
                      {policy.dataBoundaries.anonymizeFirst || '—'}
                    </p>
                  </div>
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#111827] mb-1">
                      3. Quality Control
                    </h3>
                    <p className="text-[#374151]">
                      {policy.qualityControls.verificationSteps || '—'}
                    </p>
                    {policy.qualityControls.signOffCriteria && (
                      <p className="mt-1.5 text-[#374151]">
                        <strong className="text-[#111827]">Sign-off:</strong>{' '}
                        {policy.qualityControls.signOffCriteria}
                      </p>
                    )}
                  </div>
                </div>

                {(policy.ethicalIssues.length > 0 || policy.decisionCriteria.length > 0) && (
                  <div className="space-y-3 border-t border-[#F1F5F9] pt-4 text-xs leading-relaxed">
                    <h3 className="font-display text-lg font-semibold text-[#111827]">
                      4. Ethical Issues &amp; Dilemma Criteria
                    </h3>
                    {policy.ethicalIssues.length > 0 && (
                      <ul className="list-disc pl-4 space-y-1 text-[#374151]">
                        {policy.ethicalIssues.map((item) => (
                          <li key={item.id}>
                            <strong className="text-[#111827]">{item.issue}:</strong>{' '}
                            {item.mitigationHabit || item.whyItMatters}
                          </li>
                        ))}
                      </ul>
                    )}
                    {policy.decisionCriteria.length > 0 && (
                      <ul className="space-y-1 text-[#374151]">
                        {policy.decisionCriteria.map((crit) => (
                          <li key={crit.id}>
                            <strong className="text-[#111827]">{crit.question}</strong>{' '}
                            {crit.guidance}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}

                {policy.stakeholders.length > 0 && (
                  <div className="space-y-2 border-t border-[#F1F5F9] pt-4">
                    <h3 className="font-display text-lg font-semibold text-[#111827]">
                      5. Stakeholder Perspectives
                    </h3>
                    <ul className="space-y-1.5 text-xs leading-relaxed text-[#374151]">
                      {policy.stakeholders.map((s) => (
                        <li key={s.id}>
                          <strong className="text-[#111827]">{s.group}:</strong>{' '}
                          {s.protection || s.caresAbout}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {(policy.disclosureRules.length > 0 ||
                  policy.detailedDisclosureCriteria.trim() ||
                  policy.attributionTemplates.length > 0) && (
                  <div className="space-y-3 border-t border-[#F1F5F9] pt-4 text-xs leading-relaxed">
                    <h3 className="font-display text-lg font-semibold text-[#111827]">
                      6. Disclosure &amp; Attribution
                    </h3>
                    {policy.disclosureRules.length > 0 && (
                      <ul className="space-y-1 text-[#374151]">
                        {policy.disclosureRules.map((rule) => (
                          <li key={rule.id}>
                            <strong className="text-[#111827]">{rule.context}</strong> —{' '}
                            <span className={DISCLOSURE_LEVEL_META[rule.level].textClass}>
                              {DISCLOSURE_LEVEL_META[rule.level].label}
                            </span>{' '}
                            ({rule.placement})
                          </li>
                        ))}
                      </ul>
                    )}
                    {policy.detailedDisclosureCriteria.trim() && (
                      <p className="text-[#374151]">
                        <strong className="text-[#111827]">Detailed disclosure triggers:</strong>{' '}
                        {policy.detailedDisclosureCriteria}
                      </p>
                    )}
                    {policy.attributionTemplates.length > 0 && (
                      <div className="space-y-2">
                        {policy.attributionTemplates.map((tpl) => (
                          <blockquote
                            key={tpl.id}
                            className="rounded-md border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[#374151]"
                          >
                            <span className="block font-semibold text-[#111827] mb-0.5">
                              {tpl.name}
                            </span>
                            {tpl.templateText}
                          </blockquote>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            </div>
          )}
        </div>

        {/* Right 4 Columns: Ethical Thinking Partner */}
        <div className="lg:col-span-4">
          <PolicyPartnerPanel
            policy={policy}
            onUpdateMessages={(partnerMessages) =>
              onUpdatePolicy((curr) => ({ ...curr, partnerMessages }))
            }
            onAddConsiderationAsIssue={(text) => handleAddEthicalIssue(text)}
          />
        </div>
      </div>
    </div>
  );
}
