// import { useEffect } from "react";

// const ADSENSE_SCRIPT_ID = "google-adsense-script";

// export default function AdsenseLoader() {
//     useEffect(() => {
//         // すでに読み込まれている場合は追加しない
//         if (document.getElementById(ADSENSE_SCRIPT_ID)) {
//             return;
//         }

//         const script = document.createElement("script");

//         script.id = ADSENSE_SCRIPT_ID;
//         script.async = true;
//         script.crossOrigin = "anonymous";
//         script.src =
//             "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7886700851072663";

//         document.head.appendChild(script);

//         return () => {
//             /*
//              * SPAではページ移動後にスクリプト自体を削除しても、
//              * AdSenseが作成した状態まで完全に元に戻せるとは限りません。
//              *
//              * そのため、広告ユニット自体をDashboard以外で
//              * レンダリングしないことの方が重要です。
//              */
//         };
//     }, []);

//     return null;
// }