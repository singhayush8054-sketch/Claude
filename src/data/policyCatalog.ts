import type { PersonalPolicyState } from '../types/project';

export const POLICY_POSTURE_META = {
  allow: {
    label: 'Encouraged',
    textClass: 'text-[#0F766E]',
    bgClass: 'bg-[#F0FDFA]',
    borderClass: 'border-[#99F6E4]',
  },
  conditional: {
    label: 'Conditional',
    textClass: 'text-[#B45309]',
    bgClass: 'bg-[#FFFBEB]',
    borderClass: 'border-[#FDE68A]',
  },
  prohibit: {
    label: 'Human only',
    textClass: 'text-[#991B1B]',
    bgClass: 'bg-[#FEF2F2]',
    borderClass: 'border-[#FECACA]',
  },
} as const;

export const DISCLOSURE_LEVEL_META = {
  none: {
    label: 'None needed',
    textClass: 'text-[#64748B]',
  },
  minimal: {
    label: 'Minimal',
    textClass: 'text-[#0F766E]',
  },
  standard: {
    label: 'Standard',
    textClass: 'text-[#1D4ED8]',
  },
  detailed: {
    label: 'Detailed',
    textClass: 'text-[#B45309]',
  },
} as const;

export function createEmptyPolicy(): PersonalPolicyState {
  return {
    ownerName: '',
    fieldAndRole: '',
    scopeSummary: '',
    versionLabel: 'v1.0',
    updatedAt: new Date().toISOString(),
    contextStandards: [
      {
        id: `ctx-${Date.now()}-1`,
        contextName: 'Personal learning & exploration',
        posture: 'allow',
        approvedUses: '',
        boundaries: '',
        humanRole: '',
      },
    ],
    dataBoundaries: {
      neverShare: '',
      anonymizeFirst: '',
      safeToShare: '',
      prePromptCheck: '',
    },
    qualityControls: {
      verificationSteps: '',
      voiceOriginalityCheck: '',
      signOffCriteria: '',
    },
    ethicalIssues: [],
    decisionCriteria: [],
    stakeholders: [],
    disclosureRules: [],
    attributionTemplates: [],
    detailedDisclosureCriteria: '',
    synthesizedPolicyDraft: '',
    partnerMessages: [],
  };
}

export const SAMPLE_PERSONAL_POLICY: PersonalPolicyState = {
  ownerName: 'My Personal Practice',
  fieldAndRole: 'Civic research, public science writing & everyday professional work',
  scopeSummary:
    'Applies to all research synthesis, public explainers, community communications, workplace documents, and personal learning workflows where AI tools participate.',
  versionLabel: 'v1.0',
  updatedAt: '2026-12-22T15:00:00.000Z',
  contextStandards: [
    {
      id: 'ctx-learning',
      contextName: 'Personal learning & brainstorming',
      posture: 'allow',
      approvedUses: 'Generating analogies, quizzing understanding, exploring counterarguments, outlining study plans.',
      boundaries: 'Never treat fluent explanations as verified facts without checking primary sources.',
      humanRole: 'Decide what questions matter and test understanding in my own words.',
    },
    {
      id: 'ctx-public',
      contextName: 'Public writing & community explainers',
      posture: 'conditional',
      approvedUses: 'Pressure-testing structure, surfacing jargon, drafting alternative headlines, spotting missing caveats.',
      boundaries: 'Do not publish unedited AI prose as personal lived experience or firsthand reporting.',
      humanRole: 'Anchor the piece with real observations, verify all facts, and edit final voice line by line.',
    },
    {
      id: 'ctx-work',
      contextName: 'Workplace & client deliverables',
      posture: 'conditional',
      approvedUses: 'Summarizing public background materials, formatting tables, checking readability and clarity.',
      boundaries: 'Never upload confidential client files, contracts, or internal metrics without explicit permission.',
      humanRole: 'Own every recommendation, confirm compliance with client rules, and disclose AI assistance appropriately.',
    },
    {
      id: 'ctx-sensitive',
      contextName: 'High-stakes advice & personal testimony',
      posture: 'prohibit',
      approvedUses: 'None for final judgments, personal endorsements, recommendations of real people, or medical/legal advice.',
      boundaries: 'Keep sensitive interpersonal messages, references, and ethical judgments strictly human-authored.',
      humanRole: 'Exercise direct human empathy, accountability, and professional review.',
    },
  ],
  dataBoundaries: {
    neverShare:
      'Government IDs, passwords, API keys, medical or financial records, non-public client NDAs, private emails, neighbors’ names or addresses, and unreleased personal photos.',
    anonymizeFirst:
      'Survey responses, workplace feedback notes, community anecdotes, and draft budgets—strip all identifying names, locations, and exact dates before sharing.',
    safeToShare:
      'Published reports, open datasets, conceptual questions, blank templates, and my own non-sensitive draft outlines or writing notes.',
    prePromptCheck:
      'Before hitting send, pause and ask: “Would I feel comfortable if this prompt were read aloud to everyone mentioned in it?”',
  },
  qualityControls: {
    verificationSteps:
      'Cross-check every statistic, date, citation, and technical claim against primary sources (official datasets, municipal maps, or peer-reviewed papers) rather than trusting AI citations.',
    voiceOriginalityCheck:
      'Read drafts aloud to catch generic phrasing, inflated promises, and clichés; verify that personal anecdotes and concrete observations come exclusively from my real experience.',
    signOffCriteria:
      'I can explain and defend every claim without notes, every limitation or caveat is honestly stated, and I am ready to put my name on the final work.',
  },
  ethicalIssues: [
    {
      id: 'eth-accuracy',
      issue: 'Confident oversimplification & misinformation',
      whyItMatters: 'Fluent prose hides subtle errors—such as overselling single fixes for complex civic issues—eroding public trust.',
      mitigationHabit: 'Always ask for trade-offs and caveats alongside explanations, and verify numbers independently.',
    },
    {
      id: 'eth-bias',
      issue: 'Framing bias & invisible perspectives',
      whyItMatters: 'Default outputs often favor majority or affluent contexts while overlooking renters, seniors, or lower-income neighborhoods.',
      mitigationHabit: 'Explicitly ask who might be excluded or disproportionately affected before finalizing recommendations.',
    },
    {
      id: 'eth-attribution',
      issue: 'Credit, originality & authenticity',
      whyItMatters: 'Presenting AI-assisted drafts as wholly solitary effort blurs trust with readers, editors, and collaborators.',
      mitigationHabit: 'Disclose material AI assistance honestly and never fabricate firsthand observation or emotional testimony.',
    },
  ],
  decisionCriteria: [
    {
      id: 'crit-consent',
      question: 'Consent & privacy: Did everyone whose data or words appear agree to this use?',
      guidance: 'If consent is unclear or absent, do not submit the material to an external AI system.',
    },
    {
      id: 'crit-harm',
      question: 'Proportional harm: Who bears the downside if this output is wrong or misleading?',
      guidance: 'Higher stakes demand stricter human verification, expert review, or opting out of AI entirely.',
    },
    {
      id: 'crit-transparency',
      question: 'Honesty test: Would a reader feel misled if they knew exactly how AI was involved?',
      guidance: 'When the answer is yes or maybe, escalate disclosure or shift the task back to human work.',
    },
    {
      id: 'crit-accountability',
      question: 'Ownership: Am I willing to stand behind this output and fix any error myself?',
      guidance: 'Never blame an AI tool for a mistake in published, submitted, or client-facing work.',
    },
  ],
  stakeholders: [
    {
      id: 'stk-readers',
      group: 'Readers & community members',
      caresAbout: 'Accurate, plain-language guidance free from alarmism or hidden manipulation.',
      riskIfMisused: 'Acting on oversimplified advice or losing trust in local information sources.',
      protection: 'Primary-source fact-checking, explicit caveats, and clear footer transparency statements.',
    },
    {
      id: 'stk-clients',
      group: 'Colleagues, employers & clients',
      caresAbout: 'Confidentiality, dependable quality, and adherence to organizational policy.',
      riskIfMisused: 'Leaking sensitive information or shipping unverified analysis under tight deadlines.',
      protection: 'Strict redaction rules, explicit permission before workplace use, and full accountability.',
    },
    {
      id: 'stk-subjects',
      group: 'People represented in stories or data',
      caresAbout: 'Fair representation, dignity, and protection of personal privacy.',
      riskIfMisused: 'Exposure of identifying details or flattening nuanced lived experiences into stereotypes.',
      protection: 'Zero identifying details in prompts and intentional checking for missing perspectives.',
    },
  ],
  disclosureRules: [
    {
      id: 'disc-private',
      context: 'Private notes, study flashcards & brainstorming',
      level: 'none',
      placement: 'Not required (internal use only)',
      rationale: 'No external audience is relying on authorship claims or public trust.',
    },
    {
      id: 'disc-editing',
      context: 'Grammar, readability & light copyediting',
      level: 'minimal',
      placement: 'Optional short note upon request',
      rationale: 'Substance, structure, and voice remain fully human-authored.',
    },
    {
      id: 'disc-collab',
      context: 'Public explainers, reports & co-structured drafts',
      level: 'standard',
      placement: 'Footer note or brief project disclosure',
      rationale: 'Readers deserve clarity when AI materially shaped outlines, analogies, or audits.',
    },
    {
      id: 'disc-highstakes',
      context: 'Decision memos, datasets & policy-facing briefs',
      level: 'detailed',
      placement: 'Dedicated Appendix or Methods section',
      rationale: 'High reliance requires naming roles, data boundaries, and exact verification steps.',
    },
  ],
  attributionTemplates: [
    {
      id: 'tpl-minimal',
      name: 'Minimal — Editing & Clarity',
      useCase: 'Short emails, newsletters, or light structural cleanup.',
      templateText:
        'An AI writing assistant was used lightly for clarity and copyediting. All ideas, facts, and final wording are my own.',
    },
    {
      id: 'tpl-standard',
      name: 'Standard — Collaborative Project',
      useCase: 'Public articles, presentations, explainers, and guides.',
      templateText:
        'I collaborated with an AI assistant to brainstorm options, refine outlines, and check drafts for clarity and jargon. No private or confidential data was shared. All factual claims were independently verified against primary sources, and I take full responsibility for the final content and voice.',
    },
    {
      id: 'tpl-detailed',
      name: 'Detailed — Research or Workplace Brief',
      useCase: 'Decision-supporting analysis, client deliverables, or formal submissions.',
      templateText:
        'AI Disclosure & Verification: An AI assistant supported [specific tasks, e.g., literature structuring, analogy drafting, and consistency audits]. Input data was limited to [public / anonymized materials]. [Name of confidential sources] were excluded. Every quantitative figure and source reference was verified by hand against [primary dataset/report]. All judgments, recommendations, and accountability rest solely with me.',
    },
  ],
  detailedDisclosureCriteria:
    'Provide a detailed disclosure whenever: (1) AI generates or substantially reshapes more than structure/copyediting; (2) readers or decision-makers will rely on the work for financial, policy, safety, or institutional choices; (3) an employer, publisher, educator, or client asks for AI transparency; or (4) omitting the disclosure could reasonably surprise a skeptical reader.',
  synthesizedPolicyDraft:
    'I collaborate with AI tools as a thinking partner for brainstorming, structuring, jargon audits, and rapid exploration—never as a substitute for lived experience, primary-source verification, or direct human accountability. In personal learning and early drafting, AI use is encouraged; in public writing and workplace deliverables, it is conditional on clear human ownership and factual review; and in high-stakes advice, endorsements, or sensitive personal testimony, decisions remain strictly human-only.\n\nI protect privacy by never submitting credentials, personal records, confidential client materials, or identifying details of private individuals, and by redacting community notes or budgets before prompting. Before sharing any AI-assisted work, I verify claims against primary sources, read drafts aloud to preserve my genuine voice, and pause to ask who might be overlooked or negatively affected by oversimplified framing. When resolving gray areas, I prioritize consent, proportional harm, honesty, and full ownership. I scale transparency to context—from no notice for private study notes to clear footer statements for public work and detailed methods appendices for high-stakes briefs—and I stand personally responsible for everything I publish or submit.',
  partnerMessages: [
    {
      id: 'pol-seed-1',
      role: 'assistant',
      content:
        'Welcome to your Personal AI Policy studio. As you review these guidelines, which single ethical tension feels sharpest in your actual work—confidentiality, honest disclosure, quality verification, or fair representation?',
      timestamp: '2026-12-22T15:02:00.000Z',
    },
  ],
};
