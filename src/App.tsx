/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { DelegationStep } from './components/DelegationStep';
import { DiligenceView } from './components/DiligenceView';
import { DiscernmentLabView } from './components/DiscernmentLabView';
import { ExecutionLoopsView } from './components/ExecutionLoopsView';
import { ExportModal } from './components/ExportModal';
import { PlanStep } from './components/PlanStep';
import { PolicyView } from './components/PolicyView';
import { ProjectStep } from './components/ProjectStep';
import { SavedPlansDrawer } from './components/SavedPlansDrawer';
import { TopBar } from './components/TopBar';
import { VisionStep } from './components/VisionStep';
import { SAMPLE_PROJECT_PLAN, createBlankPlan } from './data/catalog';
import type {
  CoachReflection,
  DelegationSubStep,
  DelegationTask,
  DescriptionApproach,
  DiligenceState,
  DiscernmentLabState,
  PersonalPolicyState,
  PrimarySection,
  ProjectCategory,
  ProjectPlan,
  ProjectTemplate,
  TaskExecutionRecord,
  VisionBrief,
} from './types/project';
import { moveTask, parseImportedPlan } from './utils/projectLogic';
import { loadPersonalPolicy, savePersonalPolicy } from './utils/policyStorage';
import { duplicatePlan, loadWorkspace, saveWorkspace } from './utils/storage';

function getInitialRoute(): { section: PrimarySection; subStep: DelegationSubStep } {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      return { section: 'delegation', subStep: 'tasks' };
    }
    const section = params.get('section');
    const step = params.get('step');
    if (
      section === 'delegation' ||
      section === 'discernment' ||
      section === 'execution' ||
      section === 'diligence' ||
      section === 'policy' ||
      section === 'blueprint'
    ) {
      const subStep: DelegationSubStep =
        step === 'vision' || step === 'tasks' ? step : 'project';
      return { section, subStep };
    }
    if (step === 'vision') return { section: 'delegation', subStep: 'vision' };
    if (step === 'delegation' || step === 'tasks') {
      return { section: 'delegation', subStep: 'tasks' };
    }
    if (step === 'plan') return { section: 'blueprint', subStep: 'project' };
  } catch {
    // Ignore URL parsing issues
  }
  return { section: 'delegation', subStep: 'project' };
}

const DELEGATION_SUBSTEPS: Array<{ id: DelegationSubStep; label: string }> = [
  { id: 'project', label: 'A. Choose Project' },
  { id: 'vision', label: 'B. Vision & Goals' },
  { id: 'tasks', label: 'C. Task Delegation' },
];

export default function App() {
  const initialRoute = getInitialRoute();
  const [workspace, setWorkspace] = useState(() => loadWorkspace());
  const [policy, setPolicy] = useState<PersonalPolicyState>(() => loadPersonalPolicy());
  const [activeSection, setActiveSection] = useState<PrimarySection>(initialRoute.section);
  const [delegationSubStep, setDelegationSubStep] = useState<DelegationSubStep>(
    initialRoute.subStep
  );
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const activePlan =
    workspace.plans.find((p) => p.id === workspace.activePlanId) ?? workspace.plans[0];

  useEffect(() => {
    saveWorkspace(workspace.plans, workspace.activePlanId);
  }, [workspace.plans, workspace.activePlanId]);

  useEffect(() => {
    savePersonalPolicy(policy);
  }, [policy]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setExportOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const navigateSection = (section: PrimarySection, subStep?: DelegationSubStep) => {
    setActiveSection(section);
    if (subStep) setDelegationSubStep(subStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const updateActivePlan = (updater: (plan: ProjectPlan) => ProjectPlan) => {
    setWorkspace((prev) => ({
      ...prev,
      plans: prev.plans.map((p) =>
        p.id === prev.activePlanId
          ? { ...updater(p), updatedAt: new Date().toISOString() }
          : p
      ),
    }));
  };

  const handleSelectTemplate = (template: ProjectTemplate) => {
    const nextPlan = createBlankPlan({
      title: template.title,
      category: template.category,
      summary: template.summary,
      targetMinutes: template.suggestedMinutes,
      vision: {
        audience: template.starterAudience,
        deliverableFormat: template.exampleDeliverable,
        successCriteria: '',
        personalValue: '',
        constraints: `Complete the full project within ~${template.suggestedMinutes} minutes.`,
        visionMessages: [],
      },
    });
    setWorkspace((prev) => ({
      plans: [nextPlan, ...prev.plans],
      activePlanId: nextPlan.id,
    }));
    navigateSection('delegation', 'vision');
  };

  const handleCreateCustomProject = (input: {
    title: string;
    category: ProjectCategory;
    summary: string;
    targetMinutes: number;
  }) => {
    const nextPlan = createBlankPlan({
      title: input.title,
      category: input.category,
      summary: input.summary,
      targetMinutes: input.targetMinutes,
      vision: {
        audience: '',
        deliverableFormat: '',
        successCriteria: '',
        personalValue: '',
        constraints: `Complete the project within ~${input.targetMinutes} minutes.`,
        visionMessages: [],
      },
    });
    setWorkspace((prev) => ({
      plans: [nextPlan, ...prev.plans],
      activePlanId: nextPlan.id,
    }));
    navigateSection('delegation', 'vision');
  };

  const handleOpenSample = () => {
    setWorkspace((prev) => {
      const existing = prev.plans.find((p) => p.id === SAMPLE_PROJECT_PLAN.id);
      if (existing) {
        return { ...prev, activePlanId: existing.id };
      }
      return {
        plans: [SAMPLE_PROJECT_PLAN, ...prev.plans],
        activePlanId: SAMPLE_PROJECT_PLAN.id,
      };
    });
    navigateSection('delegation', 'tasks');
  };

  const handleUpdateProjectMeta = (
    patch: Partial<Pick<ProjectPlan, 'title' | 'category' | 'summary' | 'targetMinutes'>>
  ) => {
    updateActivePlan((plan) => ({
      ...plan,
      ...patch,
      isSample: false,
    }));
  };

  const handleUpdateVision = (patch: Partial<VisionBrief>) => {
    updateActivePlan((plan) => ({
      ...plan,
      vision: { ...plan.vision, ...patch },
    }));
  };

  const handleAddTask = (task: DelegationTask) => {
    updateActivePlan((plan) => ({
      ...plan,
      tasks: [...plan.tasks, task],
    }));
  };

  const handleAddMultipleTasks = (tasks: DelegationTask[]) => {
    updateActivePlan((plan) => ({
      ...plan,
      tasks: [...plan.tasks, ...tasks],
    }));
  };

  const handleUpdateTask = (taskId: string, patch: Partial<DelegationTask>) => {
    updateActivePlan((plan) => ({
      ...plan,
      tasks: plan.tasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t)),
    }));
  };

  const handleDeleteTask = (taskId: string) => {
    updateActivePlan((plan) => ({
      ...plan,
      tasks: plan.tasks.filter((t) => t.id !== taskId),
    }));
  };

  const handleMoveTask = (taskId: string, direction: 'up' | 'down') => {
    updateActivePlan((plan) => ({
      ...plan,
      tasks: moveTask(plan.tasks, taskId, direction),
    }));
  };

  const handleUpdateDiscernmentLab = (patch: Partial<DiscernmentLabState>) => {
    updateActivePlan((plan) => ({
      ...plan,
      discernmentLab: { ...plan.discernmentLab, ...patch },
    }));
  };

  const handleUpdateApproach = (patch: Partial<DescriptionApproach>) => {
    updateActivePlan((plan) => ({
      ...plan,
      execution: {
        ...plan.execution,
        approach: { ...plan.execution.approach, ...patch },
      },
    }));
  };

  const handleUpdateTaskRecord = (taskId: string, record: TaskExecutionRecord) => {
    updateActivePlan((plan) => ({
      ...plan,
      execution: {
        ...plan.execution,
        taskRecords: {
          ...plan.execution.taskRecords,
          [taskId]: record,
        },
      },
    }));
  };

  const handleUpdateDiligence = (patch: Partial<DiligenceState>) => {
    updateActivePlan((plan) => ({
      ...plan,
      diligence: { ...plan.diligence, ...patch },
    }));
  };

  const handleUpdatePolicy = (
    updater: (current: PersonalPolicyState) => PersonalPolicyState
  ) => {
    setPolicy((prev) => ({
      ...updater(prev),
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleApplyTemplateToDiligence = (templateText: string) => {
    handleUpdateDiligence({
      statementDraft: templateText,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSaveReflection = (reflection: CoachReflection) => {
    updateActivePlan((plan) => ({
      ...plan,
      reflection,
    }));
  };

  const handleNewBlankPlan = () => {
    const blank = createBlankPlan();
    setWorkspace((prev) => ({
      plans: [blank, ...prev.plans],
      activePlanId: blank.id,
    }));
    navigateSection('delegation', 'project');
  };

  const handleDuplicatePlan = (plan: ProjectPlan) => {
    const copy = duplicatePlan(plan);
    setWorkspace((prev) => ({
      plans: [copy, ...prev.plans],
      activePlanId: copy.id,
    }));
  };

  const handleDeletePlan = (planId: string) => {
    setWorkspace((prev) => {
      if (prev.plans.length <= 1) return prev;
      const remaining = prev.plans.filter((p) => p.id !== planId);
      const nextActiveId =
        prev.activePlanId === planId ? remaining[0].id : prev.activePlanId;
      return { plans: remaining, activePlanId: nextActiveId };
    });
  };

  const handleImportPlan = (rawJson: string): { ok: true } | { ok: false; error: string } => {
    const parsed = parseImportedPlan(rawJson);
    if (!parsed.ok) return parsed;
    setWorkspace((prev) => ({
      plans: [parsed.plan, ...prev.plans],
      activePlanId: parsed.plan.id,
    }));
    setDrawerOpen(false);
    navigateSection('blueprint');
    return { ok: true };
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#111827]">
      <TopBar
        activeSection={activeSection}
        onSelectSection={(sec) => navigateSection(sec)}
        onOpenSavedPlans={() => setDrawerOpen(true)}
        savedCount={workspace.plans.length}
      />

      {/* Module 1 Sub-Navigation Strip */}
      {activeSection === 'delegation' && (
        <div className="border-b border-[#E5E7EB] bg-[#F8FAFC] no-print">
          <div className="mx-auto flex max-w-6xl items-center gap-2 overflow-x-auto px-4 py-2.5 sm:px-6 lg:px-8">
            <span className="text-xs text-[#64748B] whitespace-nowrap mr-2">
              Project Planning &amp; Delegation:
            </span>
            <div
              role="group"
              aria-label="Delegation steps"
              className="inline-flex items-center gap-1 rounded-lg bg-[#E5E7EB]/60 p-1"
            >
              {DELEGATION_SUBSTEPS.map((sub) => {
                const isActive = delegationSubStep === sub.id;
                return (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => navigateSection('delegation', sub.id)}
                    aria-pressed={isActive}
                    className={`rounded-md px-3 py-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-white text-[#111827] shadow-sm'
                        : 'text-[#4B5563] hover:text-[#111827]'
                    }`}
                  >
                    {sub.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <main className="flex-1">
        {activeSection === 'delegation' && delegationSubStep === 'project' && (
          <ProjectStep
            activePlan={activePlan}
            onSelectTemplate={handleSelectTemplate}
            onCreateCustomProject={handleCreateCustomProject}
            onUpdateActiveProject={handleUpdateProjectMeta}
            onContinueToVision={() => navigateSection('delegation', 'vision')}
            onOpenSample={handleOpenSample}
          />
        )}

        {activeSection === 'delegation' && delegationSubStep === 'vision' && (
          <VisionStep
            plan={activePlan}
            onUpdateVision={handleUpdateVision}
            onBackToProject={() => navigateSection('delegation', 'project')}
            onContinueToDelegation={() => navigateSection('delegation', 'tasks')}
          />
        )}

        {activeSection === 'delegation' && delegationSubStep === 'tasks' && (
          <DelegationStep
            plan={activePlan}
            onAddTask={handleAddTask}
            onAddMultipleTasks={handleAddMultipleTasks}
            onUpdateTask={handleUpdateTask}
            onDeleteTask={handleDeleteTask}
            onMoveTask={handleMoveTask}
            onBackToVision={() => navigateSection('delegation', 'vision')}
            onContinueToPlan={() => navigateSection('discernment')}
          />
        )}

        {activeSection === 'discernment' && (
          <DiscernmentLabView
            plan={activePlan}
            onUpdateLab={handleUpdateDiscernmentLab}
            onContinueToExecution={() => navigateSection('execution')}
          />
        )}

        {activeSection === 'execution' && (
          <ExecutionLoopsView
            plan={activePlan}
            onUpdateApproach={handleUpdateApproach}
            onUpdateTaskRecord={handleUpdateTaskRecord}
            onToggleTaskComplete={(taskId, completed) =>
              handleUpdateTask(taskId, { completed })
            }
            onJumpToDelegation={() => navigateSection('delegation', 'tasks')}
            onContinueToDiligence={() => navigateSection('diligence')}
          />
        )}

        {activeSection === 'diligence' && (
          <DiligenceView
            plan={activePlan}
            onUpdateDiligence={handleUpdateDiligence}
            onOpenPolicy={() => navigateSection('policy')}
            onContinueToBlueprint={() => navigateSection('policy')}
          />
        )}

        {activeSection === 'policy' && (
          <PolicyView
            policy={policy}
            onUpdatePolicy={handleUpdatePolicy}
            onApplyTemplateToDiligence={handleApplyTemplateToDiligence}
            onContinueToBlueprint={() => navigateSection('blueprint')}
          />
        )}

        {activeSection === 'blueprint' && (
          <PlanStep
            plan={activePlan}
            policy={policy}
            onSaveReflection={handleSaveReflection}
            onOpenExportModal={() => setExportOpen(true)}
            onJumpToSection={(sec) => navigateSection(sec)}
          />
        )}
      </main>

      <footer className="border-t border-[#E5E7EB] bg-white no-print">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-[#64748B] sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>
            Delegate Studio — Unified workspace for Delegation, Discernment, Execution, Diligence,
            and your Personal AI Policy.
          </p>
          <p>Plans and policy are saved automatically in your browser.</p>
        </div>
      </footer>

      <SavedPlansDrawer
        isOpen={drawerOpen}
        plans={workspace.plans}
        activePlanId={workspace.activePlanId}
        onClose={() => setDrawerOpen(false)}
        onSelectPlan={(planId) =>
          setWorkspace((prev) => ({ ...prev, activePlanId: planId }))
        }
        onNewBlankPlan={handleNewBlankPlan}
        onDuplicatePlan={handleDuplicatePlan}
        onDeletePlan={handleDeletePlan}
        onImportPlan={handleImportPlan}
      />

      <ExportModal
        isOpen={exportOpen}
        plan={activePlan}
        onClose={() => setExportOpen(false)}
      />
    </div>
  );
}
