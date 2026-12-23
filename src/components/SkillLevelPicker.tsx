import { SkillLevel } from '../types/devvault';

const LEVEL_OPTIONS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced', 'Not sure yet'];

interface SkillLevelPickerProps {
  value: SkillLevel;
  onChange: (value: SkillLevel) => void;
}

export function SkillLevelPicker({ value, onChange }: SkillLevelPickerProps) {
  return (
    <div className="min-w-0">
      <label htmlFor="skill-level" className="text-[11px] font-bold uppercase tracking-[0.14em] text-ink-500 dark:text-slate-400">
        My current skill level
      </label>
      <select
        id="skill-level"
        value={value}
        onChange={(event) => onChange(event.target.value as SkillLevel)}
        className="mt-1.5 w-full rounded-xl border border-slate-900/10 bg-white px-3 py-2 text-sm font-semibold text-ink-900 outline-none transition focus:border-[#4B5563] dark:border-white/10 dark:bg-slate-900 dark:text-white"
      >
        {LEVEL_OPTIONS.map((level) => (
          <option key={level} value={level}>{level}</option>
        ))}
      </select>
      <p className="mt-1 text-xs font-medium text-ink-500 dark:text-slate-400">
        Used to highlight suitable resources; nothing is hidden.
      </p>
    </div>
  );
}
