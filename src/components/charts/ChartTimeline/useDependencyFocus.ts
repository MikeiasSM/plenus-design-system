import { useEffect, useMemo, useState, type RefObject } from 'react';
import type { ChartTimelineDependencyHighlight } from './ChartTimeline';
import { dependencyPath, type DependencyTarget, type ResolvedDependency } from './timelineDependencies';

interface DependencyFocusOptions {
  /** O item continua à vista; o percurso fixado nele solta quando deixa de estar. */
  available: (key: string) => boolean;
  dependencies: readonly ResolvedDependency[];
  figureRef: RefObject<HTMLElement | null>;
  /** Item com o foco do teclado ou do clique. */
  focusedId: string | undefined;
  focused: DependencyTarget | undefined;
  highlight: ChartTimelineDependencyHighlight;
  hovered: DependencyTarget | undefined;
}

/** A seta fixada é guardada pelas pontas: a posição na lista muda quando o produto a refaz. */
type Pinned = { kind: 'node'; key: string } | { kind: 'dependency'; key: string };

const dependencyKey = ({ from, to, type }: ResolvedDependency) => JSON.stringify([from.key, to.key, type]);

export function useDependencyFocus({
  available,
  dependencies,
  figureRef,
  focused,
  focusedId,
  highlight,
  hovered,
}: DependencyFocusOptions) {
  const [pinned, setPinned] = useState<Pinned | null>(null);
  const [releasedFocus, setReleasedFocus] = useState<string | null>(null);
  const pinnable = highlight !== 'none' && dependencies.length > 0;

  const linksOf = (target: Pinned) =>
    dependencies.filter((dependency) =>
      target.kind === 'node'
        ? dependency.from.key === target.key || dependency.to.key === target.key
        : dependencyKey(dependency) === target.key,
    );
  const pinnedLinks = pinnable && pinned ? linksOf(pinned) : [];
  const inView =
    pinned?.kind === 'node'
      ? available(pinned.key)
      : pinnedLinks.every(({ from, to }) => available(from.key) && available(to.key));
  const held = pinnedLinks.length > 0 && inView ? pinned : null;

  if (pinned && !held) {
    setPinned(null);
  }

  if (releasedFocus !== null && releasedFocus !== focusedId) {
    setReleasedFocus(null);
  }

  const focusReleased = releasedFocus !== null && releasedFocus === focusedId;
  const heldTarget: DependencyTarget | undefined =
    held?.kind === 'node' ? held : held ? { id: pinnedLinks[0].id, kind: 'dependency' } : undefined;
  const target = heldTarget ?? hovered ?? (focusReleased ? undefined : focused);
  const targetKind = target?.kind;
  const targetId = target?.kind === 'node' ? target.key : target?.id;
  const path = useMemo(
    () =>
      dependencyPath(
        dependencies,
        targetKind === undefined
          ? undefined
          : targetKind === 'node'
            ? { key: targetId as string, kind: 'node' }
            : { id: targetId as number, kind: 'dependency' },
        highlight,
      ),
    [dependencies, highlight, targetId, targetKind],
  );
  const holding = held !== null;

  // O foco fica no item do clique: sem isto, soltar o percurso o deixaria realçado pelo foco.
  const release = () => {
    setPinned(null);

    if (holding) {
      setReleasedFocus(focusedId ?? null);
    }
  };

  useEffect(() => {
    if (!holding) {
      return;
    }

    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) {
        event.preventDefault();
        event.stopPropagation();
        setPinned(null);
        setReleasedFocus(focusedId ?? null);
      }
    };
    // Na captura, antes da gaveta ou do diálogo em volta, que fechariam com a mesma tecla.
    const inFigure = (event: KeyboardEvent) => {
      if (figureRef.current?.contains(event.target as Node)) {
        onEscape(event);
      }
    };
    const onPage = (event: KeyboardEvent) => {
      if (event.target === document.body) {
        onEscape(event);
      }
    };

    document.addEventListener('keydown', inFigure, true);
    document.addEventListener('keydown', onPage);

    return () => {
      document.removeEventListener('keydown', inFigure, true);
      document.removeEventListener('keydown', onPage);
    };
  }, [figureRef, focusedId, holding]);

  return {
    active: path.dependencies.size > 0,
    focusReleased,
    path,
    pinned: held,
    release,
    toggle: (next: DependencyTarget | undefined) => {
      if (!pinnable) {
        return;
      }

      const found = next?.kind === 'dependency' ? dependencies.find(({ id }) => id === next.id) : undefined;
      const wanted: Pinned | undefined =
        next?.kind === 'node' ? next : found && { key: dependencyKey(found), kind: 'dependency' };

      if (wanted && linksOf(wanted).length > 0 && !(held && held.kind === wanted.kind && held.key === wanted.key)) {
        setPinned(wanted);
        setReleasedFocus(null);
      } else {
        release();
      }
    },
  };
}
