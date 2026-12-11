import type { FactionId, SaveData } from '@clg/core';

export interface FactionInfo {
  name: string;
  /** The master who teaches this faction in the prologue. */
  master: string;
  /** The standing a new disciple holds until a boss title is worn. */
  identityTitle: string;
  blurb: string;
  /** A design token reference, not a literal colour. */
  color: string;
}

/** What the screens show for each faction. The ids are fixed for good; only this text may be reworded. */
export const FACTIONS: Readonly<Record<FactionId, FactionInfo>> = {
  mudang: {
    name: '무당',
    master: '청운 검선',
    identityTitle: '무당 견습 검객',
    blurb: '검을 쓰는 도가 계열 문파입니다. 의협과 예를 중히 여깁니다.',
    color: 'var(--indigo)',
  },
  sorim: {
    name: '소림',
    master: '혜각 대사',
    identityTitle: '소림 속가제자',
    blurb: '불가의 권법과 봉법을 씁니다. 수행과 인내를 중히 여깁니다.',
    color: 'var(--cover)',
  },
  magyo: {
    name: '마교',
    master: '흑염 장로',
    identityTitle: '마교 신입 교도',
    blurb: '마공을 쓰고 힘과 자부를 중히 여깁니다.',
    color: 'var(--seal)',
  },
};

export const NO_TITLE = '칭호 없음';

/** The title to show for the player: the one worn, else the faction's identity title, else none. */
export function titleText(save: SaveData): string {
  const { equippedTitle, faction } = save.player;
  if (equippedTitle !== null) return equippedTitle;
  return faction === null ? NO_TITLE : FACTIONS[faction].identityTitle;
}
