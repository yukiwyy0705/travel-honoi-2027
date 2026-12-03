/**
 * 日系繪本風手繪 SVG 插圖（河內・下龍灣・火車街・HK Express）
 * 配色：和紙白 #FFFCF6、墨灰 3px 線框 #3E3A39、珊瑚粉 #F2A497、山吹黃 #F6D27A、水色 #A8D3E6、若竹綠 #B9DAA5
 */
export function HanoiHeroSvg() {
  return (
    <svg
      viewBox="0 0 640 250"
      role="img"
      aria-label="越南河內還劍湖龜塔、下龍灣郵輪、河內火車街與飛機繪本插圖"
      className="block h-auto w-full select-none"
    >
      {/* 水色天空（純平塗） */}
      <rect x="0" y="0" width="640" height="176" fill="#A8D3E6" />

      {/* 太陽 */}
      <circle
        cx="545"
        cy="48"
        r="22"
        fill="#F6D27A"
        stroke="#3E3A39"
        strokeWidth="3.2"
      />

      {/* 左側緩緩飄動的雲朵 */}
      <g className="animate-ehon-cloud">
        <path
          d="M52 72 C42 72 36 64 38 56 C40 48 48 45 55 46 C59 36 72 33 82 38 C90 34 104 38 107 49 C116 50 122 57 120 65 C118 71 112 72 106 72 Z"
          fill="#FFFCF6"
          stroke="#3E3A39"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </g>

      {/* 右側緩緩飄動的雲朵 */}
      <g className="animate-ehon-cloud-slow">
        <path
          d="M412 68 C403 68 398 61 400 54 C402 47 410 44 417 46 C422 37 436 35 446 41 C455 38 467 43 469 53 C477 54 481 61 478 67 C476 68 472 68 468 68 Z"
          fill="#FFFCF6"
          stroke="#3E3A39"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </g>

      {/* 輕輕飛行中的 UO540 飛機 */}
      <g className="animate-ehon-plane">
        <path
          d="M158 46 L210 40 C222 39 230 44 230 48 C230 53 222 57 210 57 L158 55 L146 62 L142 60 L148 52 L142 36 L149 35 L160 46 Z"
          fill="#FFFCF6"
          stroke="#3E3A39"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M178 49 L198 48 L184 67 L173 66 Z"
          fill="#F2A497"
          stroke="#3E3A39"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle cx="212" cy="48" r="2.2" fill="#3E3A39" />
        <circle cx="202" cy="48" r="2.2" fill="#3E3A39" />
        <circle cx="192" cy="48" r="2.2" fill="#3E3A39" />
      </g>

      {/* 遠方下龍灣喀斯特石灰岩島嶼 */}
      <path
        d="M360 156 L388 94 C394 82 408 82 414 96 L432 132 L456 84 C462 72 478 72 486 86 L516 144 L544 102 C550 92 564 94 570 106 L598 156 Z"
        fill="#B9DAA5"
        stroke="#3E3A39"
        strokeWidth="3.2"
        strokeLinejoin="round"
      />

      {/* 河內老城法式可愛建築群（左側） */}
      <g>
        {/* 鵝黃法式樓 */}
        <rect
          x="28"
          y="96"
          width="48"
          height="62"
          rx="4"
          fill="#F6D27A"
          stroke="#3E3A39"
          strokeWidth="3"
        />
        <rect x="38" y="108" width="10" height="14" rx="2" fill="#FFFCF6" stroke="#3E3A39" strokeWidth="2.5" />
        <rect x="56" y="108" width="10" height="14" rx="2" fill="#FFFCF6" stroke="#3E3A39" strokeWidth="2.5" />
        <rect x="38" y="132" width="10" height="14" rx="2" fill="#FFFCF6" stroke="#3E3A39" strokeWidth="2.5" />
        <rect x="56" y="132" width="10" height="14" rx="2" fill="#FFFCF6" stroke="#3E3A39" strokeWidth="2.5" />

        {/* 珊瑚粉咖啡廳 */}
        <rect
          x="84"
          y="112"
          width="44"
          height="46"
          rx="4"
          fill="#F2A497"
          stroke="#3E3A39"
          strokeWidth="3"
        />
        <rect x="94" y="124" width="24" height="14" rx="3" fill="#FFFCF6" stroke="#3E3A39" strokeWidth="2.5" />
      </g>

      {/* 還劍湖龜塔 (Tháp Rùa) — 中央地標 */}
      <g>
        {/* 小草島 */}
        <path
          d="M214 158 C222 144 316 144 324 158 Z"
          fill="#B9DAA5"
          stroke="#3E3A39"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* 龜塔第一層 */}
        <rect
          x="236"
          y="118"
          width="66"
          height="32"
          fill="#FFFCF6"
          stroke="#3E3A39"
          strokeWidth="3"
        />
        <path
          d="M248 150 L248 134 C248 128 256 128 256 134 L256 150 M265 150 L265 134 C265 128 273 128 273 134 L273 150 M282 150 L282 134 C282 128 290 128 290 134 L290 150"
          fill="#A8D3E6"
          stroke="#3E3A39"
          strokeWidth="2.6"
        />
        {/* 第一層飛簷 */}
        <path
          d="M228 118 L240 108 L298 108 L310 118 Z"
          fill="#F6D27A"
          stroke="#3E3A39"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* 第二層 */}
        <rect
          x="248"
          y="88"
          width="42"
          height="20"
          fill="#FFFCF6"
          stroke="#3E3A39"
          strokeWidth="3"
        />
        <rect x="263" y="94" width="12" height="14" rx="6" fill="#A8D3E6" stroke="#3E3A39" strokeWidth="2.5" />
        {/* 塔頂尖簷 */}
        <path
          d="M240 88 L269 66 L298 88 Z"
          fill="#F6D27A"
          stroke="#3E3A39"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <circle cx="269" cy="60" r="4.5" fill="#F2A497" stroke="#3E3A39" strokeWidth="2.8" />
        {/* 兩側圓形小樹 */}
        <circle cx="222" cy="144" r="10" fill="#B9DAA5" stroke="#3E3A39" strokeWidth="3" />
        <circle cx="316" cy="144" r="10" fill="#B9DAA5" stroke="#3E3A39" strokeWidth="3" />
      </g>

      {/* 下龍灣水面 */}
      <rect x="0" y="156" width="640" height="36" fill="#A8D3E6" stroke="#3E3A39" strokeWidth="3" />
      <path
        d="M36 172 Q52 167 68 172 M152 178 Q168 173 184 178 M366 176 Q382 171 398 176 M548 172 Q564 167 580 172"
        fill="none"
        stroke="#FFFCF6"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* 輕輕搖晃的下龍灣觀光郵輪 */}
      <g className="animate-ehon-boat">
        <path
          d="M446 164 L526 164 L518 178 L454 178 Z"
          fill="#FFFCF6"
          stroke="#3E3A39"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect
          x="462"
          y="150"
          width="48"
          height="14"
          rx="3"
          fill="#F6D27A"
          stroke="#3E3A39"
          strokeWidth="2.8"
        />
        <path
          d="M484 150 L484 128 L506 144 L484 146 Z"
          fill="#F2A497"
          stroke="#3E3A39"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <circle cx="472" cy="157" r="2.5" fill="#3E3A39" />
        <circle cx="486" cy="157" r="2.5" fill="#3E3A39" />
        <circle cx="500" cy="157" r="2.5" fill="#3E3A39" />
      </g>

      {/* 底部河內火車街鐵道 */}
      <rect x="0" y="192" width="640" height="58" fill="#FFFCF6" />
      <line x1="0" y1="192" x2="640" y2="192" stroke="#3E3A39" strokeWidth="3" />
      <line x1="0" y1="234" x2="640" y2="234" stroke="#3E3A39" strokeWidth="3" />
      {/* 枕木 */}
      <g stroke="#3E3A39" strokeWidth="2.5">
        <line x1="30" y1="234" x2="22" y2="246" />
        <line x1="80" y1="234" x2="72" y2="246" />
        <line x1="130" y1="234" x2="122" y2="246" />
        <line x1="180" y1="234" x2="172" y2="246" />
        <line x1="230" y1="234" x2="222" y2="246" />
        <line x1="280" y1="234" x2="272" y2="246" />
        <line x1="330" y1="234" x2="322" y2="246" />
        <line x1="380" y1="234" x2="372" y2="246" />
        <line x1="430" y1="234" x2="422" y2="246" />
        <line x1="480" y1="234" x2="472" y2="246" />
        <line x1="530" y1="234" x2="522" y2="246" />
        <line x1="580" y1="234" x2="572" y2="246" />
      </g>

      {/* 可愛河內火車街小火車（珊瑚粉） */}
      <g className="animate-ehon-train">
        {/* 車頭 */}
        <path
          d="M366 200 L466 200 C474 200 478 205 478 212 L478 228 L366 228 Z"
          fill="#F2A497"
          stroke="#3E3A39"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <rect x="378" y="207" width="22" height="12" rx="3" fill="#FFFCF6" stroke="#3E3A39" strokeWidth="2.5" />
        <rect x="408" y="207" width="22" height="12" rx="3" fill="#FFFCF6" stroke="#3E3A39" strokeWidth="2.5" />
        <rect x="438" y="207" width="28" height="12" rx="3" fill="#A8D3E6" stroke="#3E3A39" strokeWidth="2.5" />
        <circle cx="388" cy="230" r="5" fill="#3E3A39" />
        <circle cx="456" cy="230" r="5" fill="#3E3A39" />

        {/* 第二節車廂 */}
        <rect
          x="488"
          y="200"
          width="112"
          height="28"
          rx="6"
          fill="#F6D27A"
          stroke="#3E3A39"
          strokeWidth="3"
        />
        <rect x="500" y="207" width="22" height="12" rx="3" fill="#FFFCF6" stroke="#3E3A39" strokeWidth="2.5" />
        <rect x="532" y="207" width="22" height="12" rx="3" fill="#FFFCF6" stroke="#3E3A39" strokeWidth="2.5" />
        <rect x="564" y="207" width="22" height="12" rx="3" fill="#FFFCF6" stroke="#3E3A39" strokeWidth="2.5" />
        <circle cx="512" cy="230" r="5" fill="#3E3A39" />
        <circle cx="574" cy="230" r="5" fill="#3E3A39" />
      </g>
    </svg>
  );
}
