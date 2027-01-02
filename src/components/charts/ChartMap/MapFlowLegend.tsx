import { ChartLegend, keyByLabel, type ChartLegendAlign } from '../core';
import colorLegendStyles from '../core/ColorLegend.module.css';
import { flowStrokeWidth, type FlowScale } from './mapFlows';
import { FLOW_RAMP } from './useMapFlows';
import styles from './ChartMap.module.css';

export interface MapFlowLegendProps {
  align: ChartLegendAlign;
  arrow: boolean;
  colorByValue: boolean;
  entries: readonly { color: string; hidden: boolean; key: string; label: string }[];
  formatValue: (value: number) => string;
  onToggle: (key: string) => void;
  position: 'top' | 'bottom' | 'right';
  scale: FlowScale;
  valueLabel: string;
  widths?: { narrowest: number; widest: number };
}

/** A legenda das rotas: as séries, a chave de espessura e, na cor pela medida, a rampa. */
export function MapFlowLegend({
  align,
  arrow,
  colorByValue,
  entries,
  formatValue,
  onToggle,
  position,
  scale,
  valueLabel,
  widths,
}: MapFlowLegendProps) {
  const seriesKey = keyByLabel(entries);

  return (
    <div className={colorLegendStyles.legendBlock}>
      <span className={colorLegendStyles.legendTitle}>
        {valueLabel}
        {arrow && ' (a seta aponta o destino)'}
      </span>
      <ChartLegend
        align={align}
        entries={entries}
        onToggle={(label) => {
          const key = seriesKey(label);
          if (key !== null) {
            onToggle(key);
          }
        }}
        position={position === 'right' ? 'right' : 'bottom'}
      />
      {widths && scale.hasValues && scale.maximum > 0 && (
        <div aria-hidden="true" className={styles.widthKey}>
          {[...new Set([10, 2, 1].map((part) => Number((scale.maximum / part).toPrecision(2))))].map((value) => (
            <span className={styles.widthKeyItem} key={value}>
              <i
                className={styles.widthKeyLine}
                style={{
                  borderTopWidth: flowStrokeWidth(value, scale, 'value', widths.narrowest, widths.widest),
                }}
              />
              {formatValue(value)}
            </span>
          ))}
        </div>
      )}
      {colorByValue && scale.hasValues && (
        <div className={styles.flowRamp}>
          <div
            aria-hidden="true"
            className={colorLegendStyles.gradientBar}
            style={{ background: `linear-gradient(to right, ${FLOW_RAMP.join(', ')})` }}
          />
          <div className={styles.flowRampTicks}>
            <span>{formatValue(scale.minimum)}</span>
            <span>{formatValue(scale.maximum)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
