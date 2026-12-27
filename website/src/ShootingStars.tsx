import { useEffect, useRef } from 'react';

export function ShootingStars() {
  const host = useRef<HTMLDivElement>(null);
  const star = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const container = host.current;
    const streak = star.current;
    if (!container || !streak) return;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let animation: Animation | undefined;
    const stop = () => {
      clearTimeout(timer);
      animation?.cancel();
    };
    const shoot = () => {
      if (!visible || document.hidden || motion.matches) return;
      const { width, height } = container.getBoundingClientRect();
      const distance = Math.min(width * .32, 340);
      streak.style.left = `${width * (.62 + Math.random() * .26)}px`;
      streak.style.top = `${height * (.06 + Math.random() * .18)}px`;
      streak.style.width = `${Math.min(125, width * .17)}px`;
      animation?.cancel();
      animation = streak.animate([
        { transform: 'translate3d(0,0,0) rotate(-28deg)', opacity: 0 },
        { opacity: .85, offset: .12 },
        { opacity: .7, offset: .65 },
        { transform: `translate3d(${-distance}px,${distance * .53}px,0) rotate(-28deg)`, opacity: 0 },
      ], { duration: 1050, easing: 'linear' });
      timer = setTimeout(shoot, 14000 + Math.random() * 12000);
    };
    const sync = () => {
      stop();
      if (visible && !document.hidden && !motion.matches) {
        timer = setTimeout(shoot, 4000 + Math.random() * 3000);
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .12;
      sync();
    }, { threshold: [.12] });
    observer.observe(container);
    document.addEventListener('visibilitychange', sync);
    motion.addEventListener('change', sync);
    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      motion.removeEventListener('change', sync);
    };
  }, []);

  return <div className="shooting-stars" ref={host} aria-hidden="true"><span className="shooting-star" ref={star} /></div>;
}
