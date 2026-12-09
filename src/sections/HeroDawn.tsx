/**
 * Illustration du hero : un coureur seule au petit matin, crêtes violettes,
 * lac et roseaux. Tout est vectoriel et local (aucune photo inventée), donc
 * net à toutes les tailles et immobile sous `prefers-reduced-motion`.
 */
export function HeroDawn() {
  return (
    <svg
      className="tw3-scene"
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="tw3-sky" x1="0" y1="0" x2="0.35" y2="1">
          <stop offset="0%" stopColor="#241546" />
          <stop offset="38%" stopColor="#4a2a78" />
          <stop offset="62%" stopColor="#8d4a9f" />
          <stop offset="80%" stopColor="#d06a94" />
          <stop offset="92%" stopColor="#f0a05c" />
          <stop offset="100%" stopColor="#ffd08a" />
        </linearGradient>

        <radialGradient id="tw3-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fff3c4" />
          <stop offset="55%" stopColor="#ffd98a" />
          <stop offset="100%" stopColor="#ffb347" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="tw3-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6d4b9e" />
          <stop offset="100%" stopColor="#432c6d" />
        </linearGradient>

        <linearGradient id="tw3-mid" x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor="#8b4a8f" />
          <stop offset="45%" stopColor="#5c3378" />
          <stop offset="100%" stopColor="#33215a" />
        </linearGradient>

        <linearGradient id="tw3-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3b2a63" />
          <stop offset="100%" stopColor="#241a44" />
        </linearGradient>

        <linearGradient id="tw3-lake" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7a4f9c" />
          <stop offset="45%" stopColor="#4a3374" />
          <stop offset="100%" stopColor="#2c1f4c" />
        </linearGradient>

        <linearGradient id="tw3-snow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffe6b8" />
          <stop offset="60%" stopColor="#f6c98a" />
          <stop offset="100%" stopColor="#d98da6" />
        </linearGradient>

        <linearGradient id="tw3-trail" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f6c98a" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#f6c98a" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* ciel */}
      <rect width="1440" height="900" fill="url(#tw3-sky)" />

      {/* soleil bas sur l'horizon, à droite */}
      <circle cx="1120" cy="470" r="230" fill="url(#tw3-sun)" opacity="0.85" />
      <circle cx="1120" cy="470" r="86" fill="#ffe9b0" opacity="0.95" />

      {/* oiseaux */}
      <g stroke="#ffe9c4" strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.8">
        <path d="M980 250c8-7 16-7 24 0" />
        <path d="M1024 232c7-6 14-6 21 0" />
        <path d="M1052 268c6-5 12-5 18 0" />
      </g>

      {/* crêtes lointaines */}
      <path
        d="M0 560l120-60 96 44 118-96 104 78 132-108 128 96 108-62 126 90 120-70 118 82 160-104v400H0z"
        fill="url(#tw3-far)"
        opacity="0.55"
      />

      {/* pic principal, éclairé par la droite */}
      <path d="M430 660l250-280 96 104 78-54 186 230z" fill="url(#tw3-mid)" />
      <path d="M680 380l58 150-58-26-52 40z" fill="url(#tw3-snow)" opacity="0.92" />

      {/* crête médiane */}
      <path d="M0 700l190-96 150 74 132-108 150 96 168-120 190 140 170-86 290 132v154H0z" fill="url(#tw3-near)" />

      {/* lac et reflets */}
      <rect x="0" y="742" width="1440" height="158" fill="url(#tw3-lake)" />
      <g stroke="#f2b17a" strokeWidth="4" strokeLinecap="round" opacity="0.45">
        <path d="M900 786h180" />
        <path d="M952 810h132" />
        <path d="M884 834h150" />
        <path d="M960 858h96" />
      </g>

      {/* premier plan : petit bois de pins et roselière */}
      <g fill="#122e28">
        <path d="M1006 900l22-58 22 58z" />
        <path d="M1048 900l18-46 18 46z" />
        <path d="M1196 900l26-66 26 66z" />
      </g>

      {/* roseaux au premier plan */}
      <g fill="#173b33">
        <path d="M0 900V772c36 6 62 34 78 70 14 32 18 44 22 58z" />
        <path d="M96 900c6-62 34-104 74-124-18 38-24 74-20 124z" />
        <path d="M1440 900V744c-46 10-78 42-96 84-8 20-12 46-14 72z" />
      </g>


</svg>
  );
}
