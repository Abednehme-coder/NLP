import { useEffect, useId, useState, type RefObject } from 'react';
import { motion } from 'framer-motion';

interface AnimatedBeamProps {
  containerRef: RefObject<HTMLElement | null>;
  fromRef: RefObject<HTMLElement | null>;
  toRef: RefObject<HTMLElement | null>;
  active?: boolean;
  done?: boolean;
  duration?: number;
  pathWidth?: number;
  pathColor?: string;
  gradientStartColor?: string;
  gradientStopColor?: string;
  recalcTrigger?: unknown;
}

export function AnimatedBeam({
  containerRef,
  fromRef,
  toRef,
  active = false,
  done = false,
  duration = 1.8,
  pathWidth = 2,
  pathColor = '#3f3f46',
  gradientStartColor = '#34d399',
  gradientStopColor = '#6366f1',
  recalcTrigger,
}: AnimatedBeamProps) {
  const id = useId();
  const [path, setPath] = useState('');
  const [box, setBox] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const update = () => {
      const container = containerRef.current;
      const from = fromRef.current;
      const to = toRef.current;
      if (!container || !from || !to) return;

      const containerRect = container.getBoundingClientRect();
      const fromRect = from.getBoundingClientRect();
      const toRect = to.getBoundingClientRect();

      const startX = fromRect.left + fromRect.width / 2 - containerRect.left;
      const startY = fromRect.bottom - containerRect.top;
      const endX = toRect.left + toRect.width / 2 - containerRect.left;
      const endY = toRect.top - containerRect.top;

      const midY = (startY + endY) / 2;

      setBox({ width: containerRect.width, height: containerRect.height });
      setPath(`M ${startX} ${startY} C ${startX} ${midY}, ${endX} ${midY}, ${endX} ${endY}`);
    };

    update();
    const ro = new ResizeObserver(update);
    if (containerRef.current) ro.observe(containerRef.current);
    window.addEventListener('resize', update);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', update);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef, fromRef, toRef, recalcTrigger]);

  if (!path || box.width === 0) return null;

  return (
    <svg
      className="pointer-events-none absolute left-0 top-0 overflow-visible"
      width={box.width}
      height={box.height}
      viewBox={`0 0 ${box.width} ${box.height}`}
    >
      <path d={path} stroke={pathColor} strokeWidth={pathWidth} fill="none" strokeOpacity={0.5} />
      <path
        d={path}
        stroke={`url(#beam-gradient-${id})`}
        strokeWidth={pathWidth}
        strokeLinecap="round"
        fill="none"
      />
      <defs>
        <motion.linearGradient
          id={`beam-gradient-${id}`}
          gradientUnits="objectBoundingBox"
          x1="0"
          x2="0"
          initial={{ y1: '0%', y2: '10%' }}
          animate={
            active
              ? { y1: ['0%', '100%'], y2: ['10%', '110%'] }
              : done
                ? { y1: '0%', y2: '100%' }
                : undefined
          }
          transition={{ duration, repeat: active ? Infinity : 0, ease: 'linear' }}
        >
          <stop stopColor={gradientStartColor} stopOpacity="0" />
          <stop offset="0.5" stopColor={gradientStartColor} />
          <stop offset="1" stopColor={gradientStopColor} stopOpacity="0" />
        </motion.linearGradient>
      </defs>
    </svg>
  );
}
