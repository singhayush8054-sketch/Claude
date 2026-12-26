import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateDelegationSummary,
  calculateFourDProgress,
  calculatePlanReadiness,
  clampMinutes,
  exportPlanToMarkdown,
  moveTask,
  normalizePlan,
  parseImportedPlan,
} from './projectLogic';
import { createBlankPlan } from '../data/catalog';
import type { DelegationTask, ProjectPlan } from '../types/project';

function makeTask(overrides: Partial<DelegationTask> = {}): DelegationTask {
  return {
    id: 't1',
    title: 'Sample task',
    description: 'Do something useful',
    estimatedMinutes: 20,
    mode: 'collaborative',
    requiredSkills: 'Judgment',
    humanStrengths: 'Taste and tone',
    aiCapabilities: 'Fast option drafting',
    collaborationImpact: 'Iterate rapidly',
    rationale: 'Balanced strengths',
    completed: false,
    coachMessages: [],
    ...overrides,
  };
}

function makePlan(overrides: Partial<ProjectPlan> = {}): ProjectPlan {
  return createBlankPlan({
    id: 'p1',
    title: 'City Library Guide',
    category: 'learning',
    summary: 'Create a beginner-friendly guide to local library tools.',
    targetMinutes: 60,
    vision: {
      audience: 'New residents',
      deliverableFormat: '1-page guide',
      successCriteria: 'A reader signs up and finds one useful resource in 10 minutes.',
      personalValue: 'Helps neighbors access free resources.',
      constraints: 'Keep it under 60 minutes.',
      visionMessages: [],
    },
    tasks: [
      makeTask({ id: 't1', mode: 'human', estimatedMinutes: 15, completed: true }),
      makeTask({ id: 't2', mode: 'collaborative', estimatedMinutes: 30 }),
      makeTask({ id: 't3', mode: 'ai', estimatedMinutes: 15, humanStrengths: '' }),
    ],
    ...overrides,
  });
}

test('clampMinutes enforces safe range and handles non-finite numbers', () => {
  assert.equal(clampMinutes(2), 5);
  assert.equal(clampMinutes(240), 180);
  assert.equal(clampMinutes(17.6), 18);
  assert.equal(clampMinutes(Number.NaN), 15);
});

test('calculateDelegationSummary computes counts, minutes, percentages, and budget state', () => {
  const plan = makePlan();
  const summary = calculateDelegationSummary(plan.tasks, 50);

  assert.equal(summary.totalTasks, 3);
  assert.equal(summary.completedTasks, 1);
  assert.equal(summary.analyzedTasks, 2);
  assert.equal(summary.totalMinutes, 60);
  assert.equal(summary.minuteDelta, 10);
  assert.equal(summary.isOverBudget, true);
  assert.equal(summary.humanPercent + summary.collaborativePercent + summary.aiPercent, 100);
});

test('calculateFourDProgress accurately tracks all 4 merged curriculum modules', () => {
  const base = makePlan();
  const initialProgress = calculateFourDProgress(base);
  assert.equal(initialProgress.delegationDone, false);
  assert.equal(initialProgress.discernmentDone, false);
  assert.equal(initialProgress.executionDone, false);
  assert.equal(initialProgress.diligenceDone, false);
  assert.equal(initialProgress.completedModules, 0);

  const complete = makePlan({
    tasks: [makeTask({ id: 't1' })],
    discernmentLab: {
      domainTopic: 'Libraries',
      specificAspect: 'Cataloging',
      explanations: [
        {
          id: 'a',
          label: 'A',
          angle: 'Simple',
          content: 'A',
          evaluation: { productNotes: 'Good', processNotes: '', performanceNotes: '', rating: 'strong' },
        },
        {
          id: 'b',
          label: 'B',
          angle: 'Weak',
          content: 'B',
          evaluation: { productNotes: 'Bad', processNotes: '', performanceNotes: '', rating: 'weak' },
        },
        {
          id: 'c',
          label: 'C',
          angle: 'Dense',
          content: 'C',
          evaluation: { productNotes: '', processNotes: '', performanceNotes: '', rating: 'unrated' },
        },
      ],
      strongestId: 'a',
      weakestId: 'b',
      strongestReason: 'Clear',
      weakestReason: 'Too vague',
      improvedVersion: 'Better unified version',
      improvedSummary: 'Merged A and C',
      reflection: {
        domainKnowledgeUsed: 'Know catalog standards',
        noviceBlindSpot: 'Missing jargon clues',
        discernmentLesson: 'Depth reveals omissions',
        coachMessages: [],
      },
    },
    execution: {
      approach: {
        productDescription: '1-page friendly guide',
        processDescription: 'Draft then verify',
        performanceDescription: 'Concise and direct',
      },
      taskRecords: {
        t1: {
          taskId: 't1',
          iterations: [
            {
              id: 'i1',
              round: 1,
              productPrompt: 'Draft outline',
              processPrompt: 'Step by step',
              performancePrompt: 'Concise',
              aiOutput: 'Outline text',
              productDiscernment: 'Solid',
              processDiscernment: 'Logical',
              performanceDiscernment: 'Clear',
              decision: 'keep',
              refinementFeedback: '',
              createdAt: '2026-01-01T00:00:00.000Z',
            },
          ],
          finalIntegratedOutput: 'Final approved outline',
        },
      },
    },
    diligence: {
      reflections: {
        aiSystemsChosen: 'Built-in coach',
        dataShared: 'Public topic notes',
        privacyEthics: 'No personal info',
        audienceExpectations: 'Transparent',
        aiContributions: 'Outlining',
        verificationSteps: 'Checked against library site',
        qualityStandards: 'Plain language',
        responsibilityTaken: 'Full ownership',
      },
      statementDraft: 'Transparent statement attached.',
      placement: 'footer',
      attachedToProject: true,
      updatedAt: '2026-01-01T00:00:00.000Z',
    },
  });

  const completeProgress = calculateFourDProgress(complete);
  assert.equal(completeProgress.completedModules, 4);
  assert.equal(completeProgress.executionLoopCount, 1);
  assert.equal(completeProgress.evaluatedExplanationCount, 2);

  const readiness = calculatePlanReadiness(complete);
  assert.equal(readiness.completedMilestones, 8);
  assert.equal(readiness.totalMilestones, 8);
});

test('normalizePlan migrates legacy plans missing new 4D sections safely', () => {
  const legacy = {
    id: 'legacy-1',
    title: 'Old Plan',
    summary: 'Saved before merge',
    tasks: [],
  };
  const upgraded = normalizePlan(legacy);
  assert.equal(upgraded.title, 'Old Plan');
  assert.deepEqual(upgraded.discernmentLab.explanations, []);
  assert.deepEqual(upgraded.execution.taskRecords, {});
  assert.equal(upgraded.diligence.attachedToProject, false);
});

test('moveTask reorders tasks cleanly without mutating original array', () => {
  const tasks = [makeTask({ id: 'a' }), makeTask({ id: 'b' }), makeTask({ id: 'c' })];
  const moved = moveTask(tasks, 'b', 'up');
  assert.deepEqual(moved.map((t) => t.id), ['b', 'a', 'c']);
  assert.deepEqual(tasks.map((t) => t.id), ['a', 'b', 'c']);
});

test('exportPlanToMarkdown includes merged 4D sections and diligence statement', () => {
  const plan = makePlan({
    diligence: {
      ...makePlan().diligence,
      statementDraft: 'I verify all library facts personally.',
      attachedToProject: true,
      placement: 'footer',
    },
  });
  const md = exportPlanToMarkdown(plan);
  assert.match(md, /## 4\. Expert Discernment Lab/);
  assert.match(md, /## 5\. Project Execution \(Description–Discernment Loops\)/);
  assert.match(md, /Diligence Statement/);
  assert.match(md, /I verify all library facts personally/);
});

test('parseImportedPlan validates JSON structure and preserves 4D sections', () => {
  const badJson = parseImportedPlan('{not-json');
  assert.equal(badJson.ok, false);

  const valid = parseImportedPlan(
    JSON.stringify({
      title: 'Neighborhood Podcast Outline',
      category: 'creative',
      targetMinutes: 45,
      tasks: [{ title: 'Outline episode 1', mode: 'invalid-mode', estimatedMinutes: 25 }],
      diligence: {
        statementDraft: 'AI helped brainstorm episode titles.',
        attachedToProject: true,
        placement: 'appendix',
      },
    })
  );
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.plan.tasks[0].mode, 'collaborative');
    assert.equal(valid.plan.diligence.statementDraft, 'AI helped brainstorm episode titles.');
    assert.equal(valid.plan.diligence.placement, 'appendix');
  }
});
