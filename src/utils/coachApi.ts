import type {
  ChatMessage,
  CoachReflection,
  DelegationMode,
  DelegationTask,
  DescriptionApproach,
  DiligenceReflections,
  DiscernmentExplanation,
  PersonalPolicyState,
  ProjectPlan,
  VisionBrief,
} from '../types/project';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const payload = (await response.json().catch(() => ({}))) as { error?: string };
  if (!response.ok) {
    throw new Error(payload.error || `Request failed (${response.status}).`);
  }
  return payload as T;
}

/* --- Module 1: Delegation & Vision --- */

export interface VisionCoachResponse {
  reply: string;
  suggestedUpdates: Partial<
    Pick<
      VisionBrief,
      'audience' | 'deliverableFormat' | 'successCriteria' | 'personalValue' | 'constraints'
    >
  >;
}

export async function askVisionCoach(params: {
  project: Pick<ProjectPlan, 'title' | 'category' | 'summary' | 'targetMinutes'>;
  vision: VisionBrief;
  history: ChatMessage[];
  userMessage?: string;
}): Promise<VisionCoachResponse> {
  return postJson<VisionCoachResponse>('/api/coach/vision', params);
}

export interface SuggestedTaskDraft {
  title: string;
  description: string;
  estimatedMinutes: number;
  mode: DelegationMode;
  requiredSkills: string;
  humanStrengths: string;
  aiCapabilities: string;
  collaborationImpact: string;
  rationale: string;
}

export async function requestSuggestedTasks(params: {
  project: Pick<ProjectPlan, 'title' | 'category' | 'summary' | 'targetMinutes'>;
  vision: VisionBrief;
  existingTaskTitles: string[];
}): Promise<{ tasks: SuggestedTaskDraft[] }> {
  return postJson<{ tasks: SuggestedTaskDraft[] }>('/api/coach/suggest-tasks', params);
}

export interface DelegationCoachResponse {
  reply: string;
  analysisSuggestions: {
    requiredSkills: string;
    humanStrengths: string;
    aiCapabilities: string;
    collaborationImpact: string;
    recommendedMode: string;
    rationale: string;
  };
}

export async function askDelegationCoach(params: {
  project: Pick<ProjectPlan, 'title' | 'category' | 'summary' | 'targetMinutes'>;
  vision: VisionBrief;
  task: DelegationTask;
  history: ChatMessage[];
  userMessage?: string;
}): Promise<DelegationCoachResponse> {
  return postJson<DelegationCoachResponse>('/api/coach/delegation', params);
}

export async function requestPlanReflection(plan: ProjectPlan): Promise<CoachReflection> {
  return postJson<CoachReflection>('/api/coach/synthesize-plan', { plan });
}

/* --- Module 2: Expert Discernment Lab --- */

export async function generateThreeExplanations(params: {
  domainTopic: string;
  specificAspect: string;
}): Promise<{
  explanations: Array<{
    label: string;
    angle: string;
    content: string;
  }>;
}> {
  return postJson('/api/discernment/generate-three', params);
}

export async function refineExplanation(params: {
  domainTopic: string;
  specificAspect: string;
  explanations: DiscernmentExplanation[];
  strongestId: string | null;
  weakestId: string | null;
  strongestReason: string;
  weakestReason: string;
}): Promise<{ improvedVersion: string; improvedSummary: string }> {
  return postJson('/api/discernment/refine', params);
}

export async function askDiscernmentReflectionCoach(params: {
  domainTopic: string;
  specificAspect: string;
  strongestReason: string;
  weakestReason: string;
  domainKnowledgeUsed: string;
  noviceBlindSpot: string;
  discernmentLesson: string;
  history: ChatMessage[];
  userMessage?: string;
}): Promise<{ reply: string }> {
  return postJson('/api/discernment/reflect', params);
}

/* --- Module 3: Execution Description–Discernment Loops --- */

export async function runExecutionLoop(params: {
  project: Pick<ProjectPlan, 'title' | 'category' | 'summary'>;
  vision: VisionBrief;
  approach: DescriptionApproach;
  task: DelegationTask;
  productPrompt: string;
  processPrompt: string;
  performancePrompt: string;
  previousOutput?: string;
  refinementFeedback?: string;
}): Promise<{ aiOutput: string }> {
  return postJson('/api/execution/run-loop', params);
}

/* --- Module 4: Diligence Statement --- */

export async function draftDiligenceStatement(params: {
  plan: Pick<ProjectPlan, 'title' | 'category' | 'summary' | 'vision' | 'tasks'>;
  executionLoopCount: number;
  reflections: DiligenceReflections;
}): Promise<{ statementDraft: string }> {
  return postJson('/api/diligence/draft', params);
}

/* --- Module 5: Personal AI Policy --- */

export async function askPolicyPartner(params: {
  policy: PersonalPolicyState;
  history: ChatMessage[];
  userMessage?: string;
  perspective?: string;
}): Promise<{ reply: string; suggestedConsideration: string }> {
  return postJson('/api/policy/partner', params);
}

export async function draftPolicySummary(params: {
  policy: PersonalPolicyState;
}): Promise<{ synthesizedPolicyDraft: string }> {
  return postJson('/api/policy/draft', params);
}

