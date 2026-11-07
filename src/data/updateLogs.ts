export type UpdateLog = {
  date: string;
  category: string;
  content: string;
};

export const updateLogs: UpdateLog[] = [
  {
    date: "2026-11-07",
    category: "新機能",
    content: "各ルートにミニマップを表示しました。",
  },
  {
    date: "2026-10-04",
    category: "性能修正",
    content: "計算速度が一部向上しました。",
  },
  {
    date: "2026-10-04",
    category: "性能修正",
    content: "距離の精度が一部向上しました。",
  },
  {
    date: "2026-10-04",
    category: "見た目修正",
    content: "検索中の検索ボタンの色を紫に修正しました。",
  },
    {
    date: "2026-10-04",
    category: "新機能",
    content: "更新履歴を表示しました。",
  },

];

export const recentUpdateLogs = updateLogs.slice(0, 3);
