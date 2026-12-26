import {
  createEmptyDiligenceState,
  createEmptyDiscernmentLab,
  createEmptyExecutionState,
} from '../data/catalog';
import type {
  DelegationSummary,
  DelegationTask,
  DiligencePlacement,
  FourDProgress,
  PlanReadiness,
  ProjectCategory,
  ProjectPlan,
} from '../types/project';

const VALID_CATEGORIES: ProjectCategory[] = [
  'communication',
  'research',
  'creative',
  'learning',
];

const VALID_MODES = ['human', 'collaborative', 'ai'] as const;
const VALID_PLACEMENTS: DiligencePlacement[] = ['footer', 'appendix', 'metadata'];

export function clampMinutes(value: number): number {
  if (!Number.isFinite(value)) return 15;
  return Math.max(5, Math.min(180, Math.round(value)));
}

export function normalizePlan(raw: Partial<ProjectPlan>): ProjectPlan {
  const now = new Date().toISOString();
  const emptyLab = createEmptyDiscernmentLab();
  const emptyExec = createEmptyExecutionState();
  const emptyDil = createEmptyDiligenceState();

  const rawLab = raw.discernmentLab;
  const rawExec = raw.execution;
  const rawDil = raw.diligence;

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim().length > 0
        ? raw.id
        : `plan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: typeof raw.title === 'string' ? raw.title : '',
    category:
      raw.category && VALID_CATEGORIES.includes(raw.category)
        ? raw.category
        : 'communication',
    summary: typeof raw.summary === 'string' ? raw.summary : '',
    targetMinutes: clampMinutes(
      typeof raw.targetMinutes === 'number' ? raw.targetMinutes : 60
    ),
    isSample: Boolean(raw.isSample),
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : now,
    vision: {
      audience: typeof raw.vision?.audience === 'string' ? raw.vision.audience : '',
      deliverableFormat:
        typeof raw.vision?.deliverableFormat === 'string'
          ? raw.vision.deliverableFormat
          : '',
      successCriteria:
        typeof raw.vision?.successCriteria === 'string'
          ? raw.vision.successCriteria
          : '',
      personalValue:
        typeof raw.vision?.personalValue === 'string' ? raw.vision.personalValue : '',
      constraints:
        typeof raw.vision?.constraints === 'string' ? raw.vision.constraints : '',
      visionMessages: Array.isArray(raw.vision?.visionMessages)
        ? raw.vision.visionMessages
        : [],
    },
    tasks: Array.isArray(raw.tasks) ? raw.tasks : [],
    discernmentLab: {
      ...emptyLab,
      ...(rawLab ?? {}),
      explanations: Array.isArray(rawLab?.explanations) ? rawLab.explanations : [],
      reflection: {
        ...emptyLab.reflection,
        ...(rawLab?.reflection ?? {}),
        coachMessages: Array.isArray(rawLab?.reflection?.coachMessages)
          ? rawLab.reflection.coachMessages
          : [],
      },
    },
    execution: {
      approach: {
        ...emptyExec.approach,
        ...(rawExec?.approach ?? {}),
      },
      taskRecords:
        rawExec?.taskRecords && typeof rawExec.taskRecords === 'object'
          ? rawExec.taskRecords
          : {},
    },
    diligence: {
      reflections: {
        ...emptyDil.reflections,
        ...(rawDil?.reflections ?? {}),
      },
      statementDraft:
        typeof rawDil?.statementDraft === 'string' ? rawDil.statementDraft : '',
      placement:
        rawDil?.placement && VALID_PLACEMENTS.includes(rawDil.placement)
          ? rawDil.placement
          : 'footer',
      attachedToProject: Boolean(rawDil?.attachedToProject),
      updatedAt: typeof rawDil?.updatedAt === 'string' ? rawDil.updatedAt : null,
    },
    futurePractice: {
      descriptionNotes:
        typeof raw.futurePractice?.descriptionNotes === 'string'
          ? raw.futurePractice.descriptionNotes
          : '',
      discernmentNotes:
        typeof raw.futurePractice?.discernmentNotes === 'string'
          ? raw.futurePractice.discernmentNotes
          : '',
      diligenceNotes:
        typeof raw.futurePractice?.diligenceNotes === 'string'
          ? raw.futurePractice.diligenceNotes
          : '',
    },
    reflection: raw.reflection ?? null,
  };
}

export function calculateDelegationSummary(
  tasks: DelegationTask[],
  targetMinutes: number
): DelegationSummary {
  const safeTarget = clampMinutes(targetMinutes);
  let humanCount = 0;
  let collaborativeCount = 0;
  let aiCount = 0;
  let humanMinutes = 0;
  let collaborativeMinutes = 0;
  let aiMinutes = 0;
  let completedTasks = 0;
  let analyzedTasks = 0;

  for (const task of tasks) {
    const mins = clampMinutes(task.estimatedMinutes);
    if (task.completed) completedTasks += 1;
    if (
      task.humanStrengths.trim().length > 0 &&
      task.aiCapabilities.trim().length > 0 &&
      task.collaborationImpact.trim().length > 0
    ) {
      analyzedTasks += 1;
    }

    if (task.mode === 'human') {
      humanCount += 1;
      humanMinutes += mins;
    } else if (task.mode === 'ai') {
      aiCount += 1;
      aiMinutes += mins;
    } else {
      collaborativeCount += 1;
      collaborativeMinutes += mins;
    }
  }

  const totalMinutes = humanMinutes + collaborativeMinutes + aiMinutes;
  const minuteDelta = totalMinutes - safeTarget;
  const denominator = totalMinutes > 0 ? totalMinutes : 1;

  const humanPercent = totalMinutes > 0 ? Math.round((humanMinutes / denominator) * 100) : 0;
  const collaborativePercent =
    totalMinutes > 0 ? Math.round((collaborativeMinutes / denominator) * 100) : 0;
  const aiPercent =
    totalMinutes > 0 ? Math.max(0, 100 - humanPercent - collaborativePercent) : 0;

  return {
    totalTasks: tasks.length,
    completedTasks,
    analyzedTasks,
    totalMinutes,
    targetMinutes: safeTarget,
    minuteDelta,
    isOverBudget: minuteDelta > 0,
    humanCount,
    collaborativeCount,
    aiCount,
    humanMinutes,
    collaborativeMinutes,
    aiMinutes,
    humanPercent,
    collaborativePercent,
    aiPercent,
  };
}

export function calculateFourDProgress(plan: ProjectPlan): FourDProgress {
  const delegationDone =
    plan.title.trim().length > 0 &&
    plan.vision.successCriteria.trim().length > 0 &&
    plan.tasks.length > 0 &&
    plan.tasks.every(
      (task) =>
        task.humanStrengths.trim().length > 0 &&
        task.aiCapabilities.trim().length > 0 &&
        task.collaborationImpact.trim().length > 0
    );

  const evaluatedExplanationCount = plan.discernmentLab.explanations.filter(
    (exp) =>
      exp.evaluation.rating !== 'unrated' ||
      exp.evaluation.productNotes.trim().length > 0 ||
      exp.evaluation.processNotes.trim().length > 0 ||
      exp.evaluation.performanceNotes.trim().length > 0
  ).length;

  const discernmentDone =
    plan.discernmentLab.explanations.length >= 3 &&
    Boolean(plan.discernmentLab.strongestId) &&
    Boolean(plan.discernmentLab.weakestId) &&
    plan.discernmentLab.improvedVersion.trim().length > 0;

  let executionLoopCount = 0;
  let finalizedTaskCount = 0;
  for (const record of Object.values(plan.execution.taskRecords)) {
    executionLoopCount += record.iterations.length;
    if (record.finalIntegratedOutput.trim().length > 0) {
      finalizedTaskCount += 1;
    }
  }

  const executionDone =
    plan.execution.approach.productDescription.trim().length > 0 &&
    executionLoopCount > 0 &&
    finalizedTaskCount > 0;

  const diligenceDone =
    plan.diligence.statementDraft.trim().length > 0 &&
    plan.diligence.attachedToProject;

  return {
    delegationDone,
    discernmentDone,
    executionDone,
    diligenceDone,
    executionLoopCount,
    finalizedTaskCount,
    evaluatedExplanationCount,
    completedModules: [delegationDone, discernmentDone, executionDone, diligenceDone].filter(
      Boolean
    ).length,
  };
}

export function calculatePlanReadiness(plan: ProjectPlan): PlanReadiness {
  const progress = calculateFourDProgress(plan);
  const hasProject = plan.title.trim().length > 0 && plan.summary.trim().length > 0;
  const hasVisionSuccess = plan.vision.successCriteria.trim().length > 0;
  const hasVisionMeaning = plan.vision.personalValue.trim().length > 0;
  const hasTasks = plan.tasks.length > 0;
  const hasFullDelegationAnalysis =
    hasTasks &&
    plan.tasks.every(
      (task) =>
        task.humanStrengths.trim().length > 0 &&
        task.aiCapabilities.trim().length > 0 &&
        task.collaborationImpact.trim().length > 0
    );
  const hasDiscernmentLab = progress.discernmentDone;
  const hasExecutionLoops = progress.executionLoopCount > 0;
  const hasDiligenceStatement = progress.diligenceDone;

  const flags = [
    hasProject,
    hasVisionSuccess,
    hasVisionMeaning,
    hasTasks,
    hasFullDelegationAnalysis,
    hasDiscernmentLab,
    hasExecutionLoops,
    hasDiligenceStatement,
  ];

  return {
    hasProject,
    hasVisionSuccess,
    hasVisionMeaning,
    hasTasks,
    hasFullDelegationAnalysis,
    hasDiscernmentLab,
    hasExecutionLoops,
    hasDiligenceStatement,
    completedMilestones: flags.filter(Boolean).length,
    totalMilestones: flags.length,
  };
}

export function moveTask(
  tasks: DelegationTask[],
  taskId: string,
  direction: 'up' | 'down'
): DelegationTask[] {
  const index = tasks.findIndex((t) => t.id === taskId);
  if (index === -1) return tasks;
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (targetIndex < 0 || targetIndex >= tasks.length) return tasks;

  const next = [...tasks];
  const [item] = next.splice(index, 1);
  next.splice(targetIndex, 0, item);
  return next;
}

function modeLabel(mode: DelegationTask['mode']): string {
  if (mode === 'human') return 'Human-led';
  if (mode === 'ai') return 'AI-accelerated';
  return 'Collaborative';
}

export function exportPlanToMarkdown(plan: ProjectPlan): string {
  const summary = calculateDelegationSummary(plan.tasks, plan.targetMinutes);
  const lines: string[] = [];

  lines.push(`# ${plan.title || 'Untitled Project Plan'}`);
  lines.push('');
  lines.push(
    `**Category:** ${plan.category.charAt(0).toUpperCase() + plan.category.slice(1)}  |  **Target time:** ${plan.targetMinutes} min  |  **Planned:** ${summary.totalMinutes} min`
  );
  lines.push('');

  if (plan.diligence.attachedToProject && plan.diligence.placement === 'metadata' && plan.diligence.statementDraft.trim()) {
    lines.push(`> **AI Diligence Statement:** ${plan.diligence.statementDraft.trim()}`);
    lines.push('');
  }

  lines.push(`## 1. Project Overview`);
  lines.push(plan.summary || '_Add a concise project summary._');
  lines.push('');

  lines.push(`## 2. Vision & Goals`);
  lines.push(`- **Audience:** ${plan.vision.audience || '_Not yet defined_'}`);
  lines.push(`- **Deliverable:** ${plan.vision.deliverableFormat || '_Not yet defined_'}`);
  lines.push(`- **What success looks like:** ${plan.vision.successCriteria || '_Not yet defined_'}`);
  lines.push(`- **Why this matters to me:** ${plan.vision.personalValue || '_Not yet defined_'}`);
  lines.push(`- **Constraints:** ${plan.vision.constraints || '_None noted_'}`);
  lines.push('');

  lines.push(`## 3. Delegation Summary & Task Analysis`);
  lines.push(
    `- **Human-led:** ${summary.humanCount} task(s), ${summary.humanMinutes} min (${summary.humanPercent}%)`
  );
  lines.push(
    `- **Collaborative:** ${summary.collaborativeCount} task(s), ${summary.collaborativeMinutes} min (${summary.collaborativePercent}%)`
  );
  lines.push(
    `- **AI-accelerated:** ${summary.aiCount} task(s), ${summary.aiMinutes} min (${summary.aiPercent}%)`
  );
  lines.push('');

  if (plan.tasks.length === 0) {
    lines.push('_No tasks added yet._');
  } else {
    lines.push(`| # | Task | Time | Mode | Status |`);
    lines.push(`|---|------|------|------|--------|`);
    plan.tasks.forEach((task, idx) => {
      lines.push(
        `| ${idx + 1} | ${task.title.replace(/\|/g, '\\|')} | ${task.estimatedMinutes} min | ${modeLabel(task.mode)} | ${task.completed ? 'Done' : 'Planned'} |`
      );
    });
    lines.push('');

    plan.tasks.forEach((task, idx) => {
      lines.push(`### ${idx + 1}. ${task.title} (${task.estimatedMinutes} min · ${modeLabel(task.mode)})`);
      if (task.description) {
        lines.push(task.description);
        lines.push('');
      }
      lines.push(`- **Skills & capabilities needed:** ${task.requiredSkills || '_TBD_'}`);
      lines.push(`- **Uniquely human strengths:** ${task.humanStrengths || '_TBD_'}`);
      lines.push(`- **AI capabilities:** ${task.aiCapabilities || '_TBD_'}`);
      lines.push(`- **Highest-impact collaboration:** ${task.collaborationImpact || '_TBD_'}`);
      lines.push(`- **Delegation rationale:** ${task.rationale || '_TBD_'}`);
      lines.push('');
    });
  }

  lines.push(`## 4. Expert Discernment Lab`);
  if (plan.discernmentLab.explanations.length === 0) {
    lines.push('_No expert discernment comparison recorded yet._');
  } else {
    lines.push(`- **Domain topic:** ${plan.discernmentLab.domainTopic || '_Unspecified_'}`);
    lines.push(`- **Specific aspect evaluated:** ${plan.discernmentLab.specificAspect || '_Unspecified_'}`);
    if (plan.discernmentLab.strongestReason) {
      lines.push(`- **Strongest explanation feedback:** ${plan.discernmentLab.strongestReason}`);
    }
    if (plan.discernmentLab.weakestReason) {
      lines.push(`- **Weakest explanation feedback:** ${plan.discernmentLab.weakestReason}`);
    }
    if (plan.discernmentLab.improvedVersion) {
      lines.push('');
      lines.push(`### Improved Explanation`);
      lines.push(plan.discernmentLab.improvedVersion);
    }
    if (plan.discernmentLab.reflection.discernmentLesson) {
      lines.push('');
      lines.push(`- **Key lesson on domain knowledge & discernment:** ${plan.discernmentLab.reflection.discernmentLesson}`);
    }
  }
  lines.push('');

  lines.push(`## 5. Project Execution (Description–Discernment Loops)`);
  lines.push(`- **Product Description approach:** ${plan.execution.approach.productDescription || '_TBD_'}`);
  lines.push(`- **Process Description approach:** ${plan.execution.approach.processDescription || '_TBD_'}`);
  lines.push(`- **Performance Description approach:** ${plan.execution.approach.performanceDescription || '_TBD_'}`);
  lines.push('');

  plan.tasks.forEach((task, idx) => {
    const record = plan.execution.taskRecords[task.id];
    if (!record || (record.iterations.length === 0 && !record.finalIntegratedOutput.trim())) {
      return;
    }
    lines.push(`### Task ${idx + 1}: ${task.title} (${record.iterations.length} loop(s))`);
    if (record.finalIntegratedOutput.trim()) {
      lines.push(`**Final integrated output:** ${record.finalIntegratedOutput.trim()}`);
      lines.push('');
    }
  });

  if (plan.reflection) {
    lines.push(`## 6. Mentor Review & Blind Spots`);
    lines.push(plan.reflection.summary);
    if (plan.reflection.blindSpots.length > 0) {
      lines.push('');
      plan.reflection.blindSpots.forEach((item) => lines.push(`- ${item}`));
    }
    lines.push('');
  }

  if (plan.diligence.statementDraft.trim()) {
    const headingNum = plan.reflection ? '7' : '6';
    const placementNote =
      plan.diligence.placement === 'appendix'
        ? ' (Appendix)'
        : plan.diligence.placement === 'metadata'
          ? ' (Metadata)'
          : ' (Footer)';
    lines.push(`## ${headingNum}. Diligence Statement${placementNote}`);
    lines.push(plan.diligence.statementDraft.trim());
    lines.push('');
  }

  return lines.join('\n');
}

export function parseImportedPlan(
  rawJson: string
): { ok: true; plan: ProjectPlan } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Expected a saved project plan JSON object.' };
  }

  const candidate = parsed as Record<string, unknown>;
  if (typeof candidate.title !== 'string' || candidate.title.trim().length === 0) {
    return { ok: false, error: 'The imported plan is missing a project title.' };
  }

  const rawTasks = Array.isArray(candidate.tasks) ? candidate.tasks : [];
  const tasks: DelegationTask[] = rawTasks
    .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
    .map((t, idx) => {
      const rawMode = typeof t.mode === 'string' ? t.mode : 'collaborative';
      const mode = VALID_MODES.includes(rawMode as (typeof VALID_MODES)[number])
        ? (rawMode as DelegationTask['mode'])
        : 'collaborative';
      return {
        id:
          typeof t.id === 'string' && t.id.trim().length > 0
            ? t.id
            : `imported-task-${Date.now()}-${idx}`,
        title: typeof t.title === 'string' ? t.title : `Task ${idx + 1}`,
        description: typeof t.description === 'string' ? t.description : '',
        estimatedMinutes: clampMinutes(
          typeof t.estimatedMinutes === 'number' ? t.estimatedMinutes : 15
        ),
        mode,
        requiredSkills: typeof t.requiredSkills === 'string' ? t.requiredSkills : '',
        humanStrengths: typeof t.humanStrengths === 'string' ? t.humanStrengths : '',
        aiCapabilities: typeof t.aiCapabilities === 'string' ? t.aiCapabilities : '',
        collaborationImpact:
          typeof t.collaborationImpact === 'string' ? t.collaborationImpact : '',
        rationale: typeof t.rationale === 'string' ? t.rationale : '',
        completed: Boolean(t.completed),
        coachMessages: [],
      };
    });

  const normalized = normalizePlan({
    ...(candidate as Partial<ProjectPlan>),
    id: `plan-import-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    title: candidate.title.trim(),
    isSample: false,
    tasks,
  });

  return { ok: true, plan: normalized };
}
