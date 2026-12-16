/** 광장: 회원 누구나 쓰는 짧은 글(500자)과 스레드형 댓글 */
export const SQUARE_MAX = 500;

export type SquarePost = {
  id: string;
  root_id: string | null;
  parent_id: string | null;
  user_id: string;
  body: string;
  deleted: boolean;
  reply_count: number;
  last_at: string;
  created_at: string;
};
export type SquareView = SquarePost & { name: string };
export const SQUARE_COLUMNS = "id, root_id, parent_id, user_id, body, deleted, reply_count, last_at, created_at, profiles(name, nickname)";

type Row = SquarePost & { profiles: { name: string; nickname: string | null } | null };
export const toView = (r: Row): SquareView => {
  const { profiles, ...rest } = r;
  return { ...rest, body: r.deleted ? "" : r.body, name: profiles?.nickname || profiles?.name || "" };
};
