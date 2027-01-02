import type { ComponentPropsWithRef, ReactNode, RefObject } from 'react';
import { AlertDismiss } from './AlertDismiss';
import styles from './Alert.module.css';

export type AlertTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';

export interface AlertProps extends Omit<ComponentPropsWithRef<'div'>, 'title'> {
  tone?: AlertTone;
  title?: ReactNode;
  children?: ReactNode;
  /** Ícone antes do texto, decorativo: o tom e o texto já dizem a situação. Não há ícone padrão por tom. */
  icon?: ReactNode | false;
  /** Ação ligada à mensagem, como um botão. Fica ao lado do texto quando há largura e abaixo dele quando não há. */
  action?: ReactNode;
  /**
   * Mostra o botão de fechar. O `Alert` não se esconde sozinho: quem o tira da tela é o produto.
   * Por padrão não há botão. Mantenha `onDismiss` até o aviso sair: sem ele, o botão some antes e o foco se perde.
   */
  onDismiss?: () => void;
  /** Nome e dica do botão de fechar. Padrão: "Fechar aviso". */
  dismissLabel?: string;
  /**
   * Destino do foco quando o aviso sai do documento com o foco dentro. Vence o padrão, que é, nesta ordem: o botão de
   * fechar do aviso seguinte no mesmo contêiner, o elemento de onde o foco veio e o próximo focável da página. Só
   * vale com `onDismiss`. Sem valor por padrão.
   */
  returnFocusRef?: RefObject<HTMLElement | null>;
}

/* `neutral` é só informação de contexto, sem urgência: não entra como região viva, e o leitor de tela o lê no fluxo. */
function liveRole(tone: AlertTone) {
  if (tone === 'danger' || tone === 'warning') {
    return 'alert';
  }

  return tone === 'neutral' ? undefined : 'status';
}

export function Alert({
  action,
  children,
  className,
  dismissLabel = 'Fechar aviso',
  icon,
  onDismiss,
  returnFocusRef,
  title,
  tone = 'info',
  ...props
}: AlertProps) {
  const hasIcon = icon !== undefined && icon !== false && icon !== null;
  const hasAction = action !== undefined && action !== null && action !== false;
  const classes = [
    styles.alert,
    styles[tone],
    (hasIcon || hasAction) && styles.withSlots,
    hasAction && styles.withAction,
    onDismiss && styles.dismissible,
    className,
  ]
    .filter(Boolean)
    .join(' ');
  const text = (
    <>
      {title && <strong className={styles.title}>{title}</strong>}
      {children && <div className={styles.body}>{children}</div>}
    </>
  );

  return (
    <div role={liveRole(tone)} {...props} className={classes} data-alert-dismissible={onDismiss ? '' : undefined}>
      {hasIcon || hasAction || onDismiss ? (
        <>
          {hasIcon && (
            <span aria-hidden="true" className={styles.icon}>
              {icon}
            </span>
          )}
          <div className={styles.content}>
            <div className={styles.text}>{text}</div>
            {hasAction && <div className={styles.action}>{action}</div>}
          </div>
        </>
      ) : (
        text
      )}
      {onDismiss && (
        <AlertDismiss
          className={styles.close!}
          label={dismissLabel}
          onDismiss={onDismiss}
          returnFocusRef={returnFocusRef}
        />
      )}
    </div>
  );
}
