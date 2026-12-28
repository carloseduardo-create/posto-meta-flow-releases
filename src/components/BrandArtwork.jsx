import React from 'react';

/**
 * Arte vetorial do Posto Meta Flow.
 * Todo o desenho é SVG inline: não depende de PNG, WEBP, Base44 ou internet.
 */
export default function BrandArtwork() {
  return (
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Posto Meta Flow — gestão inteligente para postos"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
    >
      <defs>
        <linearGradient id="pmf-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#071421" />
          <stop offset=".55" stopColor="#10283a" />
          <stop offset="1" stopColor="#071018" />
        </linearGradient>
        <linearGradient id="pmf-green" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#a7f36b" />
          <stop offset=".48" stopColor="#35c96f" />
          <stop offset="1" stopColor="#087d55" />
        </linearGradient>
        <linearGradient id="pmf-metal" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f4fbff" />
          <stop offset=".5" stopColor="#9eb8c7" />
          <stop offset="1" stopColor="#496778" />
        </linearGradient>
        <linearGradient id="pmf-blue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5de7ff" />
          <stop offset="1" stopColor="#1687bd" />
        </linearGradient>
        <radialGradient id="pmf-glow">
          <stop offset="0" stopColor="#39d58a" stopOpacity=".28" />
          <stop offset="1" stopColor="#39d58a" stopOpacity="0" />
        </radialGradient>
        <filter id="pmf-shadow" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="18" />
        </filter>
      </defs>

      <rect width="1440" height="900" fill="url(#pmf-bg)" />
      <circle cx="1080" cy="410" r="430" fill="url(#pmf-glow)" />
      <circle cx="350" cy="210" r="280" fill="#1a9b87" opacity=".08" filter="url(#pmf-shadow)" />
      <path d="M0 700 Q350 610 720 700 T1440 660 V900 H0Z" fill="#061019" opacity=".7" />
      <path d="M0 760 Q360 690 720 760 T1440 720" fill="none" stroke="#2a5662" strokeWidth="2" opacity=".5" />

      {/* Estação estilizada */}
      <g transform="translate(150 300)">
        <ellipse cx="320" cy="420" rx="300" ry="28" fill="#000" opacity=".38" />
        <path d="M48 145 L145 42 H505 L592 145Z" fill="#173b4c" stroke="#4c7782" strokeWidth="5" />
        <path d="M80 135 L158 65 H492 L560 135Z" fill="url(#pmf-green)" />
        <path d="M155 65 H492 L512 88 H135Z" fill="#d7ff9e" opacity=".45" />
        <path d="M78 145 H560 V172 H78Z" fill="#d8f6e5" />
        <path d="M100 172 V388 H132 V172 M500 172 V388 H532 V172" fill="#7895a0" />
        <path d="M140 185 H492 V370 H140Z" fill="#102b3a" stroke="#426979" strokeWidth="4" />
        <path d="M162 207 H470 V350 H162Z" fill="#173f4c" />
        <path d="M175 220 H455" stroke="#5b8790" strokeWidth="4" opacity=".55" />
        <path d="M175 335 H455" stroke="#5b8790" strokeWidth="4" opacity=".55" />
        <g transform="translate(210 230)">
          <rect x="0" y="0" width="68" height="112" rx="9" fill="#d9e7e8" />
          <rect x="8" y="10" width="52" height="42" rx="5" fill="#092231" />
          <path d="M16 39 L27 25 L37 32 L51 17" fill="none" stroke="#54e59b" strokeWidth="4" />
          <rect x="13" y="66" width="42" height="7" rx="3" fill="#7e9da3" />
          <rect x="13" y="81" width="29" height="7" rx="3" fill="#7e9da3" />
        </g>
        <g transform="translate(350 230)">
          <rect x="0" y="0" width="68" height="112" rx="9" fill="#d9e7e8" />
          <rect x="8" y="10" width="52" height="42" rx="5" fill="#092231" />
          <path d="M16 39 L27 25 L37 32 L51 17" fill="none" stroke="#54e59b" strokeWidth="4" />
          <rect x="13" y="66" width="42" height="7" rx="3" fill="#7e9da3" />
          <rect x="13" y="81" width="29" height="7" rx="3" fill="#7e9da3" />
        </g>
        <path d="M278 342 V390 H348 V342" fill="#0a1a25" />
        <path d="M265 390 H361" stroke="#a3c5c7" strokeWidth="8" strokeLinecap="round" />
      </g>

      {/* Bomba e bico de combustível */}
      <g transform="translate(865 250)">
        <ellipse cx="170" cy="490" rx="150" ry="22" fill="#000" opacity=".35" />
        <rect x="75" y="95" width="180" height="340" rx="28" fill="url(#pmf-metal)" />
        <rect x="91" y="116" width="148" height="120" rx="15" fill="#0a2431" />
        <rect x="108" y="133" width="114" height="75" rx="8" fill="#09202a" stroke="#527a83" strokeWidth="3" />
        <path d="M120 190 L145 168 L165 180 L205 145" fill="none" stroke="#61e6a0" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="120" cy="190" r="5" fill="#61e6a0" />
        <rect x="112" y="260" width="106" height="14" rx="7" fill="#78939d" />
        <rect x="112" y="290" width="74" height="14" rx="7" fill="#78939d" />
        <rect x="112" y="330" width="106" height="70" rx="10" fill="#b8d0d2" />
        <path d="M255 155 C310 150 318 210 310 260 L300 340 C294 390 330 405 354 370" fill="none" stroke="#c9dce0" strokeWidth="18" strokeLinecap="round" />
        <path d="M350 365 L392 320 L425 335 L394 393 L360 402Z" fill="url(#pmf-green)" stroke="#c6ffcf" strokeWidth="5" />
        <path d="M388 322 L405 292 L431 304 L425 335" fill="#e9f7f2" stroke="#c6ffcf" strokeWidth="4" />
        <path d="M398 292 L430 274 L448 289 L431 304" fill="#61d88d" />
      </g>

      {/* Marca e engrenagem */}
      <g transform="translate(600 135)">
        <circle cx="115" cy="105" r="87" fill="#0b2532" stroke="#3d8790" strokeWidth="5" />
        <path d="M115 15 L132 22 L144 10 L163 25 L157 42 L170 57 L190 57 L195 81 L180 93 L184 112 L202 126 L191 149 L171 148 L158 165 L161 185 L137 195 L123 180 L104 184 L91 202 L68 191 L69 171 L52 158 L32 161 L22 137 L37 123 L33 104 L15 91 L26 68 L46 69 L59 52 L56 32 L80 22 L94 37 L113 33Z" fill="none" stroke="url(#pmf-green)" strokeWidth="9" strokeLinejoin="round" transform="translate(0 0) scale(.82) translate(25 22)" />
        <circle cx="115" cy="105" r="42" fill="#102f3c" stroke="#b4e8d0" strokeWidth="5" />
        <path d="M115 76 C98 98 91 108 91 123 A24 24 0 0 0 139 123 C139 108 132 98 115 76Z" fill="url(#pmf-blue)" />
        <path d="M81 108 A38 38 0 0 1 147 88" fill="none" stroke="#a5edbe" strokeWidth="5" strokeLinecap="round" />
        <path d="M141 76 L151 87 L136 91" fill="none" stroke="#a5edbe" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* Painel de desempenho */}
      <g transform="translate(1040 640)">
        <rect x="0" y="0" width="250" height="132" rx="18" fill="#0c2632" stroke="#35636d" strokeWidth="3" />
        <path d="M28 95 L72 68 L111 79 L160 35 L218 47" fill="none" stroke="#55e39a" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M202 30 L220 47 L197 53" fill="none" stroke="#55e39a" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M28 108 H220" stroke="#52727a" strokeWidth="3" />
      </g>

      {/* Identidade tipográfica */}
      <g textAnchor="middle">
        <text x="720" y="550" fill="#f4fbff" fontFamily="Arial, sans-serif" fontSize="58" fontWeight="800" letterSpacing="5">POSTO META FLOW</text>
        <text x="720" y="600" fill="#7ee5ae" fontFamily="Arial, sans-serif" fontSize="19" fontWeight="700" letterSpacing="7">GESTÃO INTELIGENTE</text>
        <text x="720" y="835" fill="#a9c0c9" fontFamily="Arial, sans-serif" fontSize="16" letterSpacing="3">MAIS CONTROLE  •  MAIS SEGURANÇA  •  MELHOR DESEMPENHO</text>
      </g>
    </svg>
  );
}
