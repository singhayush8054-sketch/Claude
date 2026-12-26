import { useRef, useState } from 'react';
import { ArrowRight, BookOpen, Compass, Sparkles } from 'lucide-react';
import {
  CATEGORY_DESCRIPTIONS,
  CATEGORY_LABELS,
  PROJECT_TEMPLATES,
} from '../data/catalog';
import type { ProjectCategory, ProjectPlan, ProjectTemplate } from '../types/project';

const HERO_IMAGE_PATH = '/src/assets/images/hero_planning_desk_1798274031195.jpg';

interface ProjectStepProps {
  activePlan: ProjectPlan;
  onSelectTemplate: (template: ProjectTemplate) => void;
  onCreateCustomProject: (input: {
    title: string;
    category: ProjectCategory;
    summary: string;
    targetMinutes: number;
  }) => void;
  onUpdateActiveProject: (
    patch: Partial<Pick<ProjectPlan, 'title' | 'category' | 'summary' | 'targetMinutes'>>
  ) => void;
  onContinueToVision: () => void;
  onOpenSample: () => void;
}

type CategoryFilter = 'all' | ProjectCategory;

const FILTER_OPTIONS: Array<{ id: CategoryFilter; label: string }> = [
  { id: 'all', label: 'All Projects' },
  { id: 'communication', label: 'Communication' },
  { id: 'research', label: 'Research' },
  { id: 'creative', label: 'Creative' },
  { id: 'learning', label: 'Learning' },
];

export function ProjectStep({
  activePlan,
  onSelectTemplate,
  onCreateCustomProject,
  onUpdateActiveProject,
  onContinueToVision,
  onOpenSample,
}: ProjectStepProps) {
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [imageFailed, setImageFailed] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customCategory, setCustomCategory] = useState<ProjectCategory>('communication');
  const [customMinutes, setCustomMinutes] = useState(60);
  const [customSummary, setCustomSummary] = useState('');
  const [formError, setFormError] = useState('');
  const customSectionRef = useRef<HTMLElement>(null);

  const visibleTemplates =
    filter === 'all'
      ? PROJECT_TEMPLATES
      : PROJECT_TEMPLATES.filter((item) => item.category === filter);

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customTitle.trim().length < 3) {
      setFormError('Give your project a short, clear title (at least 3 characters).');
      return;
    }
    if (customSummary.trim().length < 10) {
      setFormError('Describe what you want to create in a sentence or two.');
      return;
    }
    setFormError('');
    onCreateCustomProject({
      title: customTitle.trim(),
      category: customCategory,
      summary: customSummary.trim(),
      targetMinutes: customMinutes,
    });
    setCustomTitle('');
    setCustomSummary('');
  };

  const scrollToCustom = () => {
    customSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14 space-y-16">
      {/* Hero Split */}
      <section className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch">
        <div className="flex flex-col justify-center lg:col-span-6 space-y-6">
          <p className="text-sm font-medium text-[#1D4ED8]">
            Step 1 of 4 · Project Planning &amp; Delegation
          </p>
          <h1 className="font-display text-4xl font-semibold tracking-tight text-[#111827] sm:text-5xl leading-[1.1] text-balance">
            Scope one focused project worth doing well
          </h1>
          <p className="text-base leading-relaxed text-[#4B5563] max-w-xl">
            Pick a medium-sized, multi-step project you can complete in about an hour. You will
            sharpen the vision through dialogue, analyze every task for human and AI strengths,
            and save a blueprint to revisit in future lessons.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <button
              type="button"
              onClick={scrollToCustom}
              className="inline-flex items-center gap-2 rounded-md bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#1E40AF] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              Start Your Own Idea
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={activePlan.title ? onContinueToVision : onOpenSample}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] bg-white px-4 py-2.5 text-sm font-medium text-[#111827] whitespace-nowrap shrink-0 transition-colors hover:bg-[#F3F4F6] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
            >
              {activePlan.title ? 'Continue Current Project' : 'Explore Sample Plan'}
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="relative h-full min-h-[260px] overflow-hidden rounded-xl border border-[#E5E7EB] bg-[#E5E7EB]">
            {!imageFailed ? (
              <img
                src={HERO_IMAGE_PATH}
                alt="Minimalist planning desk with drafting sketch, notebook, fountain pen, and espresso cup"
                referrerPolicy="no-referrer"
                onError={() => setImageFailed(true)}
                className="h-full w-full object-cover lg:h-full"
              />
            ) : (
              <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F1F5F9] to-[#E2E8F0] p-8 text-center">
                <Compass className="h-10 w-10 text-[#1D4ED8]" aria-hidden="true" />
                <p className="mt-3 font-display text-lg font-medium text-[#111827]">
                  Delegate Studio
                </p>
                <p className="mt-1 text-sm text-[#4B5563]">
                  Project planning &amp; human-AI delegation workshop
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Full-width Project Criteria Strip */}
      <section
        aria-label="Good project criteria"
        className="grid grid-cols-1 gap-8 border-y border-[#E5E7EB] py-8 md:grid-cols-3"
      >
        <div>
          <p className="font-mono text-xs text-[#64748B] tabular-nums">01</p>
          <h2 className="mt-2 font-display text-lg font-semibold text-[#111827]">
            Multiple task types
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
            Mix thinking, drafting, synthesis, judgment, and review so delegation choices feel real.
          </p>
        </div>
        <div>
          <p className="font-mono text-xs text-[#64748B] tabular-nums">02</p>
          <h2 className="mt-2 font-display text-lg font-semibold text-[#111827]">
            About one hour of work
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
            Substantial enough to plan thoughtfully without sprawling beyond a single focused session.
          </p>
        </div>
        <div>
          <p className="font-mono text-xs text-[#64748B] tabular-nums">03</p>
          <h2 className="mt-2 font-display text-lg font-semibold text-[#111827]">
            Genuinely worth making
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-[#4B5563]">
            Choose a topic you care about so you stay invested when revisiting it in later lessons.
          </p>
        </div>
      </section>

      {/* Active Project Snapshot */}
      {activePlan.title && (
        <section
          aria-label="Currently active project"
          className="rounded-xl border border-[#E5E7EB] bg-white p-6 sm:p-8"
        >
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="flex-1 space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                <span className="font-medium text-[#1D4ED8]">Active draft</span>
                <span aria-hidden="true">·</span>
                <span>{CATEGORY_LABELS[activePlan.category]}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{activePlan.targetMinutes} min budget</span>
                {activePlan.isSample && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Pre-loaded sample</span>
                  </>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
                <div className="sm:col-span-8">
                  <label
                    htmlFor="active-project-title"
                    className="block text-xs font-medium text-[#4B5563] mb-1.5"
                  >
                    Project title
                  </label>
                  <input
                    id="active-project-title"
                    type="text"
                    value={activePlan.title}
                    onChange={(e) => onUpdateActiveProject({ title: e.target.value })}
                    className="w-full rounded-md border border-[#D1D5DB] bg-white px-3.5 py-2 text-sm font-medium text-[#111827] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>
                <div className="sm:col-span-4">
                  <label
                    htmlFor="active-project-minutes"
                    className="block text-xs font-medium text-[#4B5563] mb-1.5"
                  >
                    Time budget (minutes)
                  </label>
                  <input
                    id="active-project-minutes"
                    type="number"
                    min={15}
                    max={180}
                    step={5}
                    value={activePlan.targetMinutes}
                    onChange={(e) =>
                      onUpdateActiveProject({
                        targetMinutes: Number(e.target.value) || 60,
                      })
                    }
                    className="w-full rounded-md border border-[#D1D5DB] bg-white px-3.5 py-2 font-mono text-sm tabular-nums text-[#111827] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="active-project-summary"
                  className="block text-xs font-medium text-[#4B5563] mb-1.5"
                >
                  Short project summary
                </label>
                <textarea
                  id="active-project-summary"
                  rows={2}
                  value={activePlan.summary}
                  onChange={(e) => onUpdateActiveProject({ summary: e.target.value })}
                  className="w-full rounded-md border border-[#D1D5DB] bg-white px-3.5 py-2 text-sm text-[#111827] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>
            </div>

            <div className="flex shrink-0 items-center">
              <button
                type="button"
                onClick={onContinueToVision}
                className="inline-flex items-center gap-2 rounded-md bg-[#111827] px-5 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#1F2937] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
              >
                Refine Vision &amp; Goals
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Curated Project Suggestions */}
      <section aria-labelledby="suggestions-heading" className="space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div>
            <h2
              id="suggestions-heading"
              className="font-display text-2xl font-semibold tracking-tight text-[#111827] sm:text-3xl"
            >
              Starter project ideas
            </h2>
            <p className="mt-1 text-sm text-[#4B5563]">
              {filter === 'all'
                ? 'Select any idea below to launch a fresh planning workspace tailored to that format.'
                : CATEGORY_DESCRIPTIONS[filter]}
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter project ideas by category"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-[#E5E7EB]/60 p-1"
          >
            {FILTER_OPTIONS.map((option) => {
              const isSelected = filter === option.id;
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setFilter(option.id)}
                  aria-pressed={isSelected}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white text-[#111827] shadow-sm'
                      : 'text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {visibleTemplates.map((template) => (
            <article
              key={template.id}
              className="flex flex-col justify-between rounded-xl border border-[#E5E7EB] bg-white p-5 transition-colors hover:border-[#94A3B8]"
            >
              <div>
                <p className="text-xs text-[#64748B]">
                  {CATEGORY_LABELS[template.category]}
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono tabular-nums">~{template.suggestedMinutes} min</span>
                </p>
                <h3 className="mt-2 font-display text-lg font-semibold leading-snug text-[#111827]">
                  {template.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4B5563]">
                  {template.summary}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-[#F1F5F9] pt-4 gap-3">
                <span className="truncate text-xs text-[#64748B]" title={template.exampleDeliverable}>
                  {template.exampleDeliverable}
                </span>
                <button
                  type="button"
                  onClick={() => onSelectTemplate(template)}
                  className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded px-1 py-0.5"
                >
                  Use idea
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Custom Project Form */}
      <section
        ref={customSectionRef}
        aria-labelledby="custom-project-heading"
        className="rounded-xl border border-[#E5E7EB] bg-white p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4 space-y-3">
            <BookOpen className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
            <h2
              id="custom-project-heading"
              className="font-display text-2xl font-semibold text-[#111827]"
            >
              Bring your own project
            </h2>
            <p className="text-sm leading-relaxed text-[#4B5563]">
              Have a real work deliverable, community initiative, or creative itch in mind? Define
              it here and jump straight into your Step 2 vision conversation.
            </p>
          </div>

          <form onSubmit={handleCustomSubmit} className="lg:col-span-8 space-y-4">
            {formError && (
              <p
                role="alert"
                className="rounded-md border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2.5 text-sm text-[#991B1B]"
              >
                {formError}
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-12">
              <div className="sm:col-span-6">
                <label
                  htmlFor="custom-title"
                  className="block text-xs font-medium text-[#374151] mb-1.5"
                >
                  Project title
                </label>
                <input
                  id="custom-title"
                  type="text"
                  placeholder="e.g., Redesign my weekend meal prep guide"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  className="w-full rounded-md border border-[#D1D5DB] bg-white px-3.5 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="custom-category"
                  className="block text-xs font-medium text-[#374151] mb-1.5"
                >
                  Category
                </label>
                <select
                  id="custom-category"
                  value={customCategory}
                  onChange={(e) => setCustomCategory(e.target.value as ProjectCategory)}
                  className="w-full rounded-md border border-[#D1D5DB] bg-white px-3 py-2 text-sm text-[#111827] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                >
                  <option value="communication">Communication</option>
                  <option value="research">Research</option>
                  <option value="creative">Creative</option>
                  <option value="learning">Learning</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="custom-minutes"
                  className="block text-xs font-medium text-[#374151] mb-1.5"
                >
                  Target time (min)
                </label>
                <input
                  id="custom-minutes"
                  type="number"
                  min={15}
                  max={180}
                  step={5}
                  value={customMinutes}
                  onChange={(e) => setCustomMinutes(Number(e.target.value) || 60)}
                  className="w-full rounded-md border border-[#D1D5DB] bg-white px-3.5 py-2 font-mono text-sm tabular-nums text-[#111827] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="custom-summary"
                className="block text-xs font-medium text-[#374151] mb-1.5"
              >
                What do you want to create or accomplish?
              </label>
              <textarea
                id="custom-summary"
                rows={3}
                placeholder="Write a brief overview of what the finished result is and who it serves."
                value={customSummary}
                onChange={(e) => setCustomSummary(e.target.value)}
                className="w-full rounded-md border border-[#D1D5DB] bg-white px-3.5 py-2 text-sm text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#1D4ED8] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/20"
              />
            </div>

            <div className="flex items-center justify-end pt-1">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-md bg-[#1D4ED8] px-5 py-2.5 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#1E40AF] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Create &amp; Shape Vision
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}
