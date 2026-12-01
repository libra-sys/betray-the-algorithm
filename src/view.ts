import { Combat } from './engine';
import { render as renderCanvas } from './render';
import { createThreeView } from './three-render';

/** One renderer owns the canvas; a new element is required to switch context types. */
export function createGameView(initialCanvas: HTMLCanvasElement, onFallback: (interrupted: boolean) => void) {
  let canvas = initialCanvas;
  let three: ReturnType<typeof createThreeView> | null = null;
  let context: CanvasRenderingContext2D | null = null;
  let disposed = false;
  function fallback(interrupted: boolean) {
    if (context || disposed) return;
    canvas.removeEventListener('webglcontextlost', onLost);
    three?.dispose(); three = null;
    const replacement = canvas.cloneNode(false) as HTMLCanvasElement;
    replacement.width = 1200; replacement.height = 570;
    canvas.replaceWith(replacement); canvas = replacement;
    context = canvas.getContext('2d');
    if (!context) throw new Error('This browser cannot create a drawing surface.');
    onFallback(interrupted);
  }
  function onLost(event: Event) {
    event.preventDefault();
    fallback(true);
  }
  try { three = createThreeView(canvas); canvas.addEventListener('webglcontextlost', onLost); }
  catch { fallback(false); }
  const observer = new ResizeObserver(() => { if (!disposed) three?.resize(); });
  observer.observe(canvas.parentElement!);
  return {
    get canvas() { return canvas; },
    get mode() { return three ? 'three' : 'canvas'; },
    render(game: Combat, menu: boolean, reduced: boolean) {
      if (disposed) return;
      if (three) three.render(game, menu, reduced);
      else if (context) renderCanvas(context, game, menu, reduced);
    },
    dispose() { disposed = true; observer.disconnect(); canvas.removeEventListener('webglcontextlost', onLost); three?.dispose(); },
  };
}
