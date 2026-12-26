import type { PrimarySection } from '../types/project';

interface TopBarProps {
  activeSection: PrimarySection;
  onSelectSection: (section: PrimarySection) => void;
  onOpenSavedPlans: () => void;
  savedCount: number;
}

const SECTION_LINKS: Array<{ id: PrimarySection; label: string }> = [
  { id: 'delegation', label: '1. Delegation' },
  { id: 'discernment', label: '2. Discernment' },
  { id: 'execution', label: '3. Execution' },
  { id: 'diligence', label: '4. Diligence' },
  { id: 'policy', label: '5. Policy' },
  { id: 'blueprint', label: '6. Blueprint' },
];

export function TopBar({
  activeSection,
  onSelectSection,
  onOpenSavedPlans,
  savedCount,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 backdrop-blur-sm no-print">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => onSelectSection('delegation')}
          className="font-display text-xl font-semibold tracking-tight text-[#111827] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 rounded"
        >
          Delegate Studio
        </button>

        <nav
          aria-label="Workshop modules"
          className="hidden lg:flex h-full items-center gap-6"
        >
          {SECTION_LINKS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSection(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative inline-flex h-full items-center text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1D4ED8] ${
                  isActive
                    ? 'text-[#1D4ED8]'
                    : 'text-[#4B5563] hover:text-[#111827]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#1D4ED8]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onOpenSavedPlans}
          className="inline-flex items-center justify-center rounded-md bg-[#111827] px-4 py-2 text-sm font-medium text-white whitespace-nowrap shrink-0 transition-colors hover:bg-[#1F2937] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
        >
          Saved Plans ({savedCount})
        </button>
      </div>

      {/* Tablet & Mobile horizontal module strip */}
      <nav
        aria-label="Workshop modules mobile"
        className="flex lg:hidden items-center gap-1 overflow-x-auto border-t border-[#F1F5F9] px-4 py-2"
      >
        {SECTION_LINKS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                  : 'text-[#4B5563] hover:text-[#111827]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
