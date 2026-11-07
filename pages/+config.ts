import type { Config } from "vike/types";
import vikeReact from "vike-react/config";

export default {
  extends: [vikeReact],
  prerender: { parallel: 1 },
  lang: "ja",
  title: "ハイウェイピック | 高速道路の料金計算・コスパの良いルートを提案 | ちけの便利ツール",
  description: "高速と下道を組み合わせた料金計算をし、一番コスパの良いルートを見つけることができます。",
} satisfies Config;
