import type { CenterLine, GaugeCenter } from '../ChartGauge/gaugeReading';

export type BulletOrientation = 'horizontal' | 'vertical';
export type BulletAnchor = 'start' | 'middle' | 'end';

export interface BulletScaleText {
  at: number;
  text: string;
}

export interface BulletBandName {
  from: number;
  index: number;
  text: string;
  to: number;
}

export interface BulletLayoutInput {
  compact: boolean;
  comparison?: BulletScaleText | null;
  fontSize: number;
  head: GaugeCenter;
  height: number;
  lineHeight: number;
  measure: (text: string, size: number, weight: number) => number;
  names: readonly BulletBandName[];
  needle: boolean;
  orientation: BulletOrientation;
  /** Texto da projeção, numa linha própria sob o número. */
  projection?: string;
  rim: 'start' | 'end' | null;
  scale: readonly BulletScaleText[];
  target: BulletScaleText | null;
  thickness: number;
  ticks: boolean;
  valueSize: number;
  width: number;
}

export interface BulletPlaced {
  anchor: BulletAnchor;
  text: string;
  x: number;
  y: number;
}

export interface BulletHeadItem {
  anchor: BulletAnchor;
  line: CenterLine | { kind: 'value'; text: string } | { kind: 'projection'; text: string };
  x: number;
  y: number;
}

export interface BulletBar {
  from: number;
  length: number;
  markOverflow: number;
  offset: number;
  orientation: BulletOrientation;
  rimGap: number;
  rimWidth: number;
  thickness: number;
}

export interface BulletLayout {
  bar: BulletBar;
  comparison: BulletPlaced | null;
  head: BulletHeadItem[];
  headHit: { height: number; width: number };
  height: number;
  names: (BulletPlaced & { index: number })[];
  scale: BulletPlaced[];
  target: BulletPlaced | null;
}

const LABEL_GAP = 6;
const ITEM_GAP = 10;
const SLIDE = 16;
const TICK_BAND = 8;
const NEEDLE_BAND = 9;
const TARGET_OVERFLOW = 4;
const MIN_VERTICAL_LENGTH = 40;

export function bulletRect(bar: BulletBar, a: number, b: number, p: number, q: number) {
  const along = Math.max(0, (b - a) * bar.length);
  const across = Math.max(0, q - p);

  return bar.orientation === 'horizontal'
    ? { height: across, width: along, x: bar.from + a * bar.length, y: bar.offset + p }
    : { height: along, width: across, x: bar.offset + p, y: bar.from - b * bar.length };
}

export function bulletPoint(bar: BulletBar, at: number, across: number): [number, number] {
  return bar.orientation === 'horizontal'
    ? [bar.from + at * bar.length, bar.offset + across]
    : [bar.offset + across, bar.from - at * bar.length];
}

function endsFirst<T>(items: readonly T[]) {
  const last = items.length - 1;

  return last < 1 ? [...items] : [items[0], items[last], ...items.slice(1, last)];
}

function overlaps(placed: readonly (readonly [number, number])[], start: number, end: number, gap: number) {
  return placed.some(([from, to]) => start < to + gap && end > from - gap);
}

function headLayout(input: BulletLayoutInput) {
  const { compact, fontSize, head, lineHeight, measure, orientation, valueSize, width } = input;
  const items: BulletHeadItem[] = [];
  const hit = { height: 0, width: 0 };
  const widthOf = (line: BulletHeadItem['line']) =>
    line.kind === 'value'
      ? measure(line.text, valueSize, 600)
      : line.kind === 'text' || line.kind === 'projection'
        ? measure(line.text, fontSize, 400)
        : line.kind === 'warn'
          ? measure(`${line.glyph} ${line.text}`, fontSize, 600)
          : measure(`${line.glyph} ${line.text}${line.label ? ` ${line.label}` : ''}`, fontSize, 600);
  const shortened = (line: CenterLine): CenterLine => {
    if (widthOf(line) <= width || line.kind === 'text') {
      return line;
    }

    return line.kind === 'delta' ? { ...line, label: undefined } : { ...line, text: line.short };
  };
  const lines: BulletHeadItem['line'][] = [
    ...(head.value === undefined ? [] : [{ kind: 'value' as const, text: head.value }]),
    ...head.lines.map(shortened).filter((line) => widthOf(line) <= width),
  ];

  const projection =
    input.projection && widthOf({ kind: 'projection', text: input.projection }) <= width ? input.projection : undefined;

  if (lines.length === 0 && !projection) {
    return { bottom: 0, hit, items };
  }

  let baseline = head.value === undefined ? Math.round(fontSize) : Math.round(valueSize * 0.9);
  let cursor = 0;
  let row = 0;

  for (const line of lines) {
    const size = widthOf(line);

    if (cursor > 0 && cursor + size > width) {
      baseline += lineHeight + 2;
      cursor = 0;
      row += 1;
    }

    const atEnd = line.kind === 'delta' && orientation === 'horizontal' && cursor > 0;
    items.push({ anchor: atEnd ? 'end' : 'start', line, x: atEnd ? width : cursor, y: baseline });

    if (row === 0) {
      hit.width = Math.min(width, cursor + size);
    }

    cursor += size + ITEM_GAP;
  }

  if (projection) {
    if (items.length) {
      baseline += lineHeight + 2;
    }

    items.push({ anchor: 'start', line: { kind: 'projection', text: projection }, x: 0, y: baseline });
  }

  hit.height = (head.value === undefined ? fontSize : valueSize) + 4;

  return { bottom: baseline + 4 + (compact ? 2 : 6), hit, items };
}

export function bulletLayout(input: BulletLayoutInput): BulletLayout {
  const { compact, fontSize, lineHeight, measure, names, needle, orientation, rim, scale, target, thickness, ticks } =
    input;
  const { width } = input;
  const comparison = input.comparison ?? null;
  const rimGap = compact ? 2 : 3;
  const rimWidth = compact ? 3 : 5;
  const rimStart = rim === 'start' ? rimGap + rimWidth : 0;
  const rimEnd = rim === 'end' ? rimGap + rimWidth : 0;
  const markOverflow = target ? TARGET_OVERFLOW : 0;
  const needleBand = needle ? NEEDLE_BAND : 0;
  const tickBand = ticks ? TICK_BAND : 0;
  const head = headLayout(input);
  const textWidth = (text: string, weight = 400) => measure(text, fontSize, weight);
  const placedNames: BulletLayout['names'] = [];
  const placedScale: BulletPlaced[] = [];
  let placedTarget: BulletPlaced | null = null;
  let placedComparison: BulletPlaced | null = null;
  const base = { markOverflow, orientation, rimGap, rimWidth, thickness };

  if (orientation === 'horizontal') {
    const namesAbove = rimStart > 0;
    let y = head.bottom;
    let targetY = 0;
    let namesY = 0;

    if (target || comparison) {
      targetY = y + lineHeight / 2;
      y += lineHeight + 1;
    }

    if (names.length && namesAbove) {
      namesY = y + lineHeight / 2;
      y += lineHeight + 1;
    }

    const offset = y + needleBand + markOverflow + rimStart;
    const bar: BulletBar = { ...base, from: 0, length: width, offset };
    let bottom = offset + thickness + rimEnd + markOverflow + tickBand;

    if (scale.length) {
      const scaleY = bottom + 2 + lineHeight / 2;
      const taken: [number, number][] = [];
      bottom += lineHeight + 1;

      for (const { at, text } of scale) {
        const size = textWidth(text);
        const x = at * width;
        const anchor: BulletAnchor = at <= 0 ? 'start' : at >= 1 ? 'end' : 'middle';
        const left = anchor === 'start' ? x : anchor === 'end' ? x - size : x - size / 2;

        if (left >= 0 && left + size <= width && !overlaps(taken, left, left + size, LABEL_GAP)) {
          taken.push([left, left + size]);
          placedScale.push({ anchor, text, x, y: scaleY });
        }
      }
    }

    if (names.length && !namesAbove) {
      namesY = bottom + 2 + lineHeight / 2;
      bottom += lineHeight + 2;
    }

    const taken: [number, number][] = [];

    for (const name of endsFirst(names)) {
      const size = textWidth(name.text);
      const x = Math.min(Math.max(((name.from + name.to) / 2) * width, size / 2), width - size / 2);

      if (size <= width && !overlaps(taken, x - size / 2, x + size / 2, 2)) {
        taken.push([x - size / 2, x + size / 2]);
        placedNames.push({ anchor: 'middle', index: name.index, text: name.text, x, y: namesY });
      }
    }

    const onTargetLine = ({ at, text }: BulletScaleText, size: number) => {
      const x = at * width;
      const anchor: BulletAnchor = x - size / 2 < 0 ? 'start' : x + size / 2 > width ? 'end' : 'middle';
      const left = anchor === 'start' ? 0 : anchor === 'end' ? width - size : x - size / 2;

      return {
        box: [left, left + size] as [number, number],
        placed: { anchor, text, x: anchor === 'start' ? 0 : anchor === 'end' ? width : x, y: targetY },
      };
    };
    const targetBox: [number, number][] = [];

    if (target) {
      const { box, placed } = onTargetLine(target, textWidth(target.text, 600));
      targetBox.push(box);
      placedTarget = placed;
    }

    if (comparison) {
      const size = textWidth(comparison.text);
      const { box, placed } = onTargetLine(comparison, size);

      if (size <= width && !overlaps(targetBox, box[0], box[1], LABEL_GAP)) {
        placedComparison = placed;
      }
    }

    return {
      bar,
      comparison: placedComparison,
      head: head.items,
      headHit: head.hit,
      height: bottom + 2,
      names: placedNames,
      scale: placedScale,
      target: placedTarget,
    };
  }

  const top = head.bottom + 8;
  const length = Math.max(MIN_VERTICAL_LENGTH, input.height - top - 8);
  const height = Math.max(input.height, top + length + 8);
  const from = height - 8;
  const scaleWidth = Math.max(0, ...scale.map(({ text }) => textWidth(text)));
  const before = scaleWidth + (scaleWidth ? 6 : 0) + tickBand + rimStart + markOverflow + needleBand;
  const drawn = before + thickness + rimEnd + markOverflow;
  const fits = (size: number) => drawn + size + 8 <= width;
  const sideNames = names.filter(({ text }) => fits(textWidth(text)));
  const sideTarget = target && fits(textWidth(target.text, 600)) ? target : null;
  const sideComparison = comparison && fits(textWidth(comparison.text)) ? comparison : null;
  const labelWidth = Math.max(
    0,
    ...sideNames.map(({ text }) => textWidth(text)),
    sideTarget ? textWidth(sideTarget.text, 600) : 0,
    sideComparison ? textWidth(sideComparison.text) : 0,
  );
  const total = drawn + (labelWidth ? labelWidth + 8 : 0);
  const offset = Math.max(0, (width - total) / 2) + before;
  const bar: BulletBar = { ...base, from, length, offset };
  const yOf = (at: number) => from - at * length;
  const half = lineHeight / 2;
  const scaleTaken: [number, number][] = [];
  const sideTaken: [number, number][] = [];

  for (const { at, text } of scale) {
    const y = yOf(at);

    if (!overlaps(scaleTaken, y - half, y + half, 2)) {
      scaleTaken.push([y - half, y + half]);
      placedScale.push({ anchor: 'end', text, x: offset - rimStart - markOverflow - needleBand - tickBand - 6, y });
    }
  }

  const sideX = offset + thickness + rimEnd + markOverflow + 6;

  if (sideTarget) {
    const y = yOf(sideTarget.at);
    sideTaken.push([y - half, y + half]);
    placedTarget = { anchor: 'start', text: sideTarget.text, x: sideX, y };
  }

  if (sideComparison) {
    const y = yOf(sideComparison.at);

    if (!overlaps(sideTaken, y - half, y + half, 0)) {
      sideTaken.push([y - half, y + half]);
      placedComparison = { anchor: 'start', text: sideComparison.text, x: sideX, y };
    }
  }

  for (const name of endsFirst(sideNames)) {
    const middle = yOf((name.from + name.to) / 2);
    const reach = ((name.to - name.from) * length) / 2;
    const shift = [0, SLIDE, -SLIDE].find(
      (candidate) =>
        Math.abs(candidate) <= reach && !overlaps(sideTaken, middle + candidate - half, middle + candidate + half, 0),
    );

    if (shift !== undefined) {
      const y = middle + shift;
      sideTaken.push([y - half, y + half]);
      placedNames.push({ anchor: 'start', index: name.index, text: name.text, x: sideX, y });
    }
  }

  return {
    bar,
    comparison: placedComparison,
    head: head.items,
    headHit: head.hit,
    height,
    names: placedNames,
    scale: placedScale,
    target: placedTarget,
  };
}
