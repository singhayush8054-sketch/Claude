import { SAMPLE_PERSONAL_POLICY } from '../data/policyCatalog';
import type { PersonalPolicyState } from '../types/project';
import { normalizePolicy } from './policyLogic';

const POLICY_STORAGE_KEY = 'delegate_studio_policy_v1';

export function loadPersonalPolicy(): PersonalPolicyState {
  try {
    const raw = window.localStorage.getItem(POLICY_STORAGE_KEY);
    if (!raw) return SAMPLE_PERSONAL_POLICY;
    const parsed = JSON.parse(raw) as Partial<PersonalPolicyState>;
    const normalized = normalizePolicy(parsed);
    if (
      normalized.ownerName === SAMPLE_PERSONAL_POLICY.ownerName &&
      !normalized.synthesizedPolicyDraft.trim()
    ) {
      return {
        ...normalized,
        synthesizedPolicyDraft: SAMPLE_PERSONAL_POLICY.synthesizedPolicyDraft,
      };
    }
    return normalized;
  } catch {
    return SAMPLE_PERSONAL_POLICY;
  }
}

export function savePersonalPolicy(policy: PersonalPolicyState): void {
  try {
    window.localStorage.setItem(POLICY_STORAGE_KEY, JSON.stringify(policy));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
