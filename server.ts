import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-helium';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    const err = new Error(
      'GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.'
    ) as Error & { status?: number };
    err.status = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function handleApiError(res: express.Response, error: unknown) {
  console.error('Coaching API error:', error);
  const rawMessage = error instanceof Error ? error.message : 'Unexpected server error.';
  const statusFromErr =
    typeof error === 'object' && error !== null && 'status' in error
      ? Number((error as { status?: number }).status)
      : 0;

  if (statusFromErr === 503 || rawMessage.includes('GEMINI_API_KEY')) {
    res.status(503).json({
      error: 'The planning coach is unavailable because no Gemini API key is configured in Settings > Secrets.',
    });
    return;
  }

  if (rawMessage.includes('PERMISSION_DENIED') || rawMessage.includes('API_KEY_INVALID') || statusFromErr === 403) {
    res.status(403).json({
      error: 'Your Gemini API key appears invalid or lacks permission. Check Settings > Secrets and try again.',
    });
    return;
  }

  if (rawMessage.includes('RESOURCE_EXHAUSTED') || statusFromErr === 429) {
    res.status(429).json({
      error: 'Rate limit reached for the planning coach. Wait a moment and try again.',
    });
    return;
  }

  res.status(500).json({
    error: 'Could not reach the planning coach right now. Please try again.',
  });
}

function formatHistory(messages: unknown): string {
  if (!Array.isArray(messages) || messages.length === 0) {
    return 'No conversation messages yet.';
  }
  return messages
    .slice(-16)
    .map((m) => {
      if (!m || typeof m !== 'object') return '';
      const role = (m as { role?: string }).role === 'assistant' ? 'Coach' : 'Learner';
      const content = String((m as { content?: string }).content ?? '').slice(0, 2000);
      return `${role}: ${content}`;
    })
    .filter(Boolean)
    .join('\n\n');
}

function safeParseJson<T>(raw: string | undefined, fallbackError: string): T {
  const cleaned = (raw ?? '').trim();
  if (!cleaned) {
    throw new Error(fallbackError);
  }
  return JSON.parse(cleaned) as T;
}

const app = express();
app.use(express.json({ limit: '1mb' }));

// Step 2: Vision & Goals Socratic Coaching
app.post('/api/coach/vision', async (req, res) => {
  try {
    const ai = getAiClient();
    const { project, vision, history, userMessage } = req.body ?? {};
    if (!project || typeof project.title !== 'string' || !project.title.trim()) {
      res.status(400).json({ error: 'Choose or name a project before starting the vision conversation.' });
      return;
    }

    const promptText = [
      `Project: ${String(project.title).slice(0, 200)}`,
      `Category: ${String(project.category ?? 'communication')}`,
      `Target time: ${Number(project.targetMinutes) || 60} minutes`,
      `Project summary: ${String(project.summary ?? '').slice(0, 1000)}`,
      '',
      'Current Vision Brief:',
      `- Audience: ${String(vision?.audience ?? '') || '(empty)'}`,
      `- Deliverable format: ${String(vision?.deliverableFormat ?? '') || '(empty)'}`,
      `- What success looks like: ${String(vision?.successCriteria ?? '') || '(empty)'}`,
      `- What makes it valuable or meaningful: ${String(vision?.personalValue ?? '') || '(empty)'}`,
      `- Constraints: ${String(vision?.constraints ?? '') || '(empty)'}`,
      '',
      'Conversation so far:',
      formatHistory(history),
      '',
      userMessage
        ? `Learner's new message: ${String(userMessage).slice(0, 2000)}`
        : 'The learner just invited you to start the vision conversation. Ask 1–2 thoughtful opening questions to uncover what success looks like and why this project matters to them.',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: promptText,
      system_instruction:
        'You are a thoughtful, candid project planning partner helping a learner clarify their vision and goals for a ~1-hour project. Never mention AI model names or companies. Have a genuine two-way conversation: challenge vague assumptions gently, ask at most 2 sharp clarifying questions per turn, keep replies warm, crisp, and under 140 words. Only populate suggestedUpdates fields when the learner has actually shared concrete details you can accurately synthesize (leave fields empty string "" if still unclear).',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: {
              type: 'string',
              description: 'Conversational coaching reply with 1–2 probing questions or clarifying synthesis.',
            },
            suggestedUpdates: {
              type: 'object',
              properties: {
                audience: { type: 'string', description: 'Concrete audience summary or empty string.' },
                deliverableFormat: { type: 'string', description: 'Concrete output format or empty string.' },
                successCriteria: { type: 'string', description: 'Observable success criteria or empty string.' },
                personalValue: { type: 'string', description: 'Personal meaning or value statement or empty string.' },
                constraints: { type: 'string', description: 'Scope or quality constraints or empty string.' },
              },
              required: [
                'audience',
                'deliverableFormat',
                'successCriteria',
                'personalValue',
                'constraints',
              ],
            },
          },
          required: ['reply', 'suggestedUpdates'],
        },
      },
    });

    const data = safeParseJson<{
      reply: string;
      suggestedUpdates: Record<string, string>;
    }>(interaction.output_text, 'Received an empty response from the coach.');

    res.json(data);
  } catch (error) {
    handleApiError(res, error);
  }
});

// Step 3: Propose starter tasks grounded in Vision Brief
app.post('/api/coach/suggest-tasks', async (req, res) => {
  try {
    const ai = getAiClient();
    const { project, vision, existingTaskTitles } = req.body ?? {};
    if (!project || typeof project.title !== 'string' || !project.title.trim()) {
      res.status(400).json({ error: 'Project title is required to suggest tasks.' });
      return;
    }

    const targetMinutes = Number(project.targetMinutes) || 60;
    const promptText = [
      `Project: ${String(project.title).slice(0, 200)}`,
      `Category: ${String(project.category ?? 'communication')}`,
      `Target time budget: ${targetMinutes} minutes`,
      `Summary: ${String(project.summary ?? '').slice(0, 1000)}`,
      `Audience: ${String(vision?.audience ?? '')}`,
      `Deliverable: ${String(vision?.deliverableFormat ?? '')}`,
      `Success looks like: ${String(vision?.successCriteria ?? '')}`,
      `Personal value: ${String(vision?.personalValue ?? '')}`,
      `Existing task titles (avoid duplicating): ${Array.isArray(existingTaskTitles) ? existingTaskTitles.join('; ') : 'None'}`,
      '',
      `Propose 4 or 5 distinct, concrete major tasks that sum to approximately ${targetMinutes} minutes. Include a mix of task types suitable for thoughtful human-AI delegation analysis (some judgment/voice tasks, some synthesis/structure tasks, some review/verification tasks).`,
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: promptText,
      system_instruction:
        'You are a practical project strategist helping a learner break a ~1-hour project into 4–5 concrete, distinct tasks. Keep descriptions brief and specific. Assign initial delegation recommendations thoughtfully (human, collaborative, or ai), never delegating core human judgment blindly.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            tasks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  description: { type: 'string' },
                  estimatedMinutes: { type: 'integer' },
                  mode: { type: 'string', description: 'One of: human, collaborative, ai' },
                  requiredSkills: { type: 'string' },
                  humanStrengths: { type: 'string' },
                  aiCapabilities: { type: 'string' },
                  collaborationImpact: { type: 'string' },
                  rationale: { type: 'string' },
                },
                required: [
                  'title',
                  'description',
                  'estimatedMinutes',
                  'mode',
                  'requiredSkills',
                  'humanStrengths',
                  'aiCapabilities',
                  'collaborationImpact',
                  'rationale',
                ],
              },
            },
          },
          required: ['tasks'],
        },
      },
    });

    const data = safeParseJson<{ tasks: Array<Record<string, unknown>> }>(
      interaction.output_text,
      'Could not parse suggested tasks.'
    );
    res.json(data);
  } catch (error) {
    handleApiError(res, error);
  }
});

// Step 3: Task-by-task Delegation Analysis Coach
app.post('/api/coach/delegation', async (req, res) => {
  try {
    const ai = getAiClient();
    const { project, vision, task, history, userMessage } = req.body ?? {};
    if (!task || typeof task.title !== 'string' || !task.title.trim()) {
      res.status(400).json({ error: 'Select a task to analyze.' });
      return;
    }

    const promptText = [
      `Project: ${String(project?.title ?? '')}`,
      `Success looks like: ${String(vision?.successCriteria ?? '')}`,
      `Personal value: ${String(vision?.personalValue ?? '')}`,
      '',
      `Active Task: ${String(task.title)} (${Number(task.estimatedMinutes) || 15} min)`,
      `Task description: ${String(task.description ?? '')}`,
      `Current chosen mode: ${String(task.mode ?? 'collaborative')}`,
      `Skills/capabilities currently noted: ${String(task.requiredSkills ?? '') || '(empty)'}`,
      `Human strengths currently noted: ${String(task.humanStrengths ?? '') || '(empty)'}`,
      `AI capabilities currently noted: ${String(task.aiCapabilities ?? '') || '(empty)'}`,
      `Collaboration impact currently noted: ${String(task.collaborationImpact ?? '') || '(empty)'}`,
      `Rationale currently noted: ${String(task.rationale ?? '') || '(empty)'}`,
      '',
      'Task conversation so far:',
      formatHistory(history),
      '',
      userMessage
        ? `Learner's new message: ${String(userMessage).slice(0, 2000)}`
        : 'Start the delegation conversation for this specific task. Challenge the learner to think carefully about what skills are required, where uniquely human judgment matters, what AI could accelerate well, and where genuine back-and-forth creates the highest impact. Ask 1–2 crisp questions.',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: promptText,
      system_instruction:
        'You are a candid delegation partner helping a learner analyze ONE task at a time through the lens of human-AI Delegation. Push back on lazy assumptions (like "let AI do all the thinking" or "I must do every keystroke manually"). Never mention AI brand or model names. Keep replies crisp, insightful, and under 145 words. Offer analysisSuggestions only where grounded in the task context; leave fields empty string "" if you want the learner to think first.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            analysisSuggestions: {
              type: 'object',
              properties: {
                requiredSkills: { type: 'string' },
                humanStrengths: { type: 'string' },
                aiCapabilities: { type: 'string' },
                collaborationImpact: { type: 'string' },
                recommendedMode: {
                  type: 'string',
                  description: 'One of: human, collaborative, ai, or empty string',
                },
                rationale: { type: 'string' },
              },
              required: [
                'requiredSkills',
                'humanStrengths',
                'aiCapabilities',
                'collaborationImpact',
                'recommendedMode',
                'rationale',
              ],
            },
          },
          required: ['reply', 'analysisSuggestions'],
        },
      },
    });

    const data = safeParseJson<{
      reply: string;
      analysisSuggestions: Record<string, string>;
    }>(interaction.output_text, 'Received an empty delegation response.');

    res.json(data);
  } catch (error) {
    handleApiError(res, error);
  }
});

// Step 4: Whole-Plan Reflection & Course Continuity Tips
app.post('/api/coach/synthesize-plan', async (req, res) => {
  try {
    const ai = getAiClient();
    const { plan } = req.body ?? {};
    if (!plan || typeof plan.title !== 'string' || !Array.isArray(plan.tasks)) {
      res.status(400).json({ error: 'A project plan with tasks is required for review.' });
      return;
    }

    const taskSummary = plan.tasks
      .map(
        (t: Record<string, unknown>, i: number) =>
          `${i + 1}. ${String(t.title)} [${String(t.mode)}, ${Number(t.estimatedMinutes) || 15} min]\n   Human: ${String(t.humanStrengths || '-')}\n   AI: ${String(t.aiCapabilities || '-')}\n   Collab: ${String(t.collaborationImpact || '-')}`
      )
      .join('\n');

    const promptText = [
      `Project: ${String(plan.title)}`,
      `Summary: ${String(plan.summary ?? '')}`,
      `Target time: ${Number(plan.targetMinutes) || 60} min`,
      `Success criteria: ${String(plan.vision?.successCriteria ?? '')}`,
      `Personal value: ${String(plan.vision?.personalValue ?? '')}`,
      '',
      'Tasks & Delegation choices:',
      taskSummary || '(No tasks listed yet)',
      '',
      'Provide a concise, honest review of this delegation plan: (1) overall balance, (2) 2–3 specific blind spots or over-/under-delegation risks, and (3) one tailored action tip each for returning to this project during the upcoming Description, Discernment, and Diligence modules.',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: promptText,
      system_instruction:
        'You are a sharp, supportive curriculum mentor reviewing a learner’s completed Delegation plan. Be concrete and reference their actual tasks. Avoid flattery or generic platitudes. Never mention AI brand or model names.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            blindSpots: {
              type: 'array',
              items: { type: 'string' },
            },
            nextCourseTips: {
              type: 'object',
              properties: {
                description: { type: 'string' },
                discernment: { type: 'string' },
                diligence: { type: 'string' },
              },
              required: ['description', 'discernment', 'diligence'],
            },
          },
          required: ['summary', 'blindSpots', 'nextCourseTips'],
        },
      },
    });

    const data = safeParseJson<{
      summary: string;
      blindSpots: string[];
      nextCourseTips: {
        description: string;
        discernment: string;
        diligence: string;
      };
    }>(interaction.output_text, 'Could not synthesize plan review.');

    res.json({ ...data, generatedAt: new Date().toISOString() });
  } catch (error) {
    handleApiError(res, error);
  }
});

/* --- Module 2: Expert Discernment Lab --- */

app.post('/api/discernment/generate-three', async (req, res) => {
  try {
    const ai = getAiClient();
    const { domainTopic, specificAspect } = req.body ?? {};
    if (!domainTopic || !String(domainTopic).trim() || !specificAspect || !String(specificAspect).trim()) {
      res.status(400).json({ error: 'Enter both your area of expertise and the specific aspect to compare.' });
      return;
    }

    const promptText = [
      `Expert domain: ${String(domainTopic).slice(0, 200)}`,
      `Specific aspect to explain or analyze: ${String(specificAspect).slice(0, 400)}`,
      '',
      'Generate 3 genuinely distinct explanations/analyses so an expert practitioner can practice Product, Process, and Performance Discernment:',
      '- Explanation A: An accessible everyday analogy / beginner-friendly framing.',
      '- Explanation B: A quick, bold, slightly oversimplified summary (still plausible and fluent, so a real expert can spot missing nuance, caveats, or logical shortcuts—do not announce that it is flawed!).',
      '- Explanation C: A rigorous, technical, systems-level breakdown using proper domain terminology.',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: promptText,
      system_instruction:
        'You are generating three contrasting explanations for an Expert Discernment exercise. Do NOT label which one is strong or weak, and do NOT meta-comment on flaws. Make each explanation 85–140 words, fluent, and realistic so a domain expert can meaningfully evaluate accuracy, reasoning, and style.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            explanations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  angle: { type: 'string' },
                  content: { type: 'string' },
                },
                required: ['label', 'angle', 'content'],
              },
            },
          },
          required: ['explanations'],
        },
      },
    });

    const data = safeParseJson<{
      explanations: Array<{ label: string; angle: string; content: string }>;
    }>(interaction.output_text, 'Could not generate three explanations.');

    res.json(data);
  } catch (error) {
    handleApiError(res, error);
  }
});

app.post('/api/discernment/refine', async (req, res) => {
  try {
    const ai = getAiClient();
    const {
      domainTopic,
      specificAspect,
      explanations,
      strongestId,
      weakestId,
      strongestReason,
      weakestReason,
    } = req.body ?? {};

    const expBlock = Array.isArray(explanations)
      ? explanations
          .map((e: Record<string, unknown>) => {
            const tag =
              e.id === strongestId
                ? ' [Marked STRONGEST]'
                : e.id === weakestId
                  ? ' [Marked WEAKEST]'
                  : '';
            return `${String(e.label)} (${String(e.angle)})${tag}:\n${String(e.content)}\nExpert notes — Product: ${String((e.evaluation as Record<string, unknown>)?.productNotes ?? '-')} | Process: ${String((e.evaluation as Record<string, unknown>)?.processNotes ?? '-')} | Performance: ${String((e.evaluation as Record<string, unknown>)?.performanceNotes ?? '-')}`;
          })
          .join('\n\n')
      : '';

    const promptText = [
      `Domain: ${String(domainTopic ?? '')}`,
      `Aspect: ${String(specificAspect ?? '')}`,
      '',
      expBlock,
      '',
      `Why strongest worked: ${String(strongestReason ?? '')}`,
      `Specific issues in weakest: ${String(weakestReason ?? '')}`,
      '',
      'Create ONE improved explanation (110–170 words) that preserves what made the strongest effective, fixes every weakness and omission identified by the expert, and maintains crystal-clear reasoning and accurate terminology.',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: promptText,
      system_instruction:
        'You are refining an explanation based directly on a domain expert’s Product, Process, and Performance Discernment feedback. Be precise, accurate, and clear. Never mention AI model names.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            improvedVersion: { type: 'string' },
            improvedSummary: {
              type: 'string',
              description: 'One concise sentence explaining what changed based on the feedback.',
            },
          },
          required: ['improvedVersion', 'improvedSummary'],
        },
      },
    });

    const data = safeParseJson<{ improvedVersion: string; improvedSummary: string }>(
      interaction.output_text,
      'Could not produce an improved explanation.'
    );
    res.json(data);
  } catch (error) {
    handleApiError(res, error);
  }
});

app.post('/api/discernment/reflect', async (req, res) => {
  try {
    const ai = getAiClient();
    const {
      domainTopic,
      specificAspect,
      strongestReason,
      weakestReason,
      domainKnowledgeUsed,
      noviceBlindSpot,
      discernmentLesson,
      history,
      userMessage,
    } = req.body ?? {};

    const promptText = [
      `Domain: ${String(domainTopic ?? '')} — Aspect: ${String(specificAspect ?? '')}`,
      `Strongest feedback: ${String(strongestReason ?? '')}`,
      `Weakest feedback: ${String(weakestReason ?? '')}`,
      `Knowledge used: ${String(domainKnowledgeUsed ?? '') || '(not yet written)'}`,
      `Novice blind spot: ${String(noviceBlindSpot ?? '') || '(not yet written)'}`,
      `Discernment lesson: ${String(discernmentLesson ?? '') || '(not yet written)'}`,
      '',
      'Conversation so far:',
      formatHistory(history),
      '',
      userMessage
        ? `Learner's message: ${String(userMessage).slice(0, 2000)}`
        : 'Start a brief reflective conversation connecting this learner’s domain expertise to effective Discernment. Ask 1–2 thoughtful questions.',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: promptText,
      system_instruction:
        'You are a reflective learning partner discussing what an expert just noticed while evaluating AI explanations in their own domain. Keep responses crisp (under 125 words), warm, insightful, and grounded in their specific notes. Never mention model names.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
          },
          required: ['reply'],
        },
      },
    });

    const data = safeParseJson<{ reply: string }>(
      interaction.output_text,
      'Could not reach reflection coach.'
    );
    res.json(data);
  } catch (error) {
    handleApiError(res, error);
  }
});

/* --- Module 3: Execution with Description-Discernment Loops --- */

app.post('/api/execution/run-loop', async (req, res) => {
  try {
    const ai = getAiClient();
    const {
      project,
      vision,
      approach,
      task,
      productPrompt,
      processPrompt,
      performancePrompt,
      previousOutput,
      refinementFeedback,
    } = req.body ?? {};

    if (!task || !String(task.title ?? '').trim()) {
      res.status(400).json({ error: 'Select a task before running a loop.' });
      return;
    }

    const promptText = [
      `Project: ${String(project?.title ?? '')}`,
      `Audience: ${String(vision?.audience ?? '')}`,
      `Success criteria: ${String(vision?.successCriteria ?? '')}`,
      '',
      'Project-wide Description Agreement:',
      `- Product: ${String(approach?.productDescription ?? '') || '(none)'}`,
      `- Process: ${String(approach?.processDescription ?? '') || '(none)'}`,
      `- Performance: ${String(approach?.performanceDescription ?? '') || '(none)'}`,
      '',
      `Active Task: ${String(task.title)} (${String(task.mode ?? 'collaborative')}, ${Number(task.estimatedMinutes) || 15} min)`,
      `Task scope: ${String(task.description ?? '')}`,
      '',
      'Task-specific Description:',
      `- What to deliver (Product): ${String(productPrompt ?? '') || '(unspecified)'}`,
      `- How to approach it (Process): ${String(processPrompt ?? '') || '(unspecified)'}`,
      `- Collaboration behavior (Performance): ${String(performancePrompt ?? '') || '(unspecified)'}`,
      previousOutput
        ? `\nPrevious iteration output:\n${String(previousOutput).slice(0, 3000)}\n\nLearner's discernment feedback to apply:\n${String(refinementFeedback ?? '').slice(0, 1500)}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: promptText,
      system_instruction:
        'You are collaborating with a learner executing a concrete task inside a Description–Discernment loop. Follow their Product, Process, and Performance descriptions closely. Produce genuinely useful, structured, scannable work they can critique and integrate into their final project. Keep output focused and practical (under ~320 words unless they explicitly asked for more). Never mention model names.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            aiOutput: { type: 'string' },
          },
          required: ['aiOutput'],
        },
      },
    });

    const data = safeParseJson<{ aiOutput: string }>(
      interaction.output_text,
      'Could not execute this task loop.'
    );
    res.json(data);
  } catch (error) {
    handleApiError(res, error);
  }
});

/* --- Module 4: Diligence Statement --- */

app.post('/api/diligence/draft', async (req, res) => {
  try {
    const ai = getAiClient();
    const { plan, executionLoopCount, reflections } = req.body ?? {};
    if (!plan || !String(plan.title ?? '').trim()) {
      res.status(400).json({ error: 'A project title is required to draft a diligence statement.' });
      return;
    }

    const taskModes = Array.isArray(plan.tasks)
      ? plan.tasks
          .map((t: Record<string, unknown>) => `${String(t.title)} (${String(t.mode)})`)
          .join('; ')
      : 'None listed';

    const promptText = [
      `Project: ${String(plan.title)}`,
      `Category: ${String(plan.category ?? 'communication')}`,
      `Summary: ${String(plan.summary ?? '')}`,
      `Audience: ${String(plan.vision?.audience ?? '')}`,
      `Tasks & delegation: ${taskModes}`,
      `Description–Discernment loops executed: ${Number(executionLoopCount) || 0}`,
      '',
      'Creation Diligence:',
      `- AI systems chosen & why: ${String(reflections?.aiSystemsChosen ?? '') || '(unspecified)'}`,
      `- Data shared: ${String(reflections?.dataShared ?? '') || '(unspecified)'}`,
      `- Privacy/security/ethics: ${String(reflections?.privacyEthics ?? '') || '(unspecified)'}`,
      '',
      'Transparency Diligence:',
      `- Audience expectations: ${String(reflections?.audienceExpectations ?? '') || '(unspecified)'}`,
      `- Specific AI contributions: ${String(reflections?.aiContributions ?? '') || '(unspecified)'}`,
      '',
      'Deployment Diligence:',
      `- Verification steps: ${String(reflections?.verificationSteps ?? '') || '(unspecified)'}`,
      `- Quality standards: ${String(reflections?.qualityStandards ?? '') || '(unspecified)'}`,
      `- Responsibility taken: ${String(reflections?.responsibilityTaken ?? '') || '(unspecified)'}`,
      '',
      'Write a clear, authentic, first-person Diligence Statement (90–145 words) ready to attach to the project. Cover which AI tools were used (keep generic if unnamed), how AI contributed, privacy/data considerations if noted, the human review/verification process, and an unambiguous statement of personal responsibility.',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: promptText,
      system_instruction:
        'You help learners write honest, crisp, grounded AI Diligence Statements tailored to their exact project—never stiff legalese or inflated promises. Never invent facts not present in their reflections.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            statementDraft: { type: 'string' },
          },
          required: ['statementDraft'],
        },
      },
    });

    const data = safeParseJson<{ statementDraft: string }>(
      interaction.output_text,
      'Could not draft diligence statement.'
    );
    res.json(data);
  } catch (error) {
    handleApiError(res, error);
  }
});

/* --- Module 5: Personal AI Policy --- */

function summarizePolicyForPrompt(policy: Record<string, unknown> | undefined): string {
  if (!policy || typeof policy !== 'object') return '(no policy drafted yet)';
  const ctxs = Array.isArray(policy.contextStandards)
    ? policy.contextStandards
        .map(
          (c: Record<string, unknown>) =>
            `- ${String(c.contextName)} [${String(c.posture)}]: ${String(c.approvedUses || '')}`
        )
        .join('\n')
    : 'None';
  const issues = Array.isArray(policy.ethicalIssues)
    ? policy.ethicalIssues.map((e: Record<string, unknown>) => String(e.issue)).join('; ')
    : 'None';
  const stakeholders = Array.isArray(policy.stakeholders)
    ? policy.stakeholders.map((s: Record<string, unknown>) => String(s.group)).join('; ')
    : 'None';
  const db = (policy.dataBoundaries as Record<string, unknown>) ?? {};
  const qc = (policy.qualityControls as Record<string, unknown>) ?? {};

  return [
    `Owner / Practice: ${String(policy.ownerName ?? '')}`,
    `Field & Role: ${String(policy.fieldAndRole ?? '')}`,
    `Scope: ${String(policy.scopeSummary ?? '')}`,
    `Context standards:\n${ctxs || 'None'}`,
    `Never share: ${String(db.neverShare ?? '') || '(unspecified)'}`,
    `Anonymize first: ${String(db.anonymizeFirst ?? '') || '(unspecified)'}`,
    `Verification steps: ${String(qc.verificationSteps ?? '') || '(unspecified)'}`,
    `Ethical issues: ${issues || '(none yet)'}`,
    `Stakeholders: ${stakeholders || '(none yet)'}`,
    `Detailed disclosure criteria: ${String(policy.detailedDisclosureCriteria ?? '') || '(unspecified)'}`,
  ].join('\n');
}

app.post('/api/policy/partner', async (req, res) => {
  try {
    const ai = getAiClient();
    const { policy, history, userMessage, perspective } = req.body ?? {};
    const lensLine =
      typeof perspective === 'string' && perspective.trim().length > 0
        ? `Perspective lens to adopt right now: ${perspective.trim().slice(0, 80)}.`
        : '';

    const promptText = [
      'Current Personal AI Policy Snapshot:',
      summarizePolicyForPrompt(policy),
      lensLine,
      '',
      'Conversation so far:',
      formatHistory(history),
      '',
      userMessage
        ? `User message: ${String(userMessage).slice(0, 2500)}`
        : 'Start a thoughtful conversation to stress-test this Personal AI Policy from multiple ethical perspectives. Ask 1–2 concrete, probing questions.',
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: promptText,
      system_instruction:
        'You are an ethical thinking partner helping someone build a practical, honest Personal AI Policy for personal and professional contexts. Explore tensions from multiple perspectives (e.g., skeptical reader, colleague/client, marginalized stakeholder, future self). Keep responses crisp (under 140 words), concrete, balanced, and non-preachy. Offer actionable wording or edge cases rather than abstract platitudes. Never mention AI model names or competitor brands.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            suggestedConsideration: {
              type: 'string',
              description: 'Optional one-sentence ethical consideration or policy clause the user could add.',
            },
          },
          required: ['reply', 'suggestedConsideration'],
        },
      },
    });

    const data = safeParseJson<{ reply: string; suggestedConsideration: string }>(
      interaction.output_text,
      'Could not reach policy thinking partner.'
    );
    res.json(data);
  } catch (error) {
    handleApiError(res, error);
  }
});

app.post('/api/policy/draft', async (req, res) => {
  try {
    const ai = getAiClient();
    const { policy } = req.body ?? {};
    if (!policy || typeof policy !== 'object') {
      res.status(400).json({ error: 'Policy data is required to generate a summary draft.' });
      return;
    }

    const promptText = [
      summarizePolicyForPrompt(policy),
      '',
      'Write a cohesive, practical, plain-English Personal AI Policy charter (180–260 words, first-person "I") suitable for pasting into a README, personal site, or team handbook. Synthesize: (1) where and how AI is used vs. kept human-only, (2) data privacy boundaries, (3) quality control and verification, (4) ethical guardrails and stakeholder respect, and (5) transparent disclosure and personal accountability. Avoid stiff corporate legalese.',
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: promptText,
      system_instruction:
        'You synthesize a user’s own Personal AI Policy notes into a crisp, principled, human-readable charter. Stay faithful strictly to their stated boundaries and standards—never invent claims or mention model names.',
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            synthesizedPolicyDraft: { type: 'string' },
          },
          required: ['synthesizedPolicyDraft'],
        },
      },
    });

    const data = safeParseJson<{ synthesizedPolicyDraft: string }>(
      interaction.output_text,
      'Could not draft Personal AI Policy summary.'
    );
    res.json(data);
  } catch (error) {
    handleApiError(res, error);
  }
});

// Mount Vite middleware in development, static assets in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd || !fs.existsSync(distDir)) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Delegate Studio listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
