import { useEffect, useRef, type RefObject } from 'react';
import { detectMac } from '../../data-display/Kbd/keys';
import { toAriaKeyShortcuts } from '../Menu/keyShortcuts';

const PUNCTUATION_CODES: Record<string, string> = {
  ',': 'Comma',
  '.': 'Period',
  '/': 'Slash',
  ';': 'Semicolon',
  "'": 'Quote',
  '[': 'BracketLeft',
  ']': 'BracketRight',
  '\\': 'Backslash',
  '-': 'Minus',
  '=': 'Equal',
  '`': 'Backquote',
};

const TEXTLESS_INPUTS = ['button', 'checkbox', 'color', 'file', 'image', 'radio', 'range', 'reset', 'submit'];

/** O atalho nos nomes de `aria-keyshortcuts`, com `Mod` resolvido pela plataforma. */
export function ariaShortcut(shortcut: string) {
  return toAriaKeyShortcuts(shortcut.replace(/\bmod\b/gi, detectMac() ? 'Meta' : 'Control'));
}

function codeOf(key: string) {
  if (/^[a-z]$/i.test(key)) {
    return `Key${key.toUpperCase()}`;
  }

  return /^\d$/.test(key) ? `Digit${key}` : (PUNCTUATION_CODES[key] ?? key);
}

function matches(event: KeyboardEvent, combination: string) {
  const parts = combination.split('+');
  const key = parts.pop() ?? '';
  const wants = (modifier: string) => parts.includes(modifier);

  if (event.ctrlKey !== wants('Control') || event.metaKey !== wants('Meta') || event.altKey !== wants('Alt')) {
    return false;
  }

  // Um símbolo como "?" já sai com Shift em muitos leiautes: só a falta do Shift pedido o recusa.
  const symbol = key.length === 1 && !/[\p{L}\p{N}]/u.test(key);

  if (event.shiftKey !== wants('Shift') && !(symbol && !wants('Shift'))) {
    return false;
  }

  const expected = key === 'Space' ? ' ' : key === 'Plus' ? '+' : key;

  if (event.key?.toLowerCase() === expected.toLowerCase()) {
    return true;
  }

  // Com Alt, o macOS troca o caractere de `event.key`: vale a tecla física.
  return (
    wants('Alt') &&
    !/^[a-z0-9]$/i.test(event.key) &&
    !event.getModifierState?.('AltGraph') &&
    event.code === codeOf(key)
  );
}

function isTextField(target: EventTarget | undefined) {
  if (!(target instanceof Element)) {
    return false;
  }

  const field = target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])');

  return Boolean(field) && !(field instanceof HTMLInputElement && TEXTLESS_INPUTS.includes(field.type));
}

interface ShortcutOptions {
  inFields: boolean;
  onPress: () => void;
  /** O campo da própria paleta, onde o atalho com modificador a fecha mesmo sem `inFields`. */
  ownField: RefObject<HTMLInputElement | null>;
  shortcut: string | undefined;
}

/** Escuta o atalho no documento; sem atalho, nada é escutado. */
export function useShortcut(options: ShortcutOptions) {
  const latest = useRef(options);

  useEffect(() => {
    latest.current = options;
  });

  const { shortcut } = options;

  useEffect(() => {
    if (!shortcut) {
      return;
    }

    const combinations = ariaShortcut(shortcut).split(' ');

    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.keyCode === 229) {
        return;
      }

      const combination = combinations.find((candidate) => matches(event, candidate));

      if (!combination) {
        return;
      }

      const { inFields, onPress, ownField } = latest.current;
      const target = event.composedPath()[0];

      // Tecla sem modificador é texto: nunca vale dentro de um campo.
      if (isTextField(target)) {
        const modified = /Control\+|Meta\+|Alt\+/.test(combination);

        if (!modified || (!inFields && target !== ownField.current)) {
          return;
        }
      }

      // A repetição continua cancelada, para o navegador não tomar a tecla segurada.
      event.preventDefault();

      if (!event.repeat) {
        onPress();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [shortcut]);
}
