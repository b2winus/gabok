/** 공감으로 고를 수 있는 이모지 (카톡 공감처럼) */
export const REACTIONS = ["❤️", "👍", "😂", "😮", "😢", "🙏"] as const;
export type ReactionCount = { emoji: string; count: number; mine: boolean; names: string[] };
export const isReaction = (e: string) => (REACTIONS as readonly string[]).includes(e);
export const isTarget = (t: string) => /^(dm|comment|square|fchat|event|week)\|[0-9a-f-]{36}(\|\d{1,3})?$/.test(t);
