import { useState } from 'react';
import { AlertCircle, Loader2, Send, Sparkles } from 'lucide-react';
import type { ChatMessage, PersonalPolicyState } from '../types/project';
import { askPolicyPartner } from '../utils/coachApi';

interface PolicyPartnerPanelProps {
  policy: PersonalPolicyState;
  onUpdateMessages: (messages: ChatMessage[]) => void;
  onAddConsiderationAsIssue: (text: string) => void;
}

const PERSPECTIVE_LENSES = [
  'Skeptical reader',
  'Client or employer',
  'Affected community',
  'Future self',
  'Privacy reviewer',
];

const STARTER_PROMPTS = [
  'Stress-test my data boundaries for subtle privacy risks.',
  'Which stakeholder perspective am I overlooking here?',
  'Challenge my disclosure rules from a skeptical reader’s view.',
  'Help me weigh speed vs. transparency in a workplace deadline.',
];

export function PolicyPartnerPanel({
  policy,
  onUpdateMessages,
  onAddConsiderationAsIssue,
}: PolicyPartnerPanelProps) {
  const [perspective, setPerspective] = useState<string>(PERSPECTIVE_LENSES[0]);
  const [draftInput, setDraftInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [latestSuggestion, setLatestSuggestion] = useState<string>('');

  const sendMessage = async (text?: string) => {
    const trimmed = (text ?? draftInput).trim();
    if (!trimmed && policy.partnerMessages.length > 0) return;

    setError(null);
    setIsSending(true);
    setLatestSuggestion('');

    const nextHistory: ChatMessage[] = trimmed
      ? [
          ...policy.partnerMessages,
          {
            id: `pol-u-${Date.now()}`,
            role: 'user',
            content: trimmed,
            timestamp: new Date().toISOString(),
          },
        ]
      : policy.partnerMessages;

    if (trimmed) {
      onUpdateMessages(nextHistory);
      setDraftInput('');
    }

    try {
      const response = await askPolicyPartner({
        policy,
        history: nextHistory,
        userMessage: trimmed || undefined,
        perspective,
      });

      const assistantMsg: ChatMessage = {
        id: `pol-a-${Date.now()}`,
        role: 'assistant',
        content: response.reply,
        timestamp: new Date().toISOString(),
      };
      onUpdateMessages([...nextHistory, assistantMsg]);
      if (response.suggestedConsideration?.trim()) {
        setLatestSuggestion(response.suggestedConsideration.trim());
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Could not reach the thinking partner right now.'
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <aside
      aria-label="Ethical Thinking Partner"
      className="rounded-xl border border-[#E5E7EB] bg-white p-5 space-y-4 lg:sticky lg:top-20 no-print"
    >
      <div className="border-b border-[#F1F5F9] pb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-[#111827]">
            Ethical Thinking Partner
          </h2>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[#64748B]">
          Explore dilemmas, trade-offs, and overlooked perspectives grounded in your draft policy.
        </p>
      </div>

      {/* Message thread */}
      <div className="max-h-[340px] space-y-3 overflow-y-auto pr-1">
        {policy.partnerMessages.length === 0 ? (
          <p className="text-xs leading-relaxed text-[#64748B]">
            Pick a question below or type a dilemma to examine your guidelines from multiple
            viewpoints.
          </p>
        ) : (
          policy.partnerMessages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-lg px-3.5 py-2.5 text-xs leading-relaxed ${
                msg.role === 'user'
                  ? 'ml-6 bg-[#111827] text-white'
                  : 'mr-2 border border-[#E2E8F0] bg-[#F8FAFC] text-[#111827]'
              }`}
            >
              {msg.content}
            </div>
          ))
        )}
      </div>

      {/* Optional suggested ethical consideration */}
      {latestSuggestion && (
        <div className="rounded-lg border border-[#BFDBFE] bg-[#EFF6FF]/60 p-3 space-y-2">
          <p className="text-[11px] font-semibold text-[#1E3A8A]">
            Suggested consideration
          </p>
          <p className="text-xs leading-relaxed text-[#1E3A8A]">{latestSuggestion}</p>
          <button
            type="button"
            onClick={() => {
              onAddConsiderationAsIssue(latestSuggestion);
              setLatestSuggestion('');
            }}
            className="text-[11px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
          >
            + Add to Ethical Issues
          </button>
        </div>
      )}

      {/* Perspective lens selector */}
      <div className="space-y-1">
        <label htmlFor="policy-lens-select" className="block text-[11px] font-medium text-[#64748B]">
          Explore through lens
        </label>
        <select
          id="policy-lens-select"
          value={perspective}
          onChange={(e) => setPerspective(e.target.value)}
          className="w-full rounded-md border border-[#D1D5DB] bg-white px-2.5 py-1.5 text-xs text-[#111827] focus:border-[#1D4ED8] focus:outline-none"
        >
          {PERSPECTIVE_LENSES.map((lens) => (
            <option key={lens} value={lens}>
              {lens}
            </option>
          ))}
        </select>
      </div>

      {/* Starter perspective prompts */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-medium text-[#64748B]">Quick prompts</p>
        <div className="flex flex-col gap-1.5">
          {STARTER_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={isSending}
              onClick={() => sendMessage(prompt)}
              className="rounded-md border border-[#E5E7EB] bg-white px-2.5 py-1.5 text-left text-[11px] leading-snug text-[#374151] transition-colors hover:bg-[#F8FAFC] hover:text-[#111827] disabled:opacity-50 cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs text-[#991B1B]"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendMessage();
        }}
        className="space-y-2 border-t border-[#F1F5F9] pt-3"
      >
        <label htmlFor="policy-partner-input" className="sr-only">
          Ask the Ethical Thinking Partner
        </label>
        <textarea
          id="policy-partner-input"
          rows={3}
          value={draftInput}
          onChange={(e) => setDraftInput(e.target.value)}
          placeholder="Describe a gray area or stakeholder dilemma…"
          className="w-full rounded-md border border-[#D1D5DB] px-3 py-2 text-xs leading-relaxed text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none"
        />
        <button
          type="submit"
          disabled={isSending || !draftInput.trim()}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-md bg-[#1D4ED8] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50 cursor-pointer"
        >
          {isSending ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          Explore Perspective
        </button>
      </form>
    </aside>
  );
}
