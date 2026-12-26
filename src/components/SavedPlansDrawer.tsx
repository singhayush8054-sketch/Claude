import { useRef, useState } from 'react';
import { Copy, Plus, Trash2, Upload, X } from 'lucide-react';
import { CATEGORY_LABELS } from '../data/catalog';
import type { ProjectPlan } from '../types/project';
import { calculateDelegationSummary } from '../utils/projectLogic';

interface SavedPlansDrawerProps {
  isOpen: boolean;
  plans: ProjectPlan[];
  activePlanId: string;
  onClose: () => void;
  onSelectPlan: (planId: string) => void;
  onNewBlankPlan: () => void;
  onDuplicatePlan: (plan: ProjectPlan) => void;
  onDeletePlan: (planId: string) => void;
  onImportPlan: (rawJson: string) => { ok: true } | { ok: false; error: string };
}

export function SavedPlansDrawer({
  isOpen,
  plans,
  activePlanId,
  onClose,
  onSelectPlan,
  onNewBlankPlan,
  onDuplicatePlan,
  onDeletePlan,
  onImportPlan,
}: SavedPlansDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = onImportPlan(String(reader.result ?? ''));
      if (!result.ok) {
        setImportError(result.error);
      } else {
        setImportError(null);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#111827]/30 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="saved-plans-title"
    >
      <div
        className="flex-1"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="flex h-full w-full max-w-md flex-col bg-white shadow-xl border-l border-[#E5E7EB]">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-4">
          <div>
            <h2 id="saved-plans-title" className="font-display text-xl font-semibold text-[#111827]">
              Saved Plans
            </h2>
            <p className="text-xs text-[#64748B]">Stored locally in this browser</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close saved plans drawer"
            className="rounded-md p-1.5 text-[#64748B] hover:bg-[#F3F4F6] hover:text-[#111827] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-[#F1F5F9]">
          {plans.map((plan) => {
            const isActive = plan.id === activePlanId;
            const summary = calculateDelegationSummary(plan.tasks, plan.targetMinutes);
            return (
              <div key={plan.id} className="py-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-[#64748B]">
                      {CATEGORY_LABELS[plan.category]}
                      <span aria-hidden="true"> · </span>
                      <span className="font-mono tabular-nums">
                        {summary.totalTasks} tasks · {summary.totalMinutes} min
                      </span>
                      {plan.isSample && (
                        <>
                          <span aria-hidden="true"> · </span>
                          <span>Sample</span>
                        </>
                      )}
                    </p>
                    <h3 className="mt-1 font-display text-base font-semibold text-[#111827] truncate">
                      {plan.title || 'Untitled Project'}
                    </h3>
                  </div>
                  {isActive && (
                    <span className="text-xs font-semibold text-[#1D4ED8] shrink-0">
                      Open
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-3 pt-1">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectPlan(plan.id);
                        onClose();
                      }}
                      className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] cursor-pointer"
                    >
                      Open plan
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onDuplicatePlan(plan)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#4B5563] hover:text-[#111827] cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Duplicate
                  </button>
                  {plans.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeletePlan(plan.id)}
                      aria-label={`Delete plan "${plan.title || 'Untitled Project'}"`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#991B1B] cursor-pointer ml-auto"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="border-t border-[#E5E7EB] bg-[#F8FAFC] p-5 space-y-3">
          {importError && (
            <p role="alert" className="text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-3 py-2">
              {importError}
            </p>
          )}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                onNewBlankPlan();
                onClose();
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#111827] px-3 py-2.5 text-xs font-medium text-white whitespace-nowrap hover:bg-[#1F2937] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New Project
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-3 py-2.5 text-xs font-medium text-[#111827] whitespace-nowrap hover:bg-[#F3F4F6] cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Import JSON
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>
      </aside>
    </div>
  );
}
