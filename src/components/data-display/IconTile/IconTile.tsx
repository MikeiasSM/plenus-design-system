import type { ComponentPropsWithRef, ReactNode } from 'react';
import styles from './IconTile.module.css';
import tones from './tones.module.css';

export type IconTileTone = 'primary' | 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type IconTileSize = 'sm' | 'md' | 'lg';

export interface IconTileProps extends Omit<ComponentPropsWithRef<'span'>, 'children'> {
  /** O ícone; o ladrilho define a medida dele. */
  icon: ReactNode;
  /** Cores do fundo e do traço. Padrão: `primary`. */
  tone?: IconTileTone;
  /** `sm` 28px, `md` 32px e `lg` 48px, com ícone de 16, 16 e 24px. Padrão: `md`. */
  size?: IconTileSize;
  /** Nome do ícone quando só ele informa: o ladrilho vira `role="img"`. Padrão: sem nome, fora da leitura. */
  label?: string;
}

/** Ladrilho decorativo de ícone, sem clique nem foco. */
export function IconTile({ className, icon, label, size = 'md', tone = 'primary', ...props }: IconTileProps) {
  return (
    <span
      {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}
      {...props}
      className={[styles.tile, styles[size], tones.tone, className].filter(Boolean).join(' ')}
      data-tone={tone}
    >
      {icon}
    </span>
  );
}
