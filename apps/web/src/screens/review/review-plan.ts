import {
  addDays,
  buildDailyQuest,
  reviewEligible,
  toLocalDate,
  type ContentBundle,
  type SaveData,
  type TemplateId,
} from '@clg/core';
import { unansweredTemplates } from '../../state/selectors.ts';

/**
 * The saved quest's questions still to answer, in quest order (the same filter as the map's count).
 * The review screen sets today's quest first, so this is what is left of today's.
 */
export function remainingTemplates(save: SaveData, bundle: ContentBundle): TemplateId[] {
  const quest = save.review.quest;
  return quest === null ? [] : unansweredTemplates(quest, bundle);
}

/** How many questions tomorrow's quest would have, built the way `ensureDailyQuest` builds it from this save. */
export function tomorrowCount(save: SaveData, bundle: ContentBundle, now: Date): number {
  return buildDailyQuest({
    today: addDays(toLocalDate(now), 1),
    cards: Object.values(save.review.cards),
    eligible: reviewEligible(bundle, new Set(save.progress.completedNodes)),
    mastery: save.progress.mastery,
  }).length;
}
