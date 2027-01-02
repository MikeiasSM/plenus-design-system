import {
  Children,
  createContext,
  Fragment,
  isValidElement,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type ElementType,
  type ReactNode,
} from 'react';
import { useHiddenUntilFound } from '../../../hooks/useHiddenUntilFound';
import { IconChevronDown, IconChevronRight } from '../../icons';
import { blockRepeatedPress } from '../../../utils/press/press';
import styles from './LinkList.module.css';

export type LinkListLayout = 'list' | 'grid';
export type LinkListTone = 'neutral' | 'danger';

export interface LinkListProps extends ComponentPropsWithRef<'ul'> {
  /** Componente de link da aplicação, para todos os itens. */
  as?: ElementType;
  /** `list`, o padrão: linhas com divisória e seta. `grid`: células numa grade que se ajusta à largura. */
  layout?: LinkListLayout;
}

export interface LinkListItemProps extends Omit<ComponentPropsWithRef<'a'>, 'title' | 'children'> {
  /** Explicação abaixo do título. */
  description?: ReactNode;
  href?: string;
  icon?: ReactNode;
  /** Propriedades entregues ao componente de link, para o roteador que não usa `href`. */
  linkProps?: Record<string, unknown>;
  title: string;
  /** `danger` marca o item que pede atenção. */
  tone?: LinkListTone;
  /** Complemento ao fim da linha, como uma contagem. */
  trailing?: ReactNode;
}

export interface LinkListGroupProps extends Omit<ComponentPropsWithRef<'li'>, 'title'> {
  /** Nome do grupo e da lista aninhada. */
  title: string;
  /** Torna o cabeçalho um botão que mostra e esconde a lista. Padrão: `false`, sempre aberta. */
  collapsible?: boolean;
  /** Ícone decorativo no ladrilho do cabeçalho. Padrão: nenhum. */
  icon?: ReactNode;
  /** Linha de apoio acima do título; entra no nome do botão. Padrão: nenhuma. */
  overline?: ReactNode;
  /** Conteúdo não interativo ao fim do cabeçalho, como uma contagem; o texto entra no nome. Padrão: nenhum. */
  trailing?: ReactNode;
  /** Aberto, no modo controlado. Sem efeito sem `collapsible`. Padrão: não controlado. */
  expanded?: boolean;
  /**
   * Aberto no início, no modo não controlado. Padrão: `false`. O grupo com item `aria-current` entre os filhos
   * diretos (também em fragmentos e arrays) nasce aberto e abre quando o item atual passa a ser dele. Itens dentro de
   * componentes do produto, ou com o atributo posto só pelo roteador ao desenhar o link, não são vistos.
   */
  defaultExpanded?: boolean;
  /** Avisa a abertura e o fechamento pedidos pela pessoa, inclusive pela busca da página. Padrão: nenhum. */
  onExpandedChange?: (expanded: boolean) => void;
  /** Nível do título que envolve o cabeçalho. Padrão: sem título. */
  headingLevel?: 2 | 3 | 4 | 5 | 6;
}

interface LinkListContextValue {
  as: ElementType;
  layout: LinkListLayout;
}

const LinkListContext = createContext<LinkListContextValue>({ as: 'a', layout: 'list' });

function LinkListRoot({ as = 'a', className, layout = 'list', ...props }: LinkListProps) {
  return (
    <LinkListContext value={{ as, layout }}>
      <ul {...props} className={[styles.root, className].filter(Boolean).join(' ')} data-layout={layout} />
    </LinkListContext>
  );
}

function LinkListItem({
  className,
  description,
  href,
  icon,
  linkProps,
  title,
  tone = 'neutral',
  trailing,
  ...props
}: LinkListItemProps) {
  const { as: Link, layout } = useContext(LinkListContext);

  return (
    <li className={styles.item}>
      <Link
        {...props}
        {...linkProps}
        className={[styles.link, className].filter(Boolean).join(' ')}
        data-tone={tone}
        href={href}
      >
        {icon && (
          <span className={styles.icon} aria-hidden="true">
            {icon}
          </span>
        )}
        <span className={styles.text}>
          <span className={styles.title}>{title}</span>
          {description && <span className={styles.description}>{description}</span>}
        </span>
        {trailing != null && <span className={styles.trailing}>{trailing}</span>}
        {layout === 'list' && <IconChevronRight aria-hidden="true" className={styles.chevron} size={16} />}
      </Link>
    </li>
  );
}

/** Identifica o item atual entre os filhos diretos, também dentro de fragmentos e arrays. */
function findCurrent(children: ReactNode): string | null {
  for (const child of Children.toArray(children)) {
    if (!isValidElement<Partial<LinkListItemProps> & { children?: ReactNode }>(child)) {
      continue;
    }

    if (child.type === Fragment) {
      const found = findCurrent(child.props.children);

      if (found !== null) {
        return found;
      }

      continue;
    }

    const current: unknown = child.props.linkProps?.['aria-current'] ?? child.props['aria-current'];

    if (current != null && current !== false && current !== 'false' && current !== '') {
      const identity = [child.props.href, child.props.linkProps?.to, child.key, child.props.title];

      return String(identity.find((value) => typeof value === 'string') ?? '');
    }
  }

  return null;
}

function LinkListGroup({
  children,
  className,
  collapsible = false,
  defaultExpanded = false,
  expanded,
  headingLevel,
  icon,
  onExpandedChange,
  overline,
  title,
  trailing,
  ...props
}: LinkListGroupProps) {
  const { as, layout } = useContext(LinkListContext);
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const panelId = `${baseId}-panel`;
  const current = findCurrent(children);
  const [inner, setInner] = useState(defaultExpanded || current !== null);
  const [seen, setSeen] = useState(current);

  // Ajuste durante o desenho: só a troca do item atual abre o grupo, e o que a pessoa fechou continua fechado.
  if (seen !== current) {
    setSeen(current);

    if (current !== null && expanded === undefined) {
      setInner(true);
    }
  }

  const open = !collapsible || (expanded ?? inner);
  const panel = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  const change = useCallback(
    (next: boolean) => {
      if (expanded === undefined) {
        setInner(next);
      }

      onExpandedChange?.(next);
    },
    [expanded, onExpandedChange],
  );
  const find = useCallback(() => change(true), [change]);
  useHiddenUntilFound(panel, open, find);

  // O grupo fechado por fora com o foco dentro o devolve ao cabeçalho, e não ao `body`.
  useLayoutEffect(() => {
    const node = panel.current;
    const active = node && (node.getRootNode() as Document | ShadowRoot).activeElement;

    if (!open && node && active && node.contains(active)) {
      trigger.current?.focus();
    }
  }, [open]);

  const content = (
    <>
      {icon && (
        <span className={styles.icon} aria-hidden="true">
          {icon}
        </span>
      )}
      <span className={styles.text}>
        {overline && (
          <>
            <span className={styles.overline}>{overline}</span>{' '}
          </>
        )}
        <span className={styles.title} id={titleId}>
          {title}
        </span>
      </span>
      {trailing != null && (
        <>
          {' '}
          <span className={[styles.trailing, styles.groupTrailing].join(' ')}>{trailing}</span>
        </>
      )}
    </>
  );
  const header = collapsible ? (
    <button
      aria-controls={panelId}
      aria-expanded={open}
      className={styles.trigger}
      onClick={() => change(!open)}
      onKeyDown={blockRepeatedPress}
      ref={trigger}
      type="button"
    >
      {content}
      <IconChevronDown aria-hidden="true" className={styles.caret} size={16} />
    </button>
  ) : (
    <span className={styles.trigger}>{content}</span>
  );
  const Heading = headingLevel ? (`h${headingLevel}` as const) : undefined;

  return (
    <li {...props} className={[styles.item, styles.group, className].filter(Boolean).join(' ')}>
      {Heading ? <Heading className={styles.heading}>{header}</Heading> : header}
      <div className={styles.panel} hidden={!open} id={panelId} ref={panel}>
        <LinkListRoot aria-labelledby={titleId} as={as} layout={layout}>
          {children}
        </LinkListRoot>
      </div>
    </li>
  );
}

export const LinkList = Object.assign(LinkListRoot, { Group: LinkListGroup, Item: LinkListItem });
