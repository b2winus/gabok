/** 페이지를 불러오는 동안 바로 보여 주는 뼈대 화면 (탭을 눌렀을 때 멈춘 것처럼 보이지 않게) */
export default function Loading() {
  return (
    <div className="animate-pulse space-y-4 pt-2" aria-busy="true" aria-label="불러오는 중">
      <div className="h-9 w-40 rounded-xl bg-white" />
      <div className="h-28 rounded-2xl bg-white" />
      <div className="h-20 rounded-2xl bg-white" />
      <div className="h-20 rounded-2xl bg-white" />
    </div>
  );
}
