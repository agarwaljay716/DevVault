import { ROADMAPS } from '../data/roadmaps';
import { UserVaultData } from '../types/devvault';

export function mergeVaultData(...values: UserVaultData[]): UserVaultData {
  const activityLog: Record<string, number> = {};
  for (const value of values) {
    for (const [date, count] of Object.entries(value.activityLog ?? {})) {
      activityLog[date] = Math.max(activityLog[date] ?? 0, count);
    }
  }
  return {
    savedIds: [...new Set(values.flatMap((value) => value.savedIds ?? []))],
    completedStages: [...new Set(values.flatMap((value) => value.completedStages ?? []))],
    activityLog,
  };
}

export function canCompleteStage(completedStages: string[], stageId: string): boolean {
  const stage = ROADMAPS.flatMap((roadmap) => roadmap.stages).find((candidate) => candidate.id === stageId);
  if (!stage || stage.stepNumber <= 1) return true;
  const roadmap = ROADMAPS.find((candidate) => candidate.stages.some((candidateStage) => candidateStage.id === stageId));
  const previousStage = roadmap?.stages.find((candidate) => candidate.stepNumber === stage.stepNumber - 1);
  return !previousStage || completedStages.includes(previousStage.id);
}
