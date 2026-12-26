import { SAMPLE_PROJECT_PLAN, createBlankPlan } from '../data/catalog';
import type { ProjectPlan } from '../types/project';
import { normalizePlan } from './projectLogic';

const STORAGE_KEY = 'delegate_studio_plans_v1';
const ACTIVE_KEY = 'delegate_studio_active_plan_v1';

export interface StoredWorkspace {
  plans: ProjectPlan[];
  activePlanId: string;
}

export function loadWorkspace(): StoredWorkspace {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const savedActive = window.localStorage.getItem(ACTIVE_KEY);
    if (!raw) {
      return {
        plans: [SAMPLE_PROJECT_PLAN],
        activePlanId: SAMPLE_PROJECT_PLAN.id,
      };
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return {
        plans: [SAMPLE_PROJECT_PLAN],
        activePlanId: SAMPLE_PROJECT_PLAN.id,
      };
    }

    const plans = (parsed as Array<Partial<ProjectPlan>>).map((item) => {
      if (item && item.id === SAMPLE_PROJECT_PLAN.id && !item.discernmentLab) {
        return {
          ...normalizePlan(item),
          discernmentLab: SAMPLE_PROJECT_PLAN.discernmentLab,
          execution: SAMPLE_PROJECT_PLAN.execution,
          diligence: SAMPLE_PROJECT_PLAN.diligence,
        };
      }
      return normalizePlan(item ?? {});
    });

    const activePlanId =
      savedActive && plans.some((p) => p.id === savedActive)
        ? savedActive
        : plans[0].id;

    return { plans, activePlanId };
  } catch {
    return {
      plans: [SAMPLE_PROJECT_PLAN],
      activePlanId: SAMPLE_PROJECT_PLAN.id,
    };
  }
}

export function saveWorkspace(plans: ProjectPlan[], activePlanId: string): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(plans));
    window.localStorage.setItem(ACTIVE_KEY, activePlanId);
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function duplicatePlan(plan: ProjectPlan): ProjectPlan {
  const now = new Date().toISOString();
  const base = createBlankPlan({
    title: `${plan.title || 'Untitled Project'} (Copy)`,
    category: plan.category,
    summary: plan.summary,
    targetMinutes: plan.targetMinutes,
    vision: {
      ...plan.vision,
      visionMessages: plan.vision.visionMessages.map((m) => ({ ...m })),
    },
    tasks: plan.tasks.map((t, index) => ({
      ...t,
      id: `task-copy-${Date.now()}-${index}`,
      coachMessages: t.coachMessages.map((m) => ({ ...m })),
    })),
    discernmentLab: {
      ...plan.discernmentLab,
      explanations: plan.discernmentLab.explanations.map((exp) => ({
        ...exp,
        evaluation: { ...exp.evaluation },
      })),
      reflection: {
        ...plan.discernmentLab.reflection,
        coachMessages: plan.discernmentLab.reflection.coachMessages.map((m) => ({ ...m })),
      },
    },
    execution: {
      approach: { ...plan.execution.approach },
      taskRecords: {},
    },
    diligence: {
      ...plan.diligence,
      reflections: { ...plan.diligence.reflections },
    },
    futurePractice: { ...plan.futurePractice },
    reflection: plan.reflection ? { ...plan.reflection } : null,
    createdAt: now,
    updatedAt: now,
  });
  return base;
}
