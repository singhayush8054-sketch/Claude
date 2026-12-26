import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculatePolicyCompleteness,
  exportPolicyToMarkdown,
  normalizePolicy,
  parseImportedPolicy,
} from './policyLogic';
import { SAMPLE_PERSONAL_POLICY, createEmptyPolicy } from '../data/policyCatalog';

test('normalizePolicy safely upgrades missing fields and invalid enum values', () => {
  const normalized = normalizePolicy({
    ownerName: 'Ada',
    contextStandards: [
      {
        id: '',
        contextName: 'Lab notes',
        posture: 'unknown' as 'allow',
        approvedUses: 'Summarize notes',
        boundaries: '',
        humanRole: '',
      },
    ],
    disclosureRules: [
      {
        id: '',
        context: 'Blog',
        level: 'bogus' as 'standard',
        placement: 'Footer',
        rationale: 'Honesty',
      },
    ],
  });

  assert.equal(normalized.ownerName, 'Ada');
  assert.equal(normalized.contextStandards[0].posture, 'conditional');
  assert.equal(normalized.contextStandards[0].id, 'ctx-1');
  assert.equal(normalized.disclosureRules[0].level, 'standard');
  assert.equal(normalized.disclosureRules[0].id, 'disc-1');
});

test('calculatePolicyCompleteness marks empty policy as 0 and sample policy as 7/7', () => {
  const emptyProgress = calculatePolicyCompleteness(createEmptyPolicy());
  assert.equal(emptyProgress.completedSections, 0);
  assert.equal(emptyProgress.totalSections, 7);

  const sampleProgress = calculatePolicyCompleteness(SAMPLE_PERSONAL_POLICY);
  assert.equal(sampleProgress.completedSections, 7);
  assert.equal(sampleProgress.totalSections, 7);
});

test('exportPolicyToMarkdown includes all core policy sections and templates', () => {
  const md = exportPolicyToMarkdown(SAMPLE_PERSONAL_POLICY);
  assert.match(md, /# Personal AI Policy/);
  assert.match(md, /## 1\. Collaboration Standards by Context/);
  assert.match(md, /## 2\. Sensitive & Confidential Data Boundaries/);
  assert.match(md, /## 3\. Quality Control Standards/);
  assert.match(md, /## 4\. Ethical Issues & Decision-Making Criteria/);
  assert.match(md, /## 5\. Stakeholder Perspectives/);
  assert.match(md, /## 6\. Disclosure Rules & Attribution Templates/);
  assert.match(md, /When Detailed Disclosure Is Required/);
});

test('parseImportedPolicy rejects malformed JSON and preserves valid policy content', () => {
  const bad = parseImportedPolicy('{bad-json');
  assert.equal(bad.ok, false);

  const good = parseImportedPolicy(
    JSON.stringify({
      ownerName: 'Jordan',
      fieldAndRole: 'UX Designer',
      versionLabel: 'v2.1',
    })
  );
  assert.equal(good.ok, true);
  if (good.ok) {
    assert.equal(good.policy.ownerName, 'Jordan');
    assert.equal(good.policy.fieldAndRole, 'UX Designer');
    assert.equal(good.policy.versionLabel, 'v2.1');
  }
});
