import React from 'react';

type Tilt3DProps = {
  children: React.ReactNode;
  className?: string;
  max?: number;
  baseX?: number;
  baseY?: number;
  glare?: boolean;
  idle?: boolean;
  radius?: number;
};

/**
 * Cursor-driven 3D tilt with a moving glare and depth layers.
 * CSS variables keep React out of the loop while the pointer moves.
 * Off on touch screens and for `prefers-reduced-motion`.
 */
export default function Tilt3D({
  children,
  className = '',
  max = 8,
  baseX = 4,
  baseY = -6,
  glare = true,
  idle = true,
  radius = 20,
}: Tilt3DProps) {
  const ref = React.useRef<HTMLDivElement | null>(null);
  const frame = React.useRef(0);
  const enabled = React.useRef(false);

  React.useEffect(() => {
    const hover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    enabled.current = hover && !calm;

    if (ref.current) {
      ref.current.style.setProperty('--rx', `${baseX}deg`);
      ref.current.style.setProperty('--ry', `${baseY}deg`);
      if (!calm && idle) ref.current.dataset.idle = 'true';
    }

    return () => cancelAnimationFrame(frame.current);
  }, [baseX, baseY, idle]);

  const move = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!enabled.current || !ref.current) return;
    const el = ref.current;
    const rect = el.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;

    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.dataset.idle = 'false';
      el.style.setProperty('--rx', `${(baseX - (py - 0.5) * max * 2).toFixed(2)}deg`);
      el.style.setProperty('--ry', `${(baseY + (px - 0.5) * max * 2).toFixed(2)}deg`);
      el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
      el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
      el.dataset.active = 'true';
    });
  };

  const reset = () => {
    const el = ref.current;
    if (!el) return;
    cancelAnimationFrame(frame.current);
    el.dataset.active = 'false';
    if (idle) el.dataset.idle = 'true';
    el.style.setProperty('--rx', `${baseX}deg`);
    el.style.setProperty('--ry', `${baseY}deg`);
  };

  return (
    <div
      ref={ref}
      className={`tw-scene ${className}`}
      onPointerMove={move}
      onPointerLeave={reset}
      onPointerCancel={reset}
      data-active="false"
    >
      <div className="tw-scene-inner">
        {children}
        {glare && <span className="tw-glare" style={{ borderRadius: radius }} aria-hidden="true" />}
      </div>
    </div>
  );
}
