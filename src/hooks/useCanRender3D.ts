import { useEffect, useState } from 'react';

function hasWebGLSupport(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const context =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');
    return Boolean(context);
  } catch {
    return false;
  }
}

export function useCanRender3D(): boolean {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const desktopQuery = window.matchMedia('(min-width: 1024px) and (hover: hover) and (pointer: fine)');
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;

    const update = () => {
      const cores = navigator.hardwareConcurrency ?? 8;
      const shouldEnable =
        !reducedMotionQuery.matches &&
        desktopQuery.matches &&
        !connection?.saveData &&
        cores >= 4 &&
        hasWebGLSupport();
      setEnabled(shouldEnable);
    };

    update();
    reducedMotionQuery.addEventListener('change', update);
    desktopQuery.addEventListener('change', update);
    return () => {
      reducedMotionQuery.removeEventListener('change', update);
      desktopQuery.removeEventListener('change', update);
    };
  }, []);

  return enabled;
}
