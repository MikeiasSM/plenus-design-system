import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent } from 'react';

/** Quanto o dedo pode andar entre tocar e soltar para ainda valer como toque, e nao como rolagem. */
const TAP_SLOP = 10;

/** O navegador repete o toque como eventos de mouse logo depois do ponteiro; passada esta janela, o mouse e o mouse. */
const COMPAT_MOUSE_WINDOW = 700;

/** O que o clique ativa: a marca (`data-mark`), a celula do `ChartHeatmap` e a faixa do ponto em `ChartLine` e `ChartArea`. */
const MARK = '[data-mark], [data-cell], [data-band]';

const DRAWING = 'svg[role]';

interface Touch {
  moved: boolean;
  x: number;
  y: number;
}

/** Marca fixada que saiu do desenho, a espera de quem volte no lugar dela. */
interface Lost {
  path: readonly number[];
  tagName: string;
}

function markOf(target: Element) {
  return target.closest(MARK) ?? target;
}

/** Posicao do elemento na arvore do desenho, para achar quem o substitui depois de uma recarga. */
function pathOf(root: Element | null, node: Element | null) {
  const path: number[] = [];

  for (let current = node; root && current && current !== root; current = current.parentElement) {
    path.unshift(Array.prototype.indexOf.call(current.parentElement?.children ?? [], current));
  }

  return path;
}

/** Quem ocupa a posicao, ou o vizinho mais proximo dela quando o desenho voltou com menos marcas. */
function heirAt(root: Element | null, path: readonly number[], tagName: string) {
  let exact = true;
  let node = root;

  for (const index of path) {
    exact &&= node?.children[index] !== undefined;
    node = node?.children[index] ?? node?.lastElementChild ?? null;
  }

  return node?.tagName === tagName && node.closest(DRAWING) ? { exact, node } : null;
}

function dispatchMouse(
  type: 'mousemove' | 'mouseout' | 'mouseover',
  target: Element,
  related: Element | null,
  x: number,
  y: number,
) {
  target.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: x, clientY: y, relatedTarget: related }));
}

/**
 * A marca que saiu do desenho numa recarga nao recebe mais evento: quem avisa a saida e a que ficou no lugar dela. O
 * vizinho entra antes de sair, que alguns graficos so aceitam a saida da marca realcada. Falso enquanto o desenho esta fora.
 */
function releaseLost(root: Element | null, { path, tagName }: Lost, target: Element | null) {
  const heir = heirAt(root, path, tagName);

  if (!heir) {
    return false;
  }

  if (heir.node !== target) {
    if (!heir.exact) {
      dispatchMouse('mouseover', heir.node, null, 0, 0);
    }

    dispatchMouse('mouseout', heir.node, null, 0, 0);
  }

  return true;
}

/**
 * Toque nas marcas. O realce e o balao dos graficos nascem de `mouseover`, `mouseout` e `mousemove`; o dedo nao paira,
 * entao o toque despacha esses eventos na marca tocada e os mantem ate outro toque, no lugar dos que o navegador
 * gera do toque, que sao descartados. Tocar numa marca a fixa; em outra, troca; fora do desenho, ou rolar, solta. O
 * primeiro toque so fixa: o clique segue no toque na marca ja fixada. O dedo na marca nao a foca, que o foco avisaria
 * a marca de novo. A rolagem fica intacta: nada aqui muda o `touch-action`. Mouse e caneta nao passam por aqui.
 * Mudar `resetKey` solta o toque: o desenho passou a outro recorte, e a marca fixada ja e de outra categoria.
 */
export function useTouchPin(resetKey = '') {
  const [pinned, setPinned] = useState<Element | null>(null);
  const pinnedRef = useRef<Element | null>(null);
  const pinnedPath = useRef<number[]>([]);
  const waiting = useRef<Lost | null>(null);
  const touch = useRef<Touch | null>(null);
  const holdClick = useRef(false);
  const area = useRef<HTMLElement | null>(null);
  const lastTap = useRef(0);

  // O toque ja fez o que o ponteiro faria; os eventos de mouse que o navegador gera dele avisariam a marca de novo.
  useEffect(() => {
    const swallowCompatMouse = (event: Event) => {
      const { relatedTarget, target } = event as MouseEvent;
      const inArea = (node: EventTarget | null) => area.current?.contains(node as Node) ?? false;

      if (
        event.isTrusted &&
        Date.now() - lastTap.current < COMPAT_MOUSE_WINDOW &&
        (inArea(target) || inArea(relatedTarget))
      ) {
        event.stopPropagation();
      }
    };
    const types = ['mouseover', 'mouseout'] as const;

    types.forEach((type) => document.addEventListener(type, swallowCompatMouse, true));

    return () => types.forEach((type) => document.removeEventListener(type, swallowCompatMouse, true));
  }, []);

  useEffect(() => {
    // O realce pode por elementos antes da marca: o caminho vale como esta no ultimo desenho com ela.
    if (pinnedRef.current?.isConnected) {
      pinnedPath.current = pathOf(area.current, pinnedRef.current);
    }

    const lost = waiting.current;

    if (lost) {
      waiting.current = null;

      if (!releaseLost(area.current, lost, null)) {
        waiting.current = lost;
      }
    }
  });

  function pin(target: Element | null, x: number, y: number) {
    const kept = pinnedRef.current;

    if (kept === target) {
      return;
    }

    const lost = kept && !kept.isConnected ? { path: pinnedPath.current, tagName: kept.tagName } : null;

    if (target?.closest(DRAWING)) {
      waiting.current = null;
    }

    if (lost && !releaseLost(area.current, lost, target) && !target?.closest(DRAWING)) {
      waiting.current = lost;
    }

    pinnedPath.current = pathOf(area.current, target);
    pinnedRef.current = target;
    setPinned(target);

    // De uma marca a outra, o React tira o `onMouseEnter` do `mouseout` com destino; o `mouseover` com a origem serve a
    // quem ouve `onMouseOver` e nao repete a entrada.
    if (kept && !lost) {
      dispatchMouse('mouseout', kept, target, x, y);
    }

    if (target) {
      dispatchMouse('mouseover', target, lost ? null : kept, x, y);
    }

    if (target) {
      dispatchMouse('mousemove', target, null, x, y);
    }
  }

  useEffect(() => {
    if (pinnedRef.current?.isConnected) {
      pin(null, 0, 0);
      return;
    }

    pinnedRef.current = null;
    waiting.current = null;
    setPinned(null);
  }, [resetKey]);

  useEffect(() => {
    if (!pinned) {
      return;
    }

    const releaseOutside = (event: Event) => {
      if (!area.current?.contains(event.target as Node)) {
        pin(null, 0, 0);
      }
    };
    const release = () => pin(null, 0, 0);

    document.addEventListener('pointerdown', releaseOutside, true);
    window.addEventListener('scroll', release, true);

    return () => {
      document.removeEventListener('pointerdown', releaseOutside, true);
      window.removeEventListener('scroll', release, true);
    };
  }, [pinned]);

  return {
    /** Propriedades do elemento que contem o desenho. */
    props: {
      onClickCapture: (event: ReactMouseEvent) => {
        if (holdClick.current) {
          holdClick.current = false;
          event.stopPropagation();
        }
      },
      onPointerCancel: () => {
        touch.current = null;
      },
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        area.current = event.currentTarget;
        holdClick.current = false;

        touch.current =
          event.pointerType === 'touch' && event.isPrimary
            ? { moved: false, x: event.clientX, y: event.clientY }
            : null;

        // Sem o `mousedown` que o navegador gera do toque, a marca nao recebe o foco; o clique e a rolagem seguem.
        if (touch.current && (event.target as Element).closest(MARK)) {
          event.preventDefault();
        }
      },
      onPointerMove: (event: PointerEvent) => {
        if (touch.current && Math.hypot(event.clientX - touch.current.x, event.clientY - touch.current.y) > TAP_SLOP) {
          touch.current.moved = true;
        }
      },
      onPointerUp: (event: PointerEvent) => {
        const tap = touch.current;
        touch.current = null;

        if (!tap || tap.moved) {
          return;
        }

        const target = event.target as Element;
        const alreadyPinned = pinnedRef.current !== null && markOf(pinnedRef.current) === markOf(target);

        lastTap.current = Date.now();
        holdClick.current = !alreadyPinned && target.closest(MARK) !== null;
        pin(alreadyPinned ? pinnedRef.current : target, event.clientX, event.clientY);
      },
    },
  };
}
