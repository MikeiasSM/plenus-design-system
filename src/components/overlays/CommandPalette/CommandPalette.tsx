import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
  type ElementType,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { useNarrowViewport } from '../../../hooks/useNarrowViewport';
import { useOpenState } from '../../../hooks/useOpenState';
import { isRepeatedClick } from '../../../utils/press/press';
import { thinScrollbar } from '../../../utils/scrollbar/scrollbar';
import { containsTerm, startsWithTerm } from '../../../utils/textSearch';
import { Button } from '../../actions/Button';
import { Kbd } from '../../data-display/Kbd';
import { useAnnouncement } from '../../data-display/List/useAnnouncement';
import { Spinner } from '../../feedback/Spinner';
import { IconChevronLeft, IconChevronRight, IconSearch } from '../../icons';
import { Dialog, type DialogSize } from '../Dialog';
import { toAriaKeyShortcuts } from '../Menu/keyShortcuts';
import { ariaShortcut, useShortcut } from './shortcut';
import styles from './CommandPalette.module.css';

export interface CommandItem {
  /** Valor curto à direita do texto; entra no nome da opção. Padrão: nenhum. */
  detail?: string;
  /** Item visível, que as setas pulam e que não pode ser escolhido. Padrão: `false`. */
  disabled?: boolean;
  /** Com ele, o item é um link: `<a role="option">`, ou o componente de link do `as` da paleta. Padrão: nenhum. */
  href?: string;
  /** Ícone decorativo antes do texto. Padrão: nenhum. */
  icon?: ReactNode;
  /** Com eles, o item abre uma página com outra lista, e o `onSelect` não é chamado. Padrão: nenhum. */
  items?: readonly (CommandItem | CommandGroup)[];
  /** Identidade do item. */
  key: string;
  /** Termos que também casam no filtro local, como sinônimos. Padrão: nenhum. */
  keywords?: readonly string[];
  /** Texto do item. */
  label: string;
  /** Propriedades do componente de link, para o roteador que não usa `href`; com elas, o item é um link. */
  linkProps?: Record<string, unknown>;
  /** Chamado depois de a paleta fechar e devolver o foco; com `closeOnSelect={false}`, na hora. Padrão: nenhum. */
  onSelect?: () => void;
  /** Atalho mostrado e anunciado, como `Mod+E`. A paleta não o registra. Padrão: nenhum. */
  shortcut?: string;
  /** `danger` para a ação que destrói. Padrão: nenhum. */
  tone?: 'danger';
}

export interface CommandGroup {
  /** Itens do grupo, na ordem em que aparecem. */
  items: readonly CommandItem[];
  /** Identidade do grupo. */
  key: string;
  /** Título visível, que também nomeia o grupo. Padrão: nenhum. */
  title?: string;
}

export interface CommandPaletteLabels {
  /** Botão que volta à lista anterior. Padrão: `Voltar`. */
  back: string;
  /** Botão da tela cheia. Padrão: `Fechar`. */
  close: string;
  /** A linha de espera, também anunciada. Padrão: `Carregando`. */
  loading: string;
  /** Complemento do nome do item que abre uma página. Padrão: `abre outra lista`. */
  opensList: string;
  /** Título do grupo de `recentItems`. Padrão: `Recentes`. */
  recent: string;
  /** A contagem anunciada. Padrão: `1 resultado` ou `N resultados`. */
  results: (count: number) => string;
}

export interface CommandPaletteProps extends Omit<
  ComponentPropsWithRef<'div'>,
  'aria-label' | 'children' | 'onSelect' | 'placeholder' | 'role' | 'title'
> {
  /** Componente de link da aplicação, para os itens com `href` ou `linkProps`. Padrão: `a`. */
  as?: ElementType;
  /** Fecha a paleta ao escolher; `false` a mantém aberta para escolhas em sequência. Padrão: `true`. */
  closeOnSelect?: boolean;
  /** Abertura inicial no modo não controlado. Padrão: `false`. */
  defaultOpen?: boolean;
  /** Texto sem itens para o termo. Padrão: `Nenhum resultado`. */
  emptyMessage?: string;
  /** Rodapé, como as dicas de tecla. Padrão: nenhum. */
  footer?: ReactNode;
  /** Abaixo desta largura de janela, em px, a paleta ocupa a tela, com botão Fechar; `0` desliga. Padrão: `640`. */
  fullScreenBelow?: number;
  /** Comandos, soltos ou em grupos, na ordem em que aparecem. */
  items: readonly (CommandItem | CommandGroup)[];
  /** Nome do diálogo e da lista. Padrão: `Paleta de comandos`. */
  label?: string;
  /** Textos da interface. O que não for informado fica em português. */
  labels?: Partial<CommandPaletteLabels>;
  /** Linha de espera no lugar das opções, só na primeira lista. Padrão: `false`. */
  loading?: boolean;
  /** Toda escolha, antes do `onSelect` do item, como para registrar o recente. Padrão: nenhum. */
  onItemSelect?: (item: CommandItem) => void;
  /** Avisa cada abertura e fechamento pedidos. Padrão: nenhum. */
  onOpenChange?: (open: boolean) => void;
  /**
   * Com ele, o filtro local da primeira lista desliga: o termo é avisado depois de `searchDelay`, e apagar avisa na
   * hora, com `''`. Nada é avisado ao abrir nem ao fechar. Padrão: nenhum.
   */
  onSearch?: (term: string) => void;
  /** Controla a abertura; sem ele, a paleta guarda o próprio estado. */
  open?: boolean;
  /** Texto e nome do campo. Padrão: `Buscar comando`. */
  placeholder?: string;
  /** Elemento que recebe o overlay, como no `Dialog`. Padrão: o do `PortalProvider` ou o `document.body`. */
  portalContainer?: HTMLElement | null;
  /** Grupo Recentes, mostrado só na primeira lista e sem termo. O produto monta e guarda. Padrão: nenhum. */
  recentItems?: readonly CommandItem[];
  /** Espera, em ms, depois da última tecla, antes do `onSearch`. Padrão: `250`. */
  searchDelay?: number;
  /** Atalho que abre e fecha, como `Mod+K` (Ctrl, ou ⌘ no macOS). Sem ele, nada é escutado. Padrão: nenhum. */
  shortcut?: string;
  /** O atalho vale dentro de campo de texto, só quando tem Ctrl, ⌘ ou Alt. Padrão: `true`. */
  shortcutInFields?: boolean;
  /** Largura do diálogo. Padrão: `md`. */
  size?: DialogSize;
}

type Entry = CommandItem | CommandGroup;

const PAGE_STEP = 8;
const LOADING_ANNOUNCEMENT_DELAY = 300;
const RESULT_ANNOUNCEMENT_DELAY = 150;

export function CommandPalette({
  className,
  defaultOpen,
  fullScreenBelow = 640,
  onOpenChange,
  open: controlledOpen,
  portalContainer,
  shortcut,
  shortcutInFields = true,
  size = 'md',
  // O que segue é do conteúdo; o resto são propriedades nativas, que vão ao diálogo.
  as,
  closeOnSelect = true,
  emptyMessage = 'Nenhum resultado',
  footer,
  items,
  label = 'Paleta de comandos',
  labels,
  loading = false,
  onItemSelect,
  onSearch,
  placeholder = 'Buscar comando',
  recentItems,
  searchDelay = 250,
  style,
  ...props
}: CommandPaletteProps) {
  const [open, setOpen] = useOpenState({ defaultOpen, onOpenChange, open: controlledOpen });
  const inputRef = useRef<HTMLInputElement>(null);
  const narrow = useNarrowViewport(fullScreenBelow);
  const fullScreen = fullScreenBelow > 0 && narrow;
  const keyboardHeight = useKeyboardHeight(open && fullScreen);

  useShortcut({ inFields: shortcutInFields, onPress: () => setOpen(!open), ownField: inputRef, shortcut });

  // O diálogo devolve o foco num quadro de animação, ao desmontar: o `onSelect` vai no quadro seguinte a esse.
  function selectAfterClose(item: CommandItem) {
    setOpen(false);
    setTimeout(() => requestAnimationFrame(() => item.onSelect?.()));
  }

  function select(item: CommandItem) {
    onItemSelect?.(item);

    if (closeOnSelect) {
      selectAfterClose(item);
    } else {
      item.onSelect?.();
    }
  }

  // O link só sai da página depois do clique: fechar na hora o tiraria do documento antes.
  function selectLink(item: CommandItem) {
    onItemSelect?.(item);

    if (closeOnSelect) {
      setTimeout(() => selectAfterClose(item));
    } else {
      item.onSelect?.();
    }
  }

  return (
    <Dialog
      {...props}
      aria-label={label}
      className={[styles.palette, fullScreen && styles.full, className].filter(Boolean).join(' ')}
      flush
      onOpenChange={setOpen}
      open={open}
      placement="top"
      portalContainer={portalContainer}
      size={size}
      style={keyboardHeight === null ? style : { ...style, height: keyboardHeight }}
    >
      <Content
        emptyMessage={emptyMessage}
        footer={footer}
        fullScreen={fullScreen}
        height={keyboardHeight}
        inputRef={inputRef}
        items={items}
        label={label}
        linkAs={as ?? 'a'}
        loading={loading}
        onClose={() => setOpen(false)}
        onSearch={onSearch}
        onSelect={select}
        onSelectLink={selectLink}
        placeholder={placeholder}
        recentItems={recentItems}
        searchDelay={searchDelay}
        texts={{
          back: 'Voltar',
          close: 'Fechar',
          loading: 'Carregando',
          opensList: 'abre outra lista',
          recent: 'Recentes',
          results: (count) => (count === 1 ? '1 resultado' : `${count} resultados`),
          ...labels,
        }}
      />
    </Dialog>
  );
}

/** A altura que sobra com o teclado virtual aberto, que o `dvh` não desconta; `null` sem ele. */
function useKeyboardHeight(enabled: boolean) {
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => {
    const viewport = window.visualViewport;

    if (!enabled || !viewport) {
      return;
    }

    const read = () =>
      setHeight(viewport.scale === 1 && viewport.height < window.innerHeight - 1 ? viewport.height : null);

    read();
    viewport.addEventListener('resize', read);

    return () => {
      viewport.removeEventListener('resize', read);
      setHeight(null);
    };
  }, [enabled]);

  return height;
}

interface ContentProps {
  emptyMessage: string;
  footer: ReactNode;
  fullScreen: boolean;
  height: number | null;
  inputRef: RefObject<HTMLInputElement | null>;
  items: readonly Entry[];
  label: string;
  linkAs: ElementType;
  loading: boolean;
  onClose: () => void;
  onSearch: ((term: string) => void) | undefined;
  onSelect: (item: CommandItem) => void;
  onSelectLink: (item: CommandItem) => void;
  placeholder: string;
  recentItems: readonly CommandItem[] | undefined;
  searchDelay: number;
  texts: CommandPaletteLabels;
}

interface Block {
  id: string;
  items: CommandItem[];
  recent?: boolean;
  title?: string;
}

function isGroup(entry: Entry): entry is CommandGroup {
  return !('label' in entry);
}

function flatten(entries: readonly Entry[]) {
  return entries.flatMap((entry) => (isGroup(entry) ? entry.items : [entry]));
}

// A página aberta é lida de `items` pela chave, para acompanhar o que o produto atualizar.
function resolvePages(
  stack: readonly string[],
  items: readonly Entry[],
  recentItems: readonly CommandItem[] | undefined,
) {
  const pages: CommandItem[] = [];
  let level = items;

  for (const key of stack) {
    const isPage = (item: CommandItem) => item.key === key && item.items !== undefined;
    const found = flatten(level).find(isPage) ?? (pages.length === 0 ? recentItems?.find(isPage) : undefined);

    if (!found?.items) {
      break;
    }

    pages.push(found);
    level = found.items;
  }

  return { level, pages };
}

/** Os itens soltos seguidos formam um bloco sem título, no lugar em que foram declarados. */
function toBlocks(entries: readonly Entry[], matches: (item: CommandItem) => boolean) {
  const blocks: Block[] = [];
  let loose: Block | null = null;

  entries.forEach((entry, index) => {
    if (isGroup(entry)) {
      loose = null;
      blocks.push({ id: `group-${entry.key}`, items: entry.items.filter(matches), title: entry.title });
    } else if (matches(entry)) {
      if (!loose) {
        loose = { id: `loose-${index}`, items: [] };
        blocks.push(loose);
      }
      loose.items.push(entry);
    }
  });

  return blocks.filter((block) => block.items.length > 0);
}

/** O Safari manda a tecla que confirma a composição com `isComposing` falso e o código 229. */
function isComposing({ nativeEvent }: KeyboardEvent) {
  return nativeEvent.isComposing || nativeEvent.keyCode === 229;
}

function highlight(label: string, term: string) {
  if (!term) {
    return label;
  }

  const text = label.normalize('NFC');
  const search = term.normalize('NFC');

  for (let start = 0; start + search.length <= text.length; start += 1) {
    if (startsWithTerm(text.slice(start), search)) {
      return (
        <>
          {text.slice(0, start)}
          <mark className={styles.mark}>{text.slice(start, start + search.length)}</mark>
          {text.slice(start + search.length)}
        </>
      );
    }
  }

  return label;
}

function Content({
  emptyMessage,
  footer,
  fullScreen,
  height,
  inputRef,
  items,
  label,
  linkAs: Link,
  loading,
  onClose,
  onSearch,
  onSelect,
  onSelectLink,
  placeholder,
  recentItems,
  searchDelay,
  texts,
}: ContentProps) {
  const baseId = `command-${useId()}`;
  const listRef = useRef<HTMLDivElement>(null);
  const [term, setTerm] = useState('');
  const [stack, setStack] = useState<readonly string[]>([]);
  const [active, setActive] = useState<{ id: string; key: string } | null>(null);
  const [waiting, setWaiting] = useState(false);
  const searchTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const sentTerm = useRef('');
  const previousDepth = useRef(0);
  // A lista que rola sob o ponteiro parado não pode tomar a opção ativa: só vale o ponteiro que mudou de posição.
  const pointer = useRef<string | null>(null);
  // Só o teclado, o termo e a página trazem a opção ativa à vista; quem rolou a lista fica onde está.
  const follow = useRef(true);
  const followedKey = useRef<string>(undefined);
  const search = useRef(onSearch);
  const announcement = useAnnouncement();

  const { level, pages } = resolvePages(stack, items, recentItems);
  const depth = pages.length;
  const page = pages[depth - 1];

  if (depth < stack.length) {
    setStack(stack.slice(0, depth));
    setTerm('');
    setActive(null);
  }

  const query = term.trim();
  const remote = onSearch !== undefined && depth === 0;
  const busy = depth === 0 && (loading || waiting);
  const matches = (item: CommandItem) =>
    remote || [item.label, ...(item.keywords ?? [])].some((text) => containsTerm(text, query));
  const blocks = toBlocks(level, matches);

  // Com a busca do produto, um espaço já é um termo avisado, e os recentes não se misturam ao resultado.
  if (!(remote ? term : query) && depth === 0 && recentItems?.length) {
    blocks.unshift({ id: 'recent', items: [...recentItems], recent: true, title: texts.recent });
  }

  const options = busy
    ? []
    : blocks.flatMap((block) => {
        // Grupos de origens diferentes podem repetir a chave, e cada opção precisa do próprio `id`.
        const seen = new Map<string, number>();

        return block.items.map((item) => {
          const repeat = seen.get(item.key) ?? 0;
          seen.set(item.key, repeat + 1);

          return { id: [baseId, block.id, item.key, repeat].map(encodeURIComponent).join(':'), item };
        });
      });
  const enabled = options.filter((option) => !option.item.disabled);
  const current =
    enabled.find((option) => option.id === active?.id) ??
    enabled.find((option) => option.item.key === active?.key) ??
    enabled[0];

  // Guardada a opção em uso, a mudança de `items` a mantém na mesma chave.
  if (current && current.id !== active?.id) {
    setActive({ id: current.id, key: current.item.key });
  }

  useEffect(() => {
    search.current = onSearch;
  });

  useEffect(() => () => clearTimeout(searchTimer.current), []);

  // De volta à primeira lista, o produto ainda tem o resultado do termo avisado antes.
  useEffect(() => {
    if (depth === 0 && previousDepth.current > 0 && sentTerm.current) {
      sentTerm.current = '';
      search.current?.('');
    }
    previousDepth.current = depth;
  }, [depth]);

  useLayoutEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = 0;
    }
  }, [term, depth]);

  const signature = options.map((option) => option.id).join(' ');

  useLayoutEffect(() => {
    // A lista que sumiu, como na espera, volta do topo.
    if (!current) {
      follow.current = true;
    } else if (follow.current || followedKey.current !== current.item.key) {
      reveal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id, signature]);

  // O teclado virtual encolhe a lista por cima da opção ativa.
  useLayoutEffect(() => {
    if (height !== null) {
      reveal();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [height]);

  function reveal() {
    const list = listRef.current;
    const node = current && findOption(current.id);

    if (!list || !node) {
      return;
    }

    follow.current = false;
    followedKey.current = current.item.key;

    if (current === enabled[0] && node.offsetTop + node.offsetHeight <= list.clientHeight) {
      list.scrollTop = 0;
      return;
    }

    const box = list.getBoundingClientRect();
    // No primeiro item de um bloco, o título dele aparece junto.
    const head = node.previousElementSibling?.getAttribute('role') === 'presentation' ? node.parentElement! : node;
    const top = head.getBoundingClientRect().top;
    const bottom = node.getBoundingClientRect().bottom;

    if (top < box.top) {
      list.scrollTop -= box.top - top;
    } else if (bottom > box.bottom) {
      list.scrollTop += bottom - box.bottom;
    }
  }

  const count = options.length;

  useEffect(() => {
    if (busy) {
      announcement.announce(texts.loading, LOADING_ANNOUNCEMENT_DELAY);
    } else {
      announcement.announce(count ? texts.results(count) : emptyMessage, RESULT_ANNOUNCEMENT_DELAY);
    }
    // Os textos mudam de identidade a cada renderização.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [busy, count, term, depth]);

  function findOption(id: string) {
    const nodes = listRef.current?.querySelectorAll<HTMLElement>('[role="option"]') ?? [];

    return Array.from(nodes).find((node) => node.id === id);
  }

  function changeTerm(value: string) {
    setTerm(value);
    setActive(null);
    follow.current = true;

    if (!onSearch || depth > 0) {
      return;
    }

    clearTimeout(searchTimer.current);

    if (!value) {
      setWaiting(false);
      sentTerm.current = '';
      onSearch('');
      return;
    }

    setWaiting(true);
    searchTimer.current = setTimeout(() => {
      // No mesmo lote que o `loading` do produto, para o resultado antigo não aparecer entre os dois.
      setWaiting(false);
      sentTerm.current = value;
      search.current?.(value);
    }, searchDelay);
  }

  function showPage(next: readonly string[]) {
    clearTimeout(searchTimer.current);
    setWaiting(false);
    setStack(next);
    setTerm('');
    setActive(null);
    follow.current = true;
    inputRef.current?.focus();
  }

  function goBack() {
    showPage(stack.slice(0, -1));
  }

  function choose(item: CommandItem, id: string) {
    if (item.disabled) {
      return;
    }

    if (item.items) {
      showPage([...stack, item.key]);
    } else {
      activate(item, id);
      onSelect(item);
    }
  }

  function move(index: number) {
    const option = enabled[Math.max(0, Math.min(enabled.length - 1, index))];

    if (option && option === current) {
      reveal();
    } else if (option) {
      follow.current = true;
      setActive({ id: option.id, key: option.item.key });
    }
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (isComposing(event) || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const index = current ? enabled.indexOf(current) : -1;
    const steps: Record<string, number> = { ArrowDown: 1, ArrowUp: -1, PageDown: PAGE_STEP, PageUp: -PAGE_STEP };
    const step = steps[event.key];

    if (step !== undefined) {
      event.preventDefault();
      move(index + step);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (current && !event.repeat) {
        findOption(current.id)?.click();
      }
    } else if (event.key === 'Backspace' && !term && depth > 0) {
      event.preventDefault();
      if (!event.repeat) {
        goBack();
      }
    }
  }

  // Numa página, o Esc volta em vez de fechar: a tecla para aqui, antes de chegar ao diálogo.
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Escape') {
      return;
    }

    if (isComposing(event)) {
      event.stopPropagation();
    } else if (depth > 0) {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) {
        goBack();
      }
    }
  }

  /** Ativa a opção sem rolar a lista: ela já está sob o ponteiro. */
  function activate(item: CommandItem, id: string) {
    follow.current = false;
    followedKey.current = item.key;
    setActive({ id, key: item.key });
  }

  function renderOption(item: CommandItem, id: string) {
    const isLink = (item.href !== undefined || item.linkProps !== undefined) && !item.items && !item.disabled;
    const common = {
      'aria-disabled': item.disabled || undefined,
      'aria-keyshortcuts': item.shortcut ? ariaShortcut(item.shortcut) : undefined,
      'aria-label': [item.label, item.detail, item.items && texts.opensList].filter(Boolean).join(', '),
      'aria-selected': current?.id === id,
      className: [styles.item, item.tone === 'danger' && styles.danger].filter(Boolean).join(' '),
      id,
      onMouseDown: (event: MouseEvent) => event.preventDefault(),
      onMouseMove: (event: MouseEvent) => {
        const position = `${event.clientX},${event.clientY}`;

        if (pointer.current !== null && pointer.current !== position && !item.disabled) {
          activate(item, id);
        }
        pointer.current = position;
      },
      role: 'option',
    };
    const content = (
      <>
        {item.icon && (
          <span aria-hidden="true" className={styles.icon}>
            {item.icon}
          </span>
        )}
        <span className={styles.text}>{highlight(item.label, query)}</span>
        {item.detail && <span className={styles.detail}>{item.detail}</span>}
        {item.shortcut && (
          <span aria-hidden="true" className={styles.shortcut}>
            {toAriaKeyShortcuts(item.shortcut)
              .split(' ')
              .map((combination) => (
                <Kbd key={combination} keys={combination.split('+')} platform="auto" />
              ))}
          </span>
        )}
        {item.items && <IconChevronRight aria-hidden="true" className={styles.arrow} />}
      </>
    );

    if (isLink) {
      return (
        <Link
          {...item.linkProps}
          {...common}
          {...(item.href !== undefined && { href: item.href })}
          key={id}
          onClick={(event: MouseEvent) => {
            (item.linkProps?.onClick as ((event: MouseEvent) => void) | undefined)?.(event);

            // Com modificador, o navegador abre em outra aba ou janela, e a paleta fica como está.
            if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
              return;
            }

            if (isRepeatedClick(event)) {
              event.preventDefault();
              return;
            }

            activate(item, id);
            onSelectLink(item);
          }}
          tabIndex={-1}
        >
          {content}
        </Link>
      );
    }

    return (
      // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- o foco fica no campo, que atende o teclado (combobox do APG)
      <div {...common} key={id} onClick={(event) => !isRepeatedClick(event) && choose(item, id)}>
        {content}
      </div>
    );
  }

  // O título de um grupo, a espera e a barra de rolagem não tiram o foco do campo, que é quem atende o teclado.
  function keepFocus(event: MouseEvent<HTMLDivElement>) {
    if (!(event.target as Element).closest('input, button, a, select, textarea, [tabindex="0"]')) {
      event.preventDefault();
    }
  }

  const listId = `${baseId}-list`;
  let optionIndex = 0;

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- só intercepta o Esc dos controles de dentro
    <div className={styles.content} onKeyDown={handleKeyDown} onMouseDown={keepFocus}>
      <div className={styles.search}>
        {page ? (
          <button
            aria-label={`${page.label}, ${texts.back}`}
            className={styles.back}
            onClick={goBack}
            onMouseDown={(event) => event.preventDefault()}
            type="button"
          >
            <IconChevronLeft aria-hidden="true" />
            <span>{page.label}</span>
          </button>
        ) : (
          <IconSearch aria-hidden="true" className={styles.lens} />
        )}
        <input
          aria-activedescendant={current?.id}
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded="true"
          aria-label={page ? `${page.label}: ${placeholder}` : placeholder}
          autoComplete="off"
          autoCorrect="off"
          // eslint-disable-next-line jsx-a11y/no-autofocus -- foco inicial do diálogo modal (APG)
          autoFocus
          className={styles.input}
          enterKeyHint="go"
          onChange={(event) => changeTerm(event.target.value)}
          onKeyDown={handleInputKeyDown}
          placeholder={placeholder}
          ref={inputRef}
          role="combobox"
          spellCheck={false}
          type="text"
          value={term}
        />
        {fullScreen && (
          <Button onClick={onClose} size="sm" type="button" variant="ghost">
            {texts.close}
          </Button>
        )}
      </div>
      <div
        aria-busy={busy || undefined}
        aria-label={label}
        className={[styles.list, thinScrollbar].join(' ')}
        id={listId}
        ref={listRef}
        role="listbox"
        tabIndex={-1}
      >
        {!busy &&
          blocks.map((block, index) => {
            const titleId = `${baseId}-title-${index}`;

            return (
              <div
                aria-labelledby={block.title ? titleId : undefined}
                className={styles.group}
                key={block.id}
                role={block.title ? 'group' : undefined}
              >
                {block.title && (
                  <div className={styles.title} id={titleId} role="presentation">
                    {block.title}
                  </div>
                )}
                {block.items.map((item) => renderOption(item, options[optionIndex++]!.id))}
              </div>
            );
          })}
      </div>
      {busy && (
        <div className={styles.state}>
          <Spinner size="sm" />
          <span>{texts.loading}</span>
        </div>
      )}
      {!busy && options.length === 0 && <div className={styles.state}>{emptyMessage}</div>}
      {footer && <div className={styles.footer}>{footer}</div>}
      <span className={styles.status} role="status">
        {announcement.message}
      </span>
    </div>
  );
}
