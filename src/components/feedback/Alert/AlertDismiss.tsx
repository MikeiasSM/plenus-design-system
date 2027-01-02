import { useLayoutEffect, useRef, type RefObject } from 'react';
import { ButtonIcon } from '../../actions/ButtonIcon';
import { IconClose } from '../../icons';
import { FOCUSABLE } from '../../../hooks/useScrollFocusable';
import { armClickShield } from '../../../utils/press/clickShield';
import { isRepeatedClick } from '../../../utils/press/press';

interface AlertDismissProps {
  className: string;
  label: string;
  onDismiss: () => void;
  returnFocusRef?: RefObject<HTMLElement | null>;
}

/* Origem do foco que passa de um aviso fechado ao seguinte, que a recebe no `focusin`. */
let handedOrigin: HTMLElement | null = null;

export function AlertDismiss({ className, label, onDismiss, returnFocusRef }: AlertDismissProps) {
  const ref = useRef<HTMLButtonElement | HTMLAnchorElement>(null);
  const origin = useRef<HTMLElement | null>(null);
  const destination = useRef(returnFocusRef);

  useLayoutEffect(() => {
    destination.current = returnFocusRef;
  });

  useLayoutEffect(() => {
    const alert = ref.current?.closest<HTMLElement>('[data-alert-dismissible]');

    if (!alert) {
      return;
    }

    const root = alert.getRootNode() as Document | ShadowRoot;
    let windowLeft = false;

    const remember = (event: FocusEvent) => {
      const from = event.relatedTarget as HTMLElement | null;

      if (!alert.contains(from) && !(windowLeft && !from)) {
        origin.current = from ?? handedOrigin;
      }

      windowLeft = false;
    };
    // Na troca de janela ou de aba, o elemento que perde o foco continua como ativo.
    const leave = (event: FocusEvent) => {
      windowLeft = !event.relatedTarget && root.activeElement === event.target;
    };

    alert.addEventListener('focusin', remember);
    alert.addEventListener('focusout', leave);

    return () => {
      alert.removeEventListener('focusin', remember);
      alert.removeEventListener('focusout', leave);

      if (!alert.contains(root.activeElement)) {
        return;
      }

      const targets = focusTargets(alert, root);

      // Só depois do commit se sabe se o aviso saiu do documento; a limpeza também roda sem remoção.
      queueMicrotask(() => {
        const active = root.activeElement;

        if (alert.isConnected || (active && active !== alert.ownerDocument.body && active.isConnected)) {
          return;
        }

        blockHeldKey(alert.ownerDocument);
        handedOrigin = origin.current;
        focusFirst(root, targets(destination.current?.current, origin.current));
        handedOrigin = null;
      });
    };
  }, []);

  return (
    <ButtonIcon
      className={className}
      data-alert-close=""
      icon={<IconClose />}
      label={label}
      onClick={(event) => {
        if (isRepeatedClick(event)) {
          return;
        }

        // O segundo clique de um duplo não aciona o que sobe para o lugar do botão.
        if (event.detail > 0) {
          armClickShield();
        }

        onDismiss();
      }}
      ref={ref}
      size="sm"
      variant="ghost"
    />
  );
}

/* Os vizinhos são lidos antes da remoção: depois dela, o aviso já não tem posição no documento. */
function focusTargets(alert: HTMLElement, root: Document | ShadowRoot) {
  const dialog = alert.parentElement?.closest<HTMLElement>('[role="dialog"], [role="alertdialog"], dialog') ?? null;
  const follows = (element: Element) =>
    !alert.contains(element) && Boolean(alert.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_FOLLOWING);
  const nextClose = Array.from(alert.parentElement?.querySelectorAll<HTMLElement>('[data-alert-close]') ?? []).filter(
    follows,
  );
  const tabbable = Array.from((dialog ?? root).querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (element) => !alert.contains(element) && element.getAttribute('tabindex') !== '-1',
  );
  const after = tabbable.filter(follows);
  const before = tabbable.filter((element) => !follows(element)).reverse();

  return (chosen: HTMLElement | null | undefined, origin: HTMLElement | null) => {
    if (chosen && !chosen.matches(FOCUSABLE) && !chosen.hasAttribute('tabindex')) {
      chosen.tabIndex = -1;
    }

    return [chosen, ...nextClose, origin, ...after, ...before, dialog].filter(
      (element): element is HTMLElement => Boolean(element) && (!dialog || dialog.contains(element!)),
    );
  };
}

function focusFirst(root: Document | ShadowRoot, candidates: HTMLElement[]) {
  for (const element of candidates) {
    if (!isAvailable(element)) {
      continue;
    }

    element.focus();

    if (element.getRootNode() === root ? root.activeElement === element : element.matches(':focus')) {
      return;
    }
  }
}

/* A tecla que fechou o aviso, ainda segurada, não aciona quem recebeu o foco. */
function blockHeldKey(doc: Document) {
  const block = (event: KeyboardEvent) => {
    if (event.repeat) {
      event.preventDefault();
    } else {
      release();
    }
  };
  const release = () => {
    doc.removeEventListener('keydown', block, true);
    doc.removeEventListener('keyup', release, true);
    doc.removeEventListener('pointerdown', release, true);
  };

  doc.addEventListener('keydown', block, true);
  doc.addEventListener('keyup', release, true);
  doc.addEventListener('pointerdown', release, true);
}

function isAvailable(element: HTMLElement) {
  if (!element.isConnected || element.matches(':disabled') || element.closest('[inert], [hidden]')) {
    return false;
  }

  if (typeof element.checkVisibility === 'function') {
    return element.checkVisibility({ visibilityProperty: true });
  }

  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    const style = getComputedStyle(node);

    if (style.display === 'none' || style.visibility === 'hidden') {
      return false;
    }
  }

  return true;
}
