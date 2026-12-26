import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Loader2,
  MessageSquare,
  Send,
} from 'lucide-react';
import { CATEGORY_LABELS } from '../data/catalog';
import type { ChatMessage, ProjectPlan, VisionBrief } from '../types/project';
import { askVisionCoach } from '../utils/coachApi';

interface VisionStepProps {
  plan: ProjectPlan;
  onUpdateVision: (patch: Partial<VisionBrief>) => void;
  onBackToProject: () => void;
  onContinueToDelegation: () => void;
}

const STARTER_PROMPTS = [
  'Ask me questions to clarify what success looks like.',
  'Challenge my scope to make sure this actually fits in 1 hour.',
  'Help me articulate why this project matters to me personally.',
];

type VisionUpdateSuggestions = Partial<
  Pick<
    VisionBrief,
    'audience' | 'deliverableFormat' | 'successCriteria' | 'personalValue' | 'constraints'
  >
>;

const FIELD_LABELS: Record<keyof VisionUpdateSuggestions, string> = {
  audience: 'Audience',
  deliverableFormat: 'Deliverable format',
  successCriteria: 'What success looks like',
  personalValue: 'Why this matters to me',
  constraints: 'Constraints & guardrails',
};

export function VisionStep({
  plan,
  onUpdateVision,
  onBackToProject,
  onContinueToDelegation,
}: VisionStepProps) {
  const [draft, setDraft] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingSuggestions, setPendingSuggestions] = useState<VisionUpdateSuggestions | null>(
    null
  );
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [plan.vision.visionMessages.length, isLoading]);

  const sendMessage = async (text?: string) => {
    const trimmed = text?.trim();
    const isOpening = trimmed === undefined;
    if (!isOpening && !trimmed) return;

    setError(null);
    setIsLoading(true);

    const priorMessages = plan.vision.visionMessages;
    let updatedHistory = priorMessages;

    if (!isOpening && trimmed) {
      const userMsg: ChatMessage = {
        id: `v-user-${Date.now()}`,
        role: 'user',
        content: trimmed,
        timestamp: new Date().toISOString(),
      };
      updatedHistory = [...priorMessages, userMsg];
      onUpdateVision({ visionMessages: updatedHistory });
      setDraft('');
    }

    try {
      const response = await askVisionCoach({
        project: {
          title: plan.title,
          category: plan.category,
          summary: plan.summary,
          targetMinutes: plan.targetMinutes,
        },
        vision: plan.vision,
        history: priorMessages,
        userMessage: trimmed,
      });

      const assistantMsg: ChatMessage = {
        id: `v-asst-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        timestamp: new Date().toISOString(),
      };
      onUpdateVision({ visionMessages: [...updatedHistory, assistantMsg] });

      const cleanSuggestions: VisionUpdateSuggestions = {};
      (Object.keys(FIELD_LABELS) as Array<keyof VisionUpdateSuggestions>).forEach((key) => {
        const value = response.suggestedUpdates?.[key];
        if (typeof value === 'string' && value.trim().length > 0) {
          cleanSuggestions[key] = value.trim();
        }
      });

      if (Object.keys(cleanSuggestions).length > 0) {
        setPendingSuggestions(cleanSuggestions);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the planning coach. You can still edit the Vision Brief directly.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const applySuggestion = (field: keyof VisionUpdateSuggestions) => {
    if (!pendingSuggestions?.[field]) return;
    onUpdateVision({ [field]: pendingSuggestions[field] });
    const next = { ...pendingSuggestions };
    delete next[field];
    setPendingSuggestions(Object.keys(next).length > 0 ? next : null);
  };

  const applyAllSuggestions = () => {
    if (!pendingSuggestions) return;
    onUpdateVision(pendingSuggestions);
    setPendingSuggestions(null);
  };

  const hasVisionBasics =
    plan.vision.successCriteria.trim().length > 0 &&
    plan.vision.personalValue.trim().length > 0;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[#E5E7EB] pb-6 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1.5">
          <p className="text-xs text-[#64748B]">
            Step 2 of 4
            <span aria-hidden="true"> · </span>
            {CATEGORY_LABELS[plan.category]}
            <span aria-hidden="true"> · </span>
            <span className="font-mono tabular-nums">{plan.targetMinutes} min</span>
          </p>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[#111827] text-balance">
            {plan.title || 'Project vision and goals'}
          </h1>
          <p className="text-sm text-[#4B5563] max-w-2xl">
            Have a candid back-and-forth until you have a sharp picture of what success looks like
            and why this project matters to you.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onBackToProject}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3.5 py-2 text-sm font-medium text-[#374151] whitespace-nowrap hover:bg-[#F3F4F6] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Project
          </button>
          <button
            type="button"
            onClick={onContinueToDelegation}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-4 py-2 text-sm font-medium text-white whitespace-nowrap hover:bg-[#1E40AF] cursor-pointer"
          >
            Task Delegation
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Two-Zone Studio */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Conversational Vision Coach */}
        <section
          aria-labelledby="vision-coach-heading"
          className="lg:col-span-7 flex flex-col rounded-xl border border-[#E5E7EB] bg-white overflow-hidden"
        >
          <div className="flex items-center justify-between border-b border-[#E5E7EB] px-5 py-4">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
              <h2 id="vision-coach-heading" className="text-sm font-semibold text-[#111827]">
                Vision Coach
              </h2>
            </div>
            {plan.vision.visionMessages.length > 0 && (
              <button
                type="button"
                onClick={() => onUpdateVision({ visionMessages: [] })}
                className="text-xs font-medium text-[#64748B] hover:text-[#111827] cursor-pointer"
              >
                Clear thread
              </button>
            )}
          </div>

          <div className="min-h-[340px] max-h-[520px] overflow-y-auto px-5 py-5 space-y-5">
            {plan.vision.visionMessages.length === 0 ? (
              <div className="py-8 space-y-5 text-center max-w-md mx-auto">
                <p className="font-display text-xl font-medium text-[#111827]">
                  Invite questions before you plan tasks
                </p>
                <p className="text-sm leading-relaxed text-[#4B5563]">
                  Start a guided conversation to test your assumptions, define observable success
                  criteria, and uncover what makes this project genuinely yours.
                </p>
                <div className="pt-1">
                  <button
                    type="button"
                    disabled={isLoading || !plan.title.trim()}
                    onClick={() => sendMessage()}
                    className="inline-flex items-center gap-2 rounded-md bg-[#1D4ED8] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <MessageSquare className="h-4 w-4" aria-hidden="true" />
                    )}
                    Start Vision Conversation
                  </button>
                </div>
                <div className="pt-3 space-y-2 text-left">
                  <p className="text-xs font-medium text-[#64748B] text-center">
                    Or open with a prompt
                  </p>
                  <div className="flex flex-col gap-2">
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        disabled={isLoading}
                        onClick={() => sendMessage(prompt)}
                        className="rounded-lg border border-[#E5E7EB] bg-[#F8FAFC] px-3.5 py-2 text-left text-xs text-[#374151] transition-colors hover:border-[#94A3B8] hover:bg-white cursor-pointer"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              plan.vision.visionMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <span className="mb-1 text-[11px] font-medium text-[#64748B]">
                    {msg.role === 'user' ? 'You' : 'Vision Coach'}
                  </span>
                  <div
                    className={`max-w-[88%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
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

            {isLoading && (
              <div className="flex items-center gap-2 text-xs text-[#64748B]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1D4ED8]" aria-hidden="true" />
                Thinking through your vision…
              </div>
            )}

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{error}</p>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Pending AI Brief Suggestions */}
          {pendingSuggestions && (
            <div className="border-t border-[#BFDBFE] bg-[#EFF6FF] px-5 py-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-semibold text-[#1E3A8A]">
                  Coach drafted updates for your Vision Brief
                </p>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={applyAllSuggestions}
                    className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                  >
                    Apply all
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingSuggestions(null)}
                    className="text-xs text-[#4B5563] hover:text-[#111827] cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
              <div className="space-y-2">
                {(Object.keys(pendingSuggestions) as Array<keyof VisionUpdateSuggestions>).map(
                  (key) => (
                    <div
                      key={key}
                      className="flex items-start justify-between gap-3 rounded-lg bg-white px-3 py-2 text-xs border border-[#DBEAFE]"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-[#111827]">{FIELD_LABELS[key]}</p>
                        <p className="mt-0.5 text-[#4B5563]">{pendingSuggestions[key]}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => applySuggestion(key)}
                        className="shrink-0 font-medium text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                  )
                )}
              </div>
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(draft);
            }}
            className="border-t border-[#E5E7EB] p-4 flex items-end gap-3"
          >
            <label htmlFor="vision-chat-input" className="sr-only">
              Reply to Vision Coach
            </label>
            <textarea
              id="vision-chat-input"
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void sendMessage(draft);
                }
              }}
              placeholder="Share your thinking, push back on a question, or test an assumption…"
              className="flex-1 resize-none rounded-md border border-[#D1D5DB] bg-white px-3.5 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
            />
            <button
              type="submit"
              disabled={isLoading || !draft.trim()}
              aria-label="Send message to Vision Coach"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-[#111827] px-4 text-sm font-medium text-white whitespace-nowrap shrink-0 hover:bg-[#1F2937] disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              Send
            </button>
          </form>
        </section>

        {/* Right: Editable Vision Brief */}
        <section
          aria-labelledby="vision-brief-heading"
          className="lg:col-span-5 rounded-xl border border-[#E5E7EB] bg-white p-6 space-y-5"
        >
          <div className="flex items-start justify-between gap-4 border-b border-[#F1F5F9] pb-4">
            <div>
              <h2 id="vision-brief-heading" className="font-display text-xl font-semibold text-[#111827]">
                Vision Brief
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B]">
                Edit directly anytime. Saved automatically to this device.
              </p>
            </div>
            {hasVisionBasics && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] whitespace-nowrap">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                Ready
              </span>
            )}
          </div>

          <div className="space-y-4">
            <div>
              <label
                htmlFor="vision-audience"
                className="block text-xs font-medium text-[#374151] mb-1.5"
              >
                Who is this for?
              </label>
              <textarea
                id="vision-audience"
                rows={2}
                value={plan.vision.audience}
                onChange={(e) => onUpdateVision({ audience: e.target.value })}
                placeholder="Specific reader, teammate, listener, or yourself"
                className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm leading-relaxed text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label
                htmlFor="vision-format"
                className="block text-xs font-medium text-[#374151] mb-1.5"
              >
                Deliverable format
              </label>
              <textarea
                id="vision-format"
                rows={2}
                value={plan.vision.deliverableFormat}
                onChange={(e) => onUpdateVision({ deliverableFormat: e.target.value })}
                placeholder="e.g., 3 short posts, 10-slide outline, 1-page guide"
                className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm leading-relaxed text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label
                htmlFor="vision-success"
                className="block text-xs font-medium text-[#374151] mb-1.5"
              >
                What success looks like
              </label>
              <textarea
                id="vision-success"
                rows={4}
                value={plan.vision.successCriteria}
                onChange={(e) => onUpdateVision({ successCriteria: e.target.value })}
                placeholder="Describe a concrete outcome you can actually recognize when you finish."
                className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm leading-relaxed text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label
                htmlFor="vision-value"
                className="block text-xs font-medium text-[#374151] mb-1.5"
              >
                What makes this valuable or meaningful to me
              </label>
              <textarea
                id="vision-value"
                rows={4}
                value={plan.vision.personalValue}
                onChange={(e) => onUpdateVision({ personalValue: e.target.value })}
                placeholder="Why do you care about doing this project well—beyond simply finishing it?"
                className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm leading-relaxed text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div>
              <label
                htmlFor="vision-constraints"
                className="block text-xs font-medium text-[#374151] mb-1.5"
              >
                Constraints &amp; guardrails
              </label>
              <textarea
                id="vision-constraints"
                rows={3}
                value={plan.vision.constraints}
                onChange={(e) => onUpdateVision({ constraints: e.target.value })}
                placeholder="Time cap, accuracy standards, voice rules, or what to leave out"
                className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm leading-relaxed text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
