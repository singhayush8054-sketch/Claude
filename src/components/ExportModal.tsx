import { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import type { ProjectPlan } from '../types/project';
import { exportPlanToMarkdown } from '../utils/projectLogic';

interface ExportModalProps {
  isOpen: boolean;
  plan: ProjectPlan;
  onClose: () => void;
}

export function ExportModal({ isOpen, plan, onClose }: ExportModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const markdown = exportPlanToMarkdown(plan);
  const safeSlug = (plan.title || 'project-plan')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(markdown);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: textarea already selectable
    }
  };

  const handleDownload = () => {
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeSlug || 'project-plan'}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111827]/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-xl border border-[#E5E7EB] bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
          <h2 id="export-modal-title" className="font-display text-xl font-semibold text-[#111827]">
            Markdown Export Preview
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export preview"
            className="rounded-md p-1.5 text-[#64748B] hover:bg-[#F3F4F6] hover:text-[#111827] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 bg-[#F8FAFC]">
          <label htmlFor="markdown-preview-area" className="sr-only">
            Generated Markdown project plan
          </label>
          <textarea
            id="markdown-preview-area"
            readOnly
            value={markdown}
            rows={18}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white p-4 font-mono text-xs leading-relaxed text-[#1E293B] focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#E5E7EB] px-6 py-4">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-4 py-2 text-xs font-medium text-[#111827] hover:bg-[#F3F4F6] cursor-pointer"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[#0F766E]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {copied ? 'Copied!' : 'Copy Text'}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-4 py-2 text-xs font-medium text-white hover:bg-[#1E40AF] cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download .md
          </button>
        </div>
      </div>
    </div>
  );
}
