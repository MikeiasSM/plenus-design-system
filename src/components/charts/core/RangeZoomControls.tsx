import { ButtonIcon } from '../../actions/ButtonIcon';
import { IconFullscreen, IconZoomIn, IconZoomOut } from '../../icons/icons';
import styles from './RangeZoom.module.css';

export interface RangeZoomControlsProps {
  canReset: boolean;
  canZoomIn: boolean;
  canZoomOut: boolean;
  onReset: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

/**
 * Aproximar, afastar e voltar à vista inteira, no cabeçalho do gráfico. O motivo mantém o botão sem efeito focável:
 * desligado pelo próprio clique, ele perderia o foco do teclado.
 */
export function RangeZoomControls({
  canReset,
  canZoomIn,
  canZoomOut,
  onReset,
  onZoomIn,
  onZoomOut,
}: RangeZoomControlsProps) {
  return (
    <div className={styles.controls}>
      <ButtonIcon
        disabled={!canZoomIn}
        disabledReason={canZoomIn ? undefined : 'o período já é o menor possível'}
        icon={<IconZoomIn size={14} />}
        label="Aproximar"
        onClick={onZoomIn}
        size="sm"
      />
      <ButtonIcon
        disabled={!canZoomOut}
        disabledReason={canZoomOut ? undefined : 'a vista já é a inteira'}
        icon={<IconZoomOut size={14} />}
        label="Afastar"
        onClick={onZoomOut}
        size="sm"
      />
      <ButtonIcon
        disabled={!canReset}
        disabledReason={canReset ? undefined : 'a vista já é a inteira'}
        icon={<IconFullscreen size={14} />}
        label="Voltar à vista inteira"
        onClick={onReset}
        size="sm"
      />
    </div>
  );
}
