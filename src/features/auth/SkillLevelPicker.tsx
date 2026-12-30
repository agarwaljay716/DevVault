import { SkillLevel } from '@/types/devvault';

const LEVEL_OPTIONS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced', 'Not sure yet'];

interface SkillLevelPickerProps {
  value: SkillLevel;
  onChange: (value: SkillLevel) => void;
}

export function SkillLevelPicker({ value, onChange }: SkillLevelPickerProps) {
  return (
    <div className="min-w-0">
      <label
        htmlFor="skill-level"
        className="block text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)]"
      >
        Skill level
      </label>
      <select
        id="skill-level"
        value={value}
        onChange={(event) => onChange(event.target.value as SkillLevel)}
        className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--input-text)] outline-none transition focus:border-[var(--focus)]"
      >
        {LEVEL_OPTIONS.map((level) => (
          <option key={level} value={level}>
            {level}
          </option>
        ))}
      </select>
    </div>
  );
}
