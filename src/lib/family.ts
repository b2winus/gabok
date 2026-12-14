import { atLeast, type Family, type Profile } from "@/lib/types";

type Who = { userId: string; profile: Pick<Profile, "role" | "grade" | "family_id"> };

/** 이 가족의 글을 볼 수 있는지: 임원 이상, 그 가족원, 그 가족의 리더 */
export const canViewFamily = (w: Who, f: Pick<Family, "id" | "leader_id">) =>
  atLeast(w.profile, "officer") || w.profile.family_id === f.id || f.leader_id === w.userId;

/** 가족모임 편집: 관리자·임원, 그리고 그 가족의 리더 */
export const canEditMeetings = (w: Who, f: Pick<Family, "id" | "leader_id">) =>
  atLeast(w.profile, "officer") ||
  (atLeast(w.profile, "leader") && (f.leader_id === w.userId || w.profile.family_id === f.id));

/** 가족 채팅: 그 가족원, 그 가족의 리더, 관리자만 (임원도 다른 가족 대화는 못 봄) */
export const canChatFamily = (w: Who, f: Pick<Family, "id" | "leader_id">) =>
  atLeast(w.profile, "admin") || w.profile.family_id === f.id || f.leader_id === w.userId;
