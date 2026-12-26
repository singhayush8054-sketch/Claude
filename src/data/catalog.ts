import type {
  DiligenceState,
  DiscernmentLabState,
  ProjectCategory,
  ProjectExecutionState,
  ProjectPlan,
  ProjectTemplate,
} from '../types/project';

export const CATEGORY_LABELS: Record<ProjectCategory, string> = {
  communication: 'Communication',
  research: 'Research',
  creative: 'Creative',
  learning: 'Learning',
};

export const CATEGORY_DESCRIPTIONS: Record<ProjectCategory, string> = {
  communication: 'Presentations, explainers, proposals, and personal narratives.',
  research: 'Trend syntheses, pattern finding, comparisons, and historical deep dives.',
  creative: 'Stories, web structures, and original product or service concepts.',
  learning: 'Study plans, curated resources, tutorials, and mastery guides.',
};

export const DELEGATION_MODE_META = {
  human: {
    label: 'Human-led',
    shortLabel: 'Human',
    description: 'Owned primarily by you because voice, lived judgment, or accountability is decisive.',
    textClass: 'text-[#0F766E]',
    bgClass: 'bg-[#F0FDFA]',
    borderClass: 'border-[#99F6E4]',
    barClass: 'bg-[#0F766E]',
  },
  collaborative: {
    label: 'Collaborative',
    shortLabel: 'Collab',
    description: 'Co-created through tight iteration where your taste steers AI speed and range.',
    textClass: 'text-[#1D4ED8]',
    bgClass: 'bg-[#EFF6FF]',
    borderClass: 'border-[#BFDBFE]',
    barClass: 'bg-[#1D4ED8]',
  },
  ai: {
    label: 'AI-accelerated',
    shortLabel: 'AI-first',
    description: 'First pass generated or structured by AI, then reviewed and verified by you.',
    textClass: 'text-[#B45309]',
    bgClass: 'bg-[#FFFBEB]',
    borderClass: 'border-[#FDE68A]',
    barClass: 'bg-[#B45309]',
  },
} as const;

export const EXAMPLE_DILIGENCE_STATEMENT =
  'In creating this project, I collaborated with an AI assistant to assist with brainstorming options, structuring outlines, and critiquing drafts. I affirm that all AI-generated and co-created content underwent thorough review and evaluation. The final output accurately reflects my understanding, expertise, and intended meaning. While AI assistance was useful in the process, I maintain full responsibility for the content, its accuracy, and its presentation. This disclosure is made in the spirit of transparency and to acknowledge the role of AI in the creation process.';

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  // Communication Projects
  {
    id: 'comm-presentation',
    category: 'communication',
    title: 'Compelling topic presentation',
    summary: 'Create a compelling presentation outline and slide narrative on a topic you know well.',
    exampleDeliverable: '10-slide narrative deck outline with speaker notes',
    suggestedMinutes: 60,
    starterAudience: 'Curious non-specialist peers or colleagues',
  },
  {
    id: 'comm-explainer-series',
    category: 'communication',
    title: 'Complex topic explainer series',
    summary: 'Write a post or short series of posts explaining a complex topic to a general audience.',
    exampleDeliverable: '3-part plain-language article series with analogies',
    suggestedMinutes: 60,
    starterAudience: 'General readers without technical background',
  },
  {
    id: 'comm-proposal-pitch',
    category: 'communication',
    title: 'Idea proposal or pitch',
    summary: 'Develop a clear proposal or pitch for an idea, initiative, or project you want to pursue.',
    exampleDeliverable: '2-page persuasive proposal with scope and first step',
    suggestedMinutes: 60,
    starterAudience: 'Decision-maker, team lead, or community sponsor',
  },
  {
    id: 'comm-bio-materials',
    category: 'communication',
    title: 'Personal or professional bio',
    summary: 'Create a sharp personal or professional bio paired with supporting talking points.',
    exampleDeliverable: 'Short, medium, and speaker bios with proof points',
    suggestedMinutes: 45,
    starterAudience: 'Hiring managers, conference hosts, or collaborators',
  },

  // Research Projects
  {
    id: 'res-emerging-tech',
    category: 'research',
    title: 'Emerging trend brief',
    summary: 'Research and summarize the current state, trade-offs, and open questions of an emerging technology or trend.',
    exampleDeliverable: 'Structured briefing memo with key signals and risks',
    suggestedMinutes: 60,
    starterAudience: 'Practitioners deciding where to pay attention',
  },
  {
    id: 'res-dataset-analysis',
    category: 'research',
    title: 'Dataset pattern recommendations',
    summary: 'Analyze a dataset to identify meaningful patterns, anomalies, and practical recommendations.',
    exampleDeliverable: 'Findings summary with 3 prioritized recommendations',
    suggestedMinutes: 60,
    starterAudience: 'Stakeholders acting on the data',
  },
  {
    id: 'res-comparison-matrix',
    category: 'research',
    title: 'Product or approach comparison',
    summary: 'Compare multiple products, services, or approaches against clear criteria and recommend one.',
    exampleDeliverable: 'Weighted comparison table and justified recommendation',
    suggestedMinutes: 60,
    starterAudience: 'Yourself or a team making a purchase or workflow decision',
  },
  {
    id: 'res-historical-event',
    category: 'research',
    title: 'Historical event deep dive',
    summary: 'Investigate a historical event and present your findings in an engaging, clear format.',
    exampleDeliverable: 'Annotated timeline with turning points and takeaways',
    suggestedMinutes: 60,
    starterAudience: 'History-curious general readers',
  },

  // Creative Projects
  {
    id: 'cre-short-story',
    category: 'creative',
    title: 'Short story blueprint',
    summary: 'Outline a short story with distinct characters, core conflict, atmosphere, and scene progression.',
    exampleDeliverable: 'Character sheets, premise, and 5-act beat outline',
    suggestedMinutes: 60,
    starterAudience: 'Fiction readers who enjoy grounded, character-led stories',
  },
  {
    id: 'cre-website-structure',
    category: 'creative',
    title: 'Simple website structure',
    summary: 'Design a simple website information architecture with draft content for key pages.',
    exampleDeliverable: 'Sitemap and core page copy for 4 essential pages',
    suggestedMinutes: 60,
    starterAudience: 'First-time visitors evaluating your work or offering',
  },
  {
    id: 'cre-product-concept',
    category: 'creative',
    title: 'Product or experience concept',
    summary: 'Develop a concept for a new product, service, or memorable in-person/digital experience.',
    exampleDeliverable: 'Concept brief covering user journey, hook, and MVP test',
    suggestedMinutes: 60,
    starterAudience: 'Target participants or early testers',
  },

  // Learning Projects
  {
    id: 'lrn-skill-plan',
    category: 'learning',
    title: 'Structured skill learning plan',
    summary: 'Create a focused, week-by-week learning plan for a skill you want to develop.',
    exampleDeliverable: '4-week roadmap with practice drills and milestones',
    suggestedMinutes: 50,
    starterAudience: 'Yourself starting from your current baseline',
  },
  {
    id: 'lrn-resource-collection',
    category: 'learning',
    title: 'Curated resource collection',
    summary: 'Build an annotated collection of high-signal resources on a topic you are learning about.',
    exampleDeliverable: 'Categorized reading/viewing guide with difficulty tiers',
    suggestedMinutes: 60,
    starterAudience: 'Beginners and intermediates avoiding information overload',
  },
  {
    id: 'lrn-process-tutorial',
    category: 'learning',
    title: 'Step-by-step tutorial or guide',
    summary: 'Develop a clear tutorial or guide for a process or workflow you understand well.',
    exampleDeliverable: 'Illustrated walkthrough with common pitfalls and checks',
    suggestedMinutes: 60,
    starterAudience: 'Someone completing the process for the very first time',
  },
  {
    id: 'lrn-study-materials',
    category: 'learning',
    title: 'Topic mastery study kit',
    summary: 'Create a cohesive set of study materials—summaries, examples, and self-checks—for a topic.',
    exampleDeliverable: 'Concept sheet, 10 practice questions, and memory prompts',
    suggestedMinutes: 60,
    starterAudience: 'Yourself preparing to explain or apply the topic',
  },
];

export function createEmptyDiscernmentLab(): DiscernmentLabState {
  return {
    domainTopic: '',
    specificAspect: '',
    explanations: [],
    strongestId: null,
    weakestId: null,
    strongestReason: '',
    weakestReason: '',
    improvedVersion: '',
    improvedSummary: '',
    reflection: {
      domainKnowledgeUsed: '',
      noviceBlindSpot: '',
      discernmentLesson: '',
      coachMessages: [],
    },
  };
}

export function createEmptyExecutionState(): ProjectExecutionState {
  return {
    approach: {
      productDescription: '',
      processDescription: '',
      performanceDescription: '',
    },
    taskRecords: {},
  };
}

export function createEmptyDiligenceState(): DiligenceState {
  return {
    reflections: {
      aiSystemsChosen: '',
      dataShared: '',
      privacyEthics: '',
      audienceExpectations: '',
      aiContributions: '',
      verificationSteps: '',
      qualityStandards: '',
      responsibilityTaken: '',
    },
    statementDraft: '',
    placement: 'footer',
    attachedToProject: false,
    updatedAt: null,
  };
}

export const SAMPLE_PROJECT_PLAN: ProjectPlan = {
  id: 'sample-explainer-series',
  title: 'Explain Urban Heat Islands in 3 Short Posts',
  category: 'communication',
  summary: 'Write a clear, memorable 3-part explainer showing neighbors why city blocks differ by 8°C and what small street-level fixes actually cool them down.',
  targetMinutes: 60,
  isSample: true,
  createdAt: '2026-12-20T09:00:00.000Z',
  updatedAt: '2026-12-22T14:30:00.000Z',
  vision: {
    audience: 'Apartment renters and neighborhood residents who feel summer heat directly but skip technical climate papers.',
    deliverableFormat: 'Three 350-word posts with one vivid everyday analogy per post and a practical closing takeaway.',
    successCriteria: 'A neighbor with no science background reads all three posts in under 5 minutes, can explain why dark asphalt traps heat at night, and shares one realistic block-level idea.',
    personalValue: 'Summer heat on my own street sparked my interest in urban design. Translating the physics into everyday observations sharpens my writing voice and helps my local community talk about tree cover concretely.',
    constraints: 'Complete within 60 minutes. Avoid jargon without defining it. Verify every temperature claim before sharing.',
    visionMessages: [
      {
        id: 'sample-v1',
        role: 'assistant',
        content: 'This is a vivid, grounded topic. Who specifically do you picture reading these three posts, and what do you want them to notice the next time they walk down their own block?',
        timestamp: '2026-12-20T09:02:00.000Z',
      },
      {
        id: 'sample-v2',
        role: 'user',
        content: 'Neighbors and renters in my city. I want them to notice why the bus stop without shade feels brutal even after sunset, and know it is not just bad luck.',
        timestamp: '2026-12-20T09:04:00.000Z',
      },
      {
        id: 'sample-v3',
        role: 'assistant',
        content: 'That evening bus-stop image is far stronger than an abstract statistic. What would make this series feel personally meaningful to you once it is finished—beyond simply getting the science right?',
        timestamp: '2026-12-20T09:05:00.000Z',
      },
    ],
  },
  tasks: [
    {
      id: 'sample-task-1',
      title: 'Pick the 3-post narrative arc and core hook',
      description: 'Decide what each post proves and anchor the series with a personal street-level observation.',
      estimatedMinutes: 12,
      mode: 'human',
      requiredSkills: 'Editorial instinct, firsthand observation of local streets, audience empathy.',
      humanStrengths: 'Only I know what the evening walk home actually feels like and what tone lands with my neighbors without sounding preachy.',
      aiCapabilities: 'Can pressure-test sequencing and surface angles I overlooked, such as nighttime thermal release vs. daytime glare.',
      collaborationImpact: 'Draft the hook myself first, then ask for 3 alternative post sequences to stress-test clarity.',
      rationale: 'Voice and lived detail are the reason anyone keeps reading past paragraph one.',
      completed: true,
      coachMessages: [],
    },
    {
      id: 'sample-task-2',
      title: 'Gather key temperature mechanisms and analogies',
      description: 'Identify 3–4 everyday analogies explaining albedo, thermal mass, and evapotranspiration accurately.',
      estimatedMinutes: 15,
      mode: 'collaborative',
      requiredSkills: 'Physics translation, analogy craft, quick sanity-checking against credible urban climate science.',
      humanStrengths: 'Selecting analogies that feel concrete and honest rather than gimmicky or misleading.',
      aiCapabilities: 'Fast generation of 8–10 candidate analogies and clear breakdowns of hidden caveats in each one.',
      collaborationImpact: 'Brainstorm broadly with AI, pick the single sharpest analogy per post, and tighten the phrasing myself.',
      rationale: 'Rapid exploration paired with human taste produces clearer explanations in half the time.',
      completed: true,
      coachMessages: [],
    },
    {
      id: 'sample-task-3',
      title: 'Draft the 3 posts in a consistent voice',
      description: 'Write roughly 350 words per post matching the arc, rhythm, and closing takeaway.',
      estimatedMinutes: 18,
      mode: 'collaborative',
      requiredSkills: 'Rhythm, conversational clarity, restraint against bloated filler.',
      humanStrengths: 'Cutting clichés, keeping paragraphs punchy, and ensuring local specificity stays authentic.',
      aiCapabilities: 'Converting bulleted notes into clean transition drafts and testing alternate opening sentences.',
      collaborationImpact: 'Write Post 1 opening and tone anchor manually, then iterate on structure and pacing across Posts 2 and 3.',
      rationale: 'Keeping my own voice anchor avoids generic explainer prose while saving drafting friction.',
      completed: false,
      coachMessages: [],
    },
    {
      id: 'sample-task-4',
      title: 'Fact-check claims and polish readability',
      description: 'Audit numerical claims, check reading level, remove undefined jargon, and format for mobile reading.',
      estimatedMinutes: 15,
      mode: 'ai',
      requiredSkills: 'Line editing, jargon detection, source verification checklist.',
      humanStrengths: 'Final sign-off against primary sources (city heat maps or municipal forestry reports) before publishing.',
      aiCapabilities: 'Flagging unsupported claims, spotting dense sentences, and generating tight headline variants.',
      collaborationImpact: 'Use AI to produce a red-flag audit list, then verify each flagged figure myself.',
      rationale: 'Structured critique catches blind spots fast, provided human diligence confirms factual accuracy.',
      completed: false,
      coachMessages: [],
    },
  ],
  discernmentLab: {
    domainTopic: 'Urban microclimates & street heat',
    specificAspect: 'Why asphalt stays hotter than tree-shaded parks after sunset',
    explanations: [
      {
        id: 'sample-exp-a',
        label: 'Explanation A',
        angle: 'Everyday analogy',
        content:
          'Think of a dark asphalt street like a cast-iron skillet left on a sunny stovetop all afternoon. Even after you turn off the sun, the skillet keeps radiating warmth into the kitchen for hours. A grassy, shaded park behaves more like a damp cotton towel: trees block direct sunlight from hitting the ground, and leaves release moisture that carries heat away into the evening air instead of banking it underfoot.',
        evaluation: {
          productNotes: 'Accurate core contrast, accessible for non-specialists, though it simplifies airflow and waste heat from traffic.',
          processNotes: 'Smooth analogy bridge from storage to evening release.',
          performanceNotes: 'Warm and memorable; zero unnecessary jargon.',
          rating: 'strong',
        },
      },
      {
        id: 'sample-exp-b',
        label: 'Explanation B',
        angle: 'Simple slogan summary',
        content:
          'Cities get hotter because they are painted black and do not have enough plants. Painting every road white would immediately erase the urban heat island effect and drop summer temperatures by half in every neighborhood.',
        evaluation: {
          productNotes: 'Oversimplifies and contains a misleading claim: reflective paint alone cannot cut heat in half and can reflect glare onto pedestrians if misused.',
          processNotes: 'Skips thermal mass, canyon geometry, and shade canopy entirely.',
          performanceNotes: 'Too confident and breezy for an accurate explainer.',
          rating: 'weak',
        },
      },
      {
        id: 'sample-exp-c',
        label: 'Explanation C',
        angle: 'Mechanistic systems view',
        content:
          'Urban heat retention results from three interacting factors: low albedo surfaces absorb more shortwave solar radiation, high thermal mass materials (asphalt, concrete, masonry) store heat and re-emit longwave radiation at night, and reduced vegetative cover limits evapotranspiration. Tall buildings also reduce the sky-view factor, slowing overnight radiative cooling while trapping air pollutants and waste heat from vehicles and air conditioning.',
        evaluation: {
          productNotes: 'High factual precision, introduces sky-view factor and AC waste heat.',
          processNotes: 'Logically layered across radiation, storage, and geometry.',
          performanceNotes: 'Accurate terminology, though dense for renters reading on a phone.',
          rating: 'solid',
        },
      },
    ],
    strongestId: 'sample-exp-a',
    weakestId: 'sample-exp-b',
    strongestReason: 'The skillet vs. damp towel analogy immediately clarifies nighttime heat release without requiring jargon.',
    weakestReason: 'It falsely promises reflective paint cuts heat in half and ignores shade canopy, airflow, and pedestrian glare.',
    improvedVersion:
      'Think of dark asphalt like a cast-iron skillet left in the sun: low albedo lets it soak up energy fast, and high thermal mass keeps releasing that warmth long after sunset. White or cool roofs help reflect incoming glare, but street-level relief usually needs layered fixes—dense shade canopy to cool people directly, moisture from vegetation, and open corridors that let evening breezes clear out trapped heat from buildings and traffic.',
    improvedSummary: 'Combined Explanation A’s sensory hook with Explanation C’s accuracy while removing Explanation B’s misleading silver-bullet claim.',
    reflection: {
      domainKnowledgeUsed: 'I know pedestrian heat stress depends heavily on radiant temperature, shade, and glare—not just surface color.',
      noviceBlindSpot: 'A newcomer might find Explanation B persuasive because it sounds punchy and offers a neat one-line fix.',
      discernmentLesson: 'Even fluent, confident prose can hide major omissions. Domain judgment catches false simplicity immediately.',
      coachMessages: [],
    },
  },
  execution: {
    approach: {
      productDescription: 'Three 300–350 word posts tailored for mobile readers, one analogy per post, plain conversational English, zero alarmism.',
      processDescription: 'Start with a concrete street observation, propose 3–5 analogy candidates with trade-offs, draft tight transitions, then run a factual claim check.',
      performanceDescription: 'Be direct and willing to push back on clichés. Prefer concrete sensory wording over abstract climate buzzwords.',
    },
    taskRecords: {
      'sample-task-2': {
        taskId: 'sample-task-2',
        iterations: [
          {
            id: 'sample-iter-1',
            round: 1,
            productPrompt: 'Give me 3 concrete everyday analogies for thermal mass, albedo, and evapotranspiration that fit a 350-word neighborhood post.',
            processPrompt: 'For each analogy, list what it explains accurately and one caveat where the metaphor breaks down.',
            performancePrompt: 'Keep it concise and skip dramatic wording.',
            aiOutput:
              '1. Thermal mass — Cast-iron skillet left in the sun: stores daytime energy and radiates warmth after sunset. Caveat: ignores wind cooling streets faster in open plazas.\n2. Albedo — Black vs. white cotton T-shirt on a bright patio: reflects or absorbs incoming rays. Caveat: bright roads at street level can bounce glare onto walkers and parked cars.\n3. Evapotranspiration — Damp towel hanging in a breeze: moisture pulls heat away as it evaporates. Caveat: dry drought-stressed soil slows this effect dramatically.',
            productDiscernment: 'All three land clearly and stay under 3 lines each.',
            processDiscernment: 'Listing caveats immediately caught the glare risk before drafting.',
            performanceDiscernment: 'Crisp, grounded tone—zero fluff.',
            decision: 'keep',
            refinementFeedback: '',
            createdAt: '2026-12-22T12:15:00.000Z',
          },
        ],
        finalIntegratedOutput:
          'Chosen analogies: cast-iron skillet for nighttime asphalt warmth (Post 1), black vs. white shirt plus a note about glare (Post 2), and damp towel in a breeze for healthy street trees (Post 3).',
      },
    },
  },
  diligence: {
    reflections: {
      aiSystemsChosen: 'Used the built-in planning and drafting assistant to pressure-test outlines, explore analogies, and flag jargon.',
      dataShared: 'Shared my own street observations, target audience description, and draft outlines—no private or sensitive personal data.',
      privacyEthics: 'Avoided uploading neighbors’ names, photos, or exact home addresses.',
      audienceExpectations: 'Neighbors and local renters expect honest, non-alarmist reporting and clear distinction between lived observation and technical sources.',
      aiContributions: 'Brainstormed analogy options with caveats, reviewed transitions for reading clarity, and generated a verification checklist.',
      verificationSteps: 'Cross-checked every temperature range against local municipal urban-heat maps before publishing.',
      qualityStandards: 'Kept my own opening anecdote, trimmed filler phrases, and ensured zero false silver-bullet claims remained.',
      responsibilityTaken: 'I take full responsibility for accuracy, tone, local context, and every recommendation shared with neighbors.',
    },
    statementDraft:
      'In creating this 3-part urban heat island explainer series, I collaborated with an AI planning and writing assistant to pressure-test post sequencing, brainstorm everyday analogies with caveats, and audit drafts for jargon and clarity. No private or identifying neighbor information was shared during the process. All factual claims—including urban-rural temperature differences and cooling interventions—are cross-checked against public municipal heat data before publication, and the final voice and framing reflect my own observations and judgment. I take full responsibility for the accuracy, balance, and presentation of this series.',
    placement: 'footer',
    attachedToProject: true,
    updatedAt: '2026-12-22T14:30:00.000Z',
  },
  futurePractice: {
    descriptionNotes: 'Specify exact audience (apartment renters), tone (observational, calm), max length (350 words), and what to avoid (alarmism).',
    discernmentNotes: 'Watch for overly neat analogies that imply paint alone fixes urban heat when shade canopy and airflow carry much of the real impact.',
    diligenceNotes: 'Verify the exact °C day vs. night urban-rural difference from my city’s latest heat-island dataset before publishing.',
  },
  reflection: null,
};

export function createBlankPlan(overrides?: Partial<ProjectPlan>): ProjectPlan {
  const now = new Date().toISOString();
  const id = `plan-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  return {
    id,
    title: '',
    category: 'communication',
    summary: '',
    targetMinutes: 60,
    isSample: false,
    createdAt: now,
    updatedAt: now,
    vision: {
      audience: '',
      deliverableFormat: '',
      successCriteria: '',
      personalValue: '',
      constraints: 'Keep total scope manageable within ~1 hour.',
      visionMessages: [],
    },
    tasks: [],
    discernmentLab: createEmptyDiscernmentLab(),
    execution: createEmptyExecutionState(),
    diligence: createEmptyDiligenceState(),
    futurePractice: {
      descriptionNotes: '',
      discernmentNotes: '',
      diligenceNotes: '',
    },
    reflection: null,
    ...overrides,
  };
}
