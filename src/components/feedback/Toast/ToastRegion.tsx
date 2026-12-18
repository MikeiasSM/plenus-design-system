import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentPropsWithRef,
  type FocusEvent,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { Button } from '../../actions/Button';
import { useFocusNeighborOnRemove } from '../../../hooks/useFocusNeighborOnRemove';
import {
  IconCheckCircle,
  IconClose,
  IconExclamationCircle,
  IconExclamationTriangle,
  IconInfoCircle,
} from '../../icons';
import { Spinner } from '../Spinner';
import { useChosenPortalContainer } from '../../overlays/Portal/PortalContext';
import { useToastStore } from './ToastProvider';
import { MAX_TOAST_ACTIONS, type ToastEntry, type ToastStore } from './toastStore';
import { blockRepeatedPress, isRepeatedClick } from '../../../utils/press/press';
import styles from './Toast.module.css';

const VISIBLE_LIMIT = 3;
const DEFAULT_DURATION = 6000;

const TONE_ICONS = {
  danger: IconExclamationCircle,
  info: IconInfoCircle,
  success: IconCheckCircle,
  warning: IconExclamationTriangle,
};

export interface ToastRegionProps extends ComponentPropsWithRef<'div'> {
  /** Elemento que recebe o canto de avisos. Sem ele vale o `PortalProvider` mais proximo; sem este, o canto fica onde foi montado. */
  portalContainer?: HTMLElement | null;
}

/** Canto onde os avisos aparecem: os de `showToast`, ou os do `ToastProvider` mais proximo. Montado uma vez na arvore. */
export function ToastRegion({ className, onFocus, portalContainer, ...props }: ToastRegionProps) {
  const returnTo = useRef<HTMLElement | null>(null);
  const store = useToastStore();
  const container = useChosenPortalContainer(portalContainer);
  const toasts = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getServerSnapshot);
  const region = (
    <div
      {...props}
      className={[styles.region, className].filter(Boolean).join(' ')}
      // Camada de cima: com um Dialog aberto, o canto continua visível ao leitor de tela, recebe o foco e o clique
      // nele não conta como fora do Dialog.
      data-react-aria-top-layer="true"
      onFocus={(event) => {
        onFocus?.(event);

        if (!event.currentTarget.contains(event.relatedTarget)) {
          returnTo.current = event.relatedTarget instanceof HTMLElement ? event.relatedTarget : null;
        }
      }}
    >
      {toasts.slice(-VISIBLE_LIMIT).map((toast) => (
        <Toast key={toast.id} returnTo={returnTo} store={store} toast={toast} />
      ))}
    </div>
  );

  return container ? createPortal(region, container) : region;
}

function Toast({
  returnTo,
  store,
  toast,
}: {
  returnTo: RefObject<HTMLElement | null>;
  store: ToastStore;
  toast: ToastEntry;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { description, id, loading = false, title, tone = 'info' } = toast;
  const actions = loading ? [] : (toast.actions ?? (toast.action ? [toast.action] : [])).slice(0, MAX_TOAST_ACTIONS);
  const duration = loading
    ? null
    : toast.duration === undefined
      ? tone === 'danger'
        ? null
        : DEFAULT_DURATION
      : toast.duration;
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const ToneIcon = TONE_ICONS[tone];

  useFocusNeighborOnRemove(
    ref,
    () => {
      const target = returnTo.current;

      return target?.isConnected && !target.matches(':disabled') && !ref.current?.parentElement?.contains(target)
        ? target
        : null;
    },
    false,
  );

  // Quem esta lendo ou operando o aviso nao o perde: ponteiro ou foco dentro param o tempo, que recomeca ao sair.
  useEffect(() => {
    if (duration === null || hovered || focused) {
      return;
    }

    const timer = setTimeout(() => store.dismiss(id), duration);
    return () => clearTimeout(timer);
  }, [duration, focused, hovered, id, store]);

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setFocused(false);
    }
  }

  return (
    <div
      aria-busy={loading || undefined}
      className={[styles.toast, loading ? styles.loading : styles[tone]].join(' ')}
      ref={ref}
      onBlur={handleBlur}
      onFocus={() => setFocused(true)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/*
        A regiao viva fica por dentro, sem o botao de fechar: na troca do carregando para o resultado, ela entra de novo
        ja com o texto final, e e isso que se anuncia. O carregando nao se anuncia, e o foco no fechar nao se perde.
      */}
      <div
        className={styles.live}
        key={loading ? 'loading' : 'done'}
        role={loading ? undefined : tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
      >
        {loading ? <Spinner className={styles.icon} size="md" /> : <ToneIcon className={styles.icon} />}
        <div className={styles.content}>
          <strong className={styles.title}>{title}</strong>
          {description && <p className={styles.description}>{description}</p>}
          {actions.length > 0 && (
            <div className={styles.actions}>
              {actions.map((action, index) => (
                <Button
                  data-removes=""
                  key={index}
                  onClick={(event) => {
                    if (isRepeatedClick(event)) {
                      return;
                    }
                    action.onClick();
                    store.dismiss(id);
                  }}
                  size="sm"
                  variant="secondary"
                >
                  {action.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      </div>
      <button
        aria-label="Fechar aviso"
        data-removes=""
        className={styles.close}
        onClick={(event) => !isRepeatedClick(event) && store.dismiss(id)}
        onKeyDown={blockRepeatedPress}
        type="button"
      >
        <IconClose />
      </button>
    </div>
  );
}
