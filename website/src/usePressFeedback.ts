import { useEffect } from 'react';

const selector = 'button,.primary,.nav-waitlist,.text-link,.desktop-navigation a,.mobile-navigation a,.site-footer nav a,.hero-bottom a';

export function usePressFeedback() {
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const animations = new Map<HTMLElement, Animation>();
    const pointers = new Map<number, HTMLElement>();
    const animate = (target: HTMLElement, pressed: boolean) => {
      if (motion.matches) return;
      const current = getComputedStyle(target).transform;
      animations.get(target)?.cancel();
      const scale = target.matches('.primary,.nav-waitlist,.menu-toggle') ? .965 : .985;
      const animation = target.animate([
        { transform: current === 'none' ? 'scale(1)' : current },
        { transform: `scale(${pressed ? scale : 1})` },
      ], { duration: pressed ? 90 : 280, easing: pressed ? 'ease-out' : 'cubic-bezier(.16,1,.3,1)', fill: 'forwards' });
      animations.set(target, animation);
      if (!pressed) animation.onfinish = () => {
        if (animations.get(target) === animation) {
          animation.cancel();
          animations.delete(target);
        }
      };
    };
    const targetOf = (event: Event) => {
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null;
      return target?.closest(':disabled,[aria-disabled="true"]') ? null : target;
    };
    const down = (event: PointerEvent) => {
      if (event.button !== 0 || !event.isPrimary) return;
      const target = targetOf(event);
      if (!target) return;
      pointers.set(event.pointerId, target);
      animate(target, true);
    };
    const up = (event: PointerEvent) => {
      const target = pointers.get(event.pointerId);
      if (target) animate(target, false);
      pointers.delete(event.pointerId);
    };
    const key = (event: KeyboardEvent) => {
      if (!['Enter', ' '].includes(event.key) || event.repeat) return;
      const target = targetOf(event);
      if (target && (event.key !== ' ' || target.matches('button'))) animate(target, event.type === 'keydown');
    };
    const cancel = () => {
      animations.forEach(animation => animation.cancel());
      animations.clear();
      pointers.clear();
    };
    document.addEventListener('pointerdown', down);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
    document.addEventListener('keydown', key);
    document.addEventListener('keyup', key);
    window.addEventListener('blur', cancel);
    motion.addEventListener('change', cancel);
    return () => {
      cancel();
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      document.removeEventListener('keydown', key);
      document.removeEventListener('keyup', key);
      window.removeEventListener('blur', cancel);
      motion.removeEventListener('change', cancel);
    };
  }, []);
}
