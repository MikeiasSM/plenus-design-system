import { formatPercent } from '../../../utils/formatters';
import type { ChartTooltipRow } from '../ChartTooltip';
import type { ChartGaugeTarget } from '../ChartGauge';
import {
  formatAttainment,
  rangeText,
  segmentName,
  segmentTooltip,
  type GaugeReading,
  type GaugeTooltip,
} from '../ChartGauge/gaugeReading';
import type { GaugeSegment } from '../ChartGauge/gaugeScale';

function targetSide(value: number, target: number) {
  return value === target
    ? 'O valor está exatamente aqui'
    : value > target
      ? 'O valor já passou daqui'
      : 'O valor ainda não chegou aqui';
}

function targetTitle(reading: GaugeReading, target: ChartGaugeTarget) {
  return `${target.label || 'Meta'}: ${reading.formatExact(target.value)}`;
}

export function targetTooltip(reading: GaugeReading, target: ChartGaugeTarget, value: number): GaugeTooltip {
  const gap = value - target.value;
  const rows: ChartTooltipRow[] = [{ label: 'Valor', values: [value] }];

  if (gap !== 0) {
    rows.push({ label: gap > 0 ? 'Passou' : 'Falta', values: [Math.abs(gap)] });
  }

  if (reading.againstTarget) {
    rows.push({ format: formatPercent, label: 'Atingido', values: [value / (reading.base ?? 1)] });
  }

  return { rows, subtitle: targetSide(value, target.value), title: targetTitle(reading, target) };
}

export interface BulletMarkReading {
  label?: string;
  value: number;
}

export function comparisonTooltip(reading: GaugeReading, mark: BulletMarkReading, value: number): GaugeTooltip {
  const gap = value - mark.value;
  const rows: ChartTooltipRow[] = [{ label: 'Valor', values: [value] }];

  if (gap !== 0) {
    rows.push({ label: gap > 0 ? 'Acima' : 'Abaixo', values: [Math.abs(gap)] });
  }

  return { rows, title: `${mark.label || 'Referência'}: ${reading.formatExact(mark.value)}` };
}

export function projectionTooltip(
  reading: GaugeReading,
  mark: BulletMarkReading,
  value: number,
  target?: ChartGaugeTarget,
): GaugeTooltip {
  const rows: ChartTooltipRow[] = [{ label: 'Realizado', values: [value] }];

  if (target) {
    const gap = mark.value - target.value;
    rows.push({ label: target.label || 'Meta', values: [target.value] });

    if (gap !== 0) {
      rows.push({ label: gap > 0 ? 'Passa da meta' : 'Falta para a meta', values: [Math.abs(gap)] });
    }
  }

  return {
    rows,
    subtitle: 'No fim do período',
    title: `${mark.label || 'Projeção'}: ${reading.formatExact(mark.value)}`,
  };
}

export function comparisonPartName(reading: GaugeReading, mark: BulletMarkReading) {
  return `${mark.label || 'Referência'}: ${reading.formatExact(mark.value)}`;
}

export function projectionPartName(reading: GaugeReading, mark: BulletMarkReading) {
  return `${mark.label || 'Projeção no fim do período'}: ${reading.formatExact(mark.value)}`;
}

export function bandTooltip(options: {
  current?: GaugeSegment;
  reading: GaugeReading;
  segment: GaugeSegment;
  target?: ChartGaugeTarget;
  value: number;
}): GaugeTooltip {
  const { current, reading, segment, target, value } = options;
  const tip = segmentTooltip({ current, reading, segment, target, value });

  if (current !== segment) {
    const short = value < segment.from;
    tip.rows.splice(1, 0, {
      label: short ? 'Falta para entrar' : 'Passou do fim',
      values: [short ? segment.from - value : value - segment.to],
    });
  }

  return tip;
}

export function bandPartName(reading: GaugeReading, segment: GaugeSegment, current: boolean) {
  const name = segment.label ? `Faixa ${segment.label}` : segmentName(segment);

  return `${name}, ${rangeText(reading, segment)}${current ? ', o valor está aqui' : ''}`;
}

export function targetPartName(reading: GaugeReading, target: ChartGaugeTarget, value: number) {
  const side = targetSide(value, target.value);

  return `${targetTitle(reading, target)}, o${side.slice(1)}`;
}

export function bandLegendText(reading: GaugeReading, segment: GaugeSegment, first: boolean, last: boolean) {
  const shown = (value: number) =>
    reading.showsPercent ? formatAttainment(reading, value) : reading.formatValue(value);

  if (first === last) {
    return rangeText(reading, segment);
  }

  return first ? `até ${shown(segment.to)}` : `a partir de ${shown(segment.from)}`;
}
