/**
 * État partagé entre l'overlay HTML (Landing3D) et la scène WebGL (ExperienceScene).
 * Objet mutable, lu à chaque frame dans useFrame : aucun re-render React au scroll.
 */
export type ExpState = {
  /** État cible 0..6 (continu : 1.35 = chapitre 01 en cours de transition). */
  target: number;
  /** État lissé (interpolé dans la boucle de rendu). */
  smooth: number;
  /** Pointeur normalisé -1..1 (parallaxe caméra). */
  px: number;
  py: number;
  /** prefers-reduced-motion */
  reduced: boolean;
  /** Scène prête (première image rendue). */
  ready: boolean;
};

export const EXP_CHAPTERS = 7; // 00 intro + 01..06

export const exp: ExpState = {
  target: 0,
  smooth: 0,
  px: 0,
  py: 0,
  reduced: false,
  ready: false,
};
