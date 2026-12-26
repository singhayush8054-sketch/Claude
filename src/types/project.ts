export type ProjectCategory =
  | 'communication'
  | 'research'
  | 'creative'
  | 'learning';

export type DelegationMode = 'human' | 'collaborative' | 'ai';

export type PrimarySection =
  | 'delegation'
  | 'discernment'
  | 'execution'
  | 'diligence'
  | 'policy'
  | 'blueprint';

export type DelegationSubStep = 'project' | 'vision' | 'tasks';

export interface ProjectTemplate {
  id: string;
  category: ProjectCategory;
  title: string;
  summary: string;
  exampleDeliverable: string;
  suggestedMinutes: number;
  starterAudience: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface VisionBrief {
  audience: string;
  deliverableFormat: string;
  successCriteria: string;
  personalValue: string;
  constraints: string;
  visionMessages: ChatMessage[];
}

export interface DelegationTask {
  id: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  mode: DelegationMode;
  requiredSkills: string;
  humanStrengths: string;
  aiCapabilities: string;
  collaborationImpact: string;
  rationale: string;
  completed: boolean;
  coachMessages: ChatMessage[];
}

/* --- Module 2: Expert Discernment Lab --- */

export interface DiscernmentEvaluation {
  productNotes: string;
  processNotes: string;
  performanceNotes: string;
  rating: 'unrated' | 'weak' | 'solid' | 'strong';
}

export interface DiscernmentExplanation {
  id: string;
  label: string;
  angle: string;
  content: string;
  evaluation: DiscernmentEvaluation;
}

export interface DiscernmentReflection {
  domainKnowledgeUsed: string;
  noviceBlindSpot: string;
  discernmentLesson: string;
  coachMessages: ChatMessage[];
}

export interface DiscernmentLabState {
  domainTopic: string;
  specificAspect: string;
  explanations: DiscernmentExplanation[];
  strongestId: string | null;
  weakestId: string | null;
  strongestReason: string;
  weakestReason: string;
  improvedVersion: string;
  improvedSummary: string;
  reflection: DiscernmentReflection;
}

/* --- Module 3: Execution with Description-Discernment Loops --- */

export interface DescriptionApproach {
  productDescription: string;
  processDescription: string;
  performanceDescription: string;
}

export interface ExecutionLoopIteration {
  id: string;
  round: number;
  productPrompt: string;
  processPrompt: string;
  performancePrompt: string;
  aiOutput: string;
  productDiscernment: string;
  processDiscernment: string;
  performanceDiscernment: string;
  decision: 'pending' | 'refine' | 'keep' | 'discard';
  refinementFeedback: string;
  createdAt: string;
}

export interface TaskExecutionRecord {
  taskId: string;
  iterations: ExecutionLoopIteration[];
  finalIntegratedOutput: string;
}

export interface ProjectExecutionState {
  approach: DescriptionApproach;
  taskRecords: Record<string, TaskExecutionRecord>;
}

/* --- Module 4: Diligence Statement --- */

export interface DiligenceReflections {
  aiSystemsChosen: string;
  dataShared: string;
  privacyEthics: string;
  audienceExpectations: string;
  aiContributions: string;
  verificationSteps: string;
  qualityStandards: string;
  responsibilityTaken: string;
}

export type DiligencePlacement = 'footer' | 'appendix' | 'metadata';

export interface DiligenceState {
  reflections: DiligenceReflections;
  statementDraft: string;
  placement: DiligencePlacement;
  attachedToProject: boolean;
  updatedAt: string | null;
}

/* --- Shared Reflection & Legacy Future Notes --- */

export interface FuturePracticeNotes {
  descriptionNotes: string;
  discernmentNotes: string;
  diligenceNotes: string;
}

export interface CoachReflection {
  summary: string;
  blindSpots: string[];
  nextCourseTips: {
    description: string;
    discernment: string;
    diligence: string;
  };
  generatedAt: string;
}

export interface ProjectPlan {
  id: string;
  title: string;
  category: ProjectCategory;
  summary: string;
  targetMinutes: number;
  isSample?: boolean;
  createdAt: string;
  updatedAt: string;
  vision: VisionBrief;
  tasks: DelegationTask[];
  discernmentLab: DiscernmentLabState;
  execution: ProjectExecutionState;
  diligence: DiligenceState;
  futurePractice: FuturePracticeNotes;
  reflection: CoachReflection | null;
}

export interface DelegationSummary {
  totalTasks: number;
  completedTasks: number;
  analyzedTasks: number;
  totalMinutes: number;
  targetMinutes: number;
  minuteDelta: number;
  isOverBudget: boolean;
  humanCount: number;
  collaborativeCount: number;
  aiCount: number;
  humanMinutes: number;
  collaborativeMinutes: number;
  aiMinutes: number;
  humanPercent: number;
  collaborativePercent: number;
  aiPercent: number;
}

export interface PlanReadiness {
  hasProject: boolean;
  hasVisionSuccess: boolean;
  hasVisionMeaning: boolean;
  hasTasks: boolean;
  hasFullDelegationAnalysis: boolean;
  hasDiscernmentLab: boolean;
  hasExecutionLoops: boolean;
  hasDiligenceStatement: boolean;
  completedMilestones: number;
  totalMilestones: number;
}

export interface FourDProgress {
  delegationDone: boolean;
  discernmentDone: boolean;
  executionDone: boolean;
  diligenceDone: boolean;
  executionLoopCount: number;
  finalizedTaskCount: number;
  evaluatedExplanationCount: number;
  completedModules: number;
}

/* --- Module 5: Personal AI Policy --- */

export type PolicyContextPosture = 'allow' | 'conditional' | 'prohibit';
export type DisclosureLevel = 'none' | 'minimal' | 'standard' | 'detailed';

export interface PolicyContextStandard {
  id: string;
  contextName: string;
  posture: PolicyContextPosture;
  approvedUses: string;
  boundaries: string;
  humanRole: string;
}

export interface PolicyDataBoundaries {
  neverShare: string;
  anonymizeFirst: string;
  safeToShare: string;
  prePromptCheck: string;
}

export interface PolicyQualityControls {
  verificationSteps: string;
  voiceOriginalityCheck: string;
  signOffCriteria: string;
}

export interface PolicyEthicalIssue {
  id: string;
  issue: string;
  whyItMatters: string;
  mitigationHabit: string;
}

export interface PolicyDecisionCriterion {
  id: string;
  question: string;
  guidance: string;
}

export interface PolicyStakeholder {
  id: string;
  group: string;
  caresAbout: string;
  riskIfMisused: string;
  protection: string;
}

export interface PolicyDisclosureRule {
  id: string;
  context: string;
  level: DisclosureLevel;
  placement: string;
  rationale: string;
}

export interface PolicyAttributionTemplate {
  id: string;
  name: string;
  useCase: string;
  templateText: string;
}

export interface PersonalPolicyState {
  ownerName: string;
  fieldAndRole: string;
  scopeSummary: string;
  versionLabel: string;
  updatedAt: string;
  contextStandards: PolicyContextStandard[];
  dataBoundaries: PolicyDataBoundaries;
  qualityControls: PolicyQualityControls;
  ethicalIssues: PolicyEthicalIssue[];
  decisionCriteria: PolicyDecisionCriterion[];
  stakeholders: PolicyStakeholder[];
  disclosureRules: PolicyDisclosureRule[];
  attributionTemplates: PolicyAttributionTemplate[];
  detailedDisclosureCriteria: string;
  synthesizedPolicyDraft: string;
  partnerMessages: ChatMessage[];
}

export interface PolicyCompleteness {
  hasIdentity: boolean;
  hasContextStandards: boolean;
  hasDataBoundaries: boolean;
  hasQualityControls: boolean;
  hasEthicsAndDilemmas: boolean;
  hasStakeholders: boolean;
  hasDisclosureAndTemplates: boolean;
  completedSections: number;
  totalSections: number;
}

