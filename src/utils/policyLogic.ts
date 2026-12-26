import { createEmptyPolicy } from '../data/policyCatalog';
import type {
  DisclosureLevel,
  PersonalPolicyState,
  PolicyCompleteness,
  PolicyContextPosture,
} from '../types/project';

const VALID_POSTURES: PolicyContextPosture[] = ['allow', 'conditional', 'prohibit'];
const VALID_DISCLOSURE_LEVELS: DisclosureLevel[] = [
  'none',
  'minimal',
  'standard',
  'detailed',
];

function postureLabel(posture: PolicyContextPosture): string {
  if (posture === 'allow') return 'Encouraged';
  if (posture === 'prohibit') return 'Human only';
  return 'Conditional';
}

function disclosureLabel(level: DisclosureLevel): string {
  if (level === 'none') return 'None needed';
  if (level === 'minimal') return 'Minimal';
  if (level === 'detailed') return 'Detailed';
  return 'Standard';
}

export function normalizePolicy(
  raw: Partial<PersonalPolicyState> | null | undefined
): PersonalPolicyState {
  const empty = createEmptyPolicy();
  if (!raw || typeof raw !== 'object') return empty;

  return {
    ownerName: typeof raw.ownerName === 'string' ? raw.ownerName : '',
    fieldAndRole: typeof raw.fieldAndRole === 'string' ? raw.fieldAndRole : '',
    scopeSummary: typeof raw.scopeSummary === 'string' ? raw.scopeSummary : '',
    versionLabel:
      typeof raw.versionLabel === 'string' && raw.versionLabel.trim().length > 0
        ? raw.versionLabel.trim()
        : 'v1.0',
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : empty.updatedAt,
    contextStandards: Array.isArray(raw.contextStandards)
      ? raw.contextStandards
          .filter((item) => item && typeof item === 'object')
          .map((item, idx) => ({
            id:
              typeof item.id === 'string' && item.id.trim().length > 0
                ? item.id
                : `ctx-${idx + 1}`,
            contextName: typeof item.contextName === 'string' ? item.contextName : '',
            posture: VALID_POSTURES.includes(item.posture) ? item.posture : 'conditional',
            approvedUses: typeof item.approvedUses === 'string' ? item.approvedUses : '',
            boundaries: typeof item.boundaries === 'string' ? item.boundaries : '',
            humanRole: typeof item.humanRole === 'string' ? item.humanRole : '',
          }))
      : [],
    dataBoundaries: {
      neverShare:
        typeof raw.dataBoundaries?.neverShare === 'string'
          ? raw.dataBoundaries.neverShare
          : '',
      anonymizeFirst:
        typeof raw.dataBoundaries?.anonymizeFirst === 'string'
          ? raw.dataBoundaries.anonymizeFirst
          : '',
      safeToShare:
        typeof raw.dataBoundaries?.safeToShare === 'string'
          ? raw.dataBoundaries.safeToShare
          : '',
      prePromptCheck:
        typeof raw.dataBoundaries?.prePromptCheck === 'string'
          ? raw.dataBoundaries.prePromptCheck
          : '',
    },
    qualityControls: {
      verificationSteps:
        typeof raw.qualityControls?.verificationSteps === 'string'
          ? raw.qualityControls.verificationSteps
          : '',
      voiceOriginalityCheck:
        typeof raw.qualityControls?.voiceOriginalityCheck === 'string'
          ? raw.qualityControls.voiceOriginalityCheck
          : '',
      signOffCriteria:
        typeof raw.qualityControls?.signOffCriteria === 'string'
          ? raw.qualityControls.signOffCriteria
          : '',
    },
    ethicalIssues: Array.isArray(raw.ethicalIssues)
      ? raw.ethicalIssues.filter((item) => item && typeof item === 'object')
      : [],
    decisionCriteria: Array.isArray(raw.decisionCriteria)
      ? raw.decisionCriteria.filter((item) => item && typeof item === 'object')
      : [],
    stakeholders: Array.isArray(raw.stakeholders)
      ? raw.stakeholders.filter((item) => item && typeof item === 'object')
      : [],
    disclosureRules: Array.isArray(raw.disclosureRules)
      ? raw.disclosureRules
          .filter((item) => item && typeof item === 'object')
          .map((item, idx) => ({
            id:
              typeof item.id === 'string' && item.id.trim().length > 0
                ? item.id
                : `disc-${idx + 1}`,
            context: typeof item.context === 'string' ? item.context : '',
            level: VALID_DISCLOSURE_LEVELS.includes(item.level)
              ? item.level
              : 'standard',
            placement: typeof item.placement === 'string' ? item.placement : '',
            rationale: typeof item.rationale === 'string' ? item.rationale : '',
          }))
      : [],
    attributionTemplates: Array.isArray(raw.attributionTemplates)
      ? raw.attributionTemplates.filter((item) => item && typeof item === 'object')
      : [],
    detailedDisclosureCriteria:
      typeof raw.detailedDisclosureCriteria === 'string'
        ? raw.detailedDisclosureCriteria
        : '',
    synthesizedPolicyDraft:
      typeof raw.synthesizedPolicyDraft === 'string' ? raw.synthesizedPolicyDraft : '',
    partnerMessages: Array.isArray(raw.partnerMessages) ? raw.partnerMessages : [],
  };
}

export function calculatePolicyCompleteness(
  policy: PersonalPolicyState
): PolicyCompleteness {
  const hasIdentity =
    policy.ownerName.trim().length > 0 && policy.fieldAndRole.trim().length > 0;
  const hasContextStandards =
    policy.contextStandards.length > 0 &&
    policy.contextStandards.some((c) => c.contextName.trim().length > 0 && c.approvedUses.trim().length > 0);
  const hasDataBoundaries =
    policy.dataBoundaries.neverShare.trim().length > 0 &&
    policy.dataBoundaries.anonymizeFirst.trim().length > 0;
  const hasQualityControls =
    policy.qualityControls.verificationSteps.trim().length > 0 &&
    policy.qualityControls.signOffCriteria.trim().length > 0;
  const hasEthicsAndDilemmas =
    policy.ethicalIssues.length > 0 && policy.decisionCriteria.length > 0;
  const hasStakeholders = policy.stakeholders.length > 0;
  const hasDisclosureAndTemplates =
    policy.disclosureRules.length > 0 &&
    policy.attributionTemplates.length > 0 &&
    policy.detailedDisclosureCriteria.trim().length > 0;

  const flags = [
    hasIdentity,
    hasContextStandards,
    hasDataBoundaries,
    hasQualityControls,
    hasEthicsAndDilemmas,
    hasStakeholders,
    hasDisclosureAndTemplates,
  ];

  return {
    hasIdentity,
    hasContextStandards,
    hasDataBoundaries,
    hasQualityControls,
    hasEthicsAndDilemmas,
    hasStakeholders,
    hasDisclosureAndTemplates,
    completedSections: flags.filter(Boolean).length,
    totalSections: flags.length,
  };
}

export function exportPolicyToMarkdown(policy: PersonalPolicyState): string {
  const lines: string[] = [];
  lines.push(`# Personal AI Policy — ${policy.ownerName || 'My Practice'}`);
  lines.push('');
  lines.push(
    `**Version:** ${policy.versionLabel || 'v1.0'}  |  **Updated:** ${new Date(policy.updatedAt).toLocaleDateString()}`
  );
  if (policy.fieldAndRole) {
    lines.push(`**Field & role:** ${policy.fieldAndRole}`);
  }
  lines.push('');

  if (policy.scopeSummary) {
    lines.push(policy.scopeSummary);
    lines.push('');
  }

  lines.push('## 1. Collaboration Standards by Context');
  if (policy.contextStandards.length === 0) {
    lines.push('_No context standards defined yet._');
  } else {
    policy.contextStandards.forEach((ctx) => {
      lines.push(`### ${ctx.contextName || 'Unnamed Context'} — ${postureLabel(ctx.posture)}`);
      if (ctx.approvedUses) lines.push(`- **Approved uses:** ${ctx.approvedUses}`);
      if (ctx.boundaries) lines.push(`- **Boundaries:** ${ctx.boundaries}`);
      if (ctx.humanRole) lines.push(`- **Human role:** ${ctx.humanRole}`);
      lines.push('');
    });
  }

  lines.push('## 2. Sensitive & Confidential Data Boundaries');
  lines.push(`- **Never share:** ${policy.dataBoundaries.neverShare || '_TBD_'}`);
  lines.push(`- **Anonymize / redact first:** ${policy.dataBoundaries.anonymizeFirst || '_TBD_'}`);
  lines.push(`- **Safe to share:** ${policy.dataBoundaries.safeToShare || '_TBD_'}`);
  lines.push(`- **Pre-prompt check:** ${policy.dataBoundaries.prePromptCheck || '_TBD_'}`);
  lines.push('');

  lines.push('## 3. Quality Control Standards');
  lines.push(`- **Verification steps:** ${policy.qualityControls.verificationSteps || '_TBD_'}`);
  lines.push(`- **Voice & originality check:** ${policy.qualityControls.voiceOriginalityCheck || '_TBD_'}`);
  lines.push(`- **Sign-off criteria:** ${policy.qualityControls.signOffCriteria || '_TBD_'}`);
  lines.push('');

  lines.push('## 4. Ethical Issues & Decision-Making Criteria');
  if (policy.ethicalIssues.length > 0) {
    lines.push('### Key Ethical Issues');
    policy.ethicalIssues.forEach((item) => {
      lines.push(`- **${item.issue}:** ${item.whyItMatters} _(Mitigation: ${item.mitigationHabit})_`);
    });
    lines.push('');
  }
  if (policy.decisionCriteria.length > 0) {
    lines.push('### Criteria for Ethical Dilemmas');
    policy.decisionCriteria.forEach((item) => {
      lines.push(`- **${item.question}** ${item.guidance}`);
    });
    lines.push('');
  }

  lines.push('## 5. Stakeholder Perspectives');
  if (policy.stakeholders.length === 0) {
    lines.push('_No stakeholder perspectives listed yet._');
  } else {
    lines.push('| Stakeholder | What they care about | Risk if AI misused | Protection |');
    lines.push('|-------------|----------------------|--------------------|------------|');
    policy.stakeholders.forEach((s) => {
      lines.push(
        `| ${s.group.replace(/\|/g, '\\|')} | ${s.caresAbout.replace(/\|/g, '\\|')} | ${s.riskIfMisused.replace(/\|/g, '\\|')} | ${s.protection.replace(/\|/g, '\\|')} |`
      );
    });
  }
  lines.push('');

  lines.push('## 6. Disclosure Rules & Attribution Templates');
  if (policy.disclosureRules.length > 0) {
    lines.push('### Disclosure by Context');
    policy.disclosureRules.forEach((rule) => {
      lines.push(
        `- **${rule.context}** — _${disclosureLabel(rule.level)}_ (${rule.placement}). ${rule.rationale}`
      );
    });
    lines.push('');
  }
  if (policy.detailedDisclosureCriteria.trim()) {
    lines.push('### When Detailed Disclosure Is Required');
    lines.push(policy.detailedDisclosureCriteria.trim());
    lines.push('');
  }
  if (policy.attributionTemplates.length > 0) {
    lines.push('### Attribution & Transparency Templates');
    policy.attributionTemplates.forEach((tpl) => {
      lines.push(`#### ${tpl.name}`);
      if (tpl.useCase) lines.push(`_Use for: ${tpl.useCase}_`);
      lines.push('');
      lines.push(`> ${tpl.templateText}`);
      lines.push('');
    });
  }

  if (policy.synthesizedPolicyDraft.trim()) {
    lines.push('## 7. Executive Summary Draft');
    lines.push(policy.synthesizedPolicyDraft.trim());
    lines.push('');
  }

  return lines.join('\n');
}

export function parseImportedPolicy(
  rawJson: string
): { ok: true; policy: PersonalPolicyState } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { ok: false, error: 'Expected a Personal AI Policy JSON object.' };
  }
  return {
    ok: true,
    policy: normalizePolicy(parsed as Partial<PersonalPolicyState>),
  };
}
