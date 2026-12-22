import { chartDataRuntime } from './chart-data.js';
import { chartGeometryRuntime } from './chart-geometry.js';
import { chartNodesRuntime } from './chart-nodes.js';
import { chartPlanRuntime } from './chart-plan.js';
import { chartSvgRuntime } from './chart-svg.js';

// The code a chart's React export carries: the same pure chart functions the studio's sync uses, the template's `chart` field, the sizes of its length tokens per Size mode, and two
// small components that draw the plot (an SVG of the layer specs) and the legend. Colours and text styles are the stylesheet's variables, so they follow the modes and the theme.

/**
 * The lines the component body needs before it returns.
 * @param {Record<string, any>} chart the template's `chart`
 * @param {string} dimension the prop the lengths follow (the Size)
 * @param {string} fallback the mode the lengths are read in when the prop is not set
 */
export function chartBodyLines(chart, dimension, fallback) {
    const values = ['type', 'data', 'categories', 'stacking', 'inverted', 'markers', 'dataLabels', 'colorByPoint', 'gaugeMax', 'legend'].map(key => chart[key]);
    return [
        `  const lengths = CHART_LENGTHS[${dimension}] ?? CHART_LENGTHS[${JSON.stringify(fallback)}];`,
        '  const plot = { w: lengths.plotW, h: lengths.plotH };',
        `  const drawing = chartPlan.planChart({ chart: CHART, values: { ${values.join(', ')} }, plot, lengths });`,
    ];
}

export const chartMarksJsx = '<ChartMarks nodes={drawing.nodes} width={plot.w} height={plot.h} />';
export const chartEntriesJsx = '<ChartEntries entries={drawing.legend} dot={lengths.legendDot} />';

/**
 * The module-level code of the export.
 * @param {string} id the template id, the class prefix
 * @param {Record<string, any>} chart the template's `chart`
 * @param {Record<string, Record<string, number>>} lengths the sizes by mode id
 * @param {(fn: Function) => string} sourceOf
 */
export function chartModuleLines(id, chart, lengths, sourceOf) {
    const color = 'const color = `var(--' + id + '-${n.token})`;';
    return [
        `const chartData = (${sourceOf(chartDataRuntime)})();`,
        `const chartGeometry = (${sourceOf(chartGeometryRuntime)})();`,
        `const chartNodesOf = (${sourceOf(chartNodesRuntime)})();`,
        `const chartPlan = (${sourceOf(chartPlanRuntime)})(chartData, chartGeometry, chartNodesOf);`,
        `const chartSvg = (${sourceOf(chartSvgRuntime)})();`,
        `const CHART = ${JSON.stringify(chart)};`,
        `const CHART_LENGTHS = ${JSON.stringify(lengths)};`,
        '',
        'function ChartMarks({ nodes, width, height }) {',
        '  return (',
        `    <svg className="${id}-marks" width={width} height={height} viewBox={\`0 0 \${width} \${height}\`}>`,
        '      {nodes.map((n) => {',
        `        ${color}`,
        "        if (n.type === 'frame') return <rect key={n.name} x={n.x} y={n.y} width={n.w} height={n.h} fill={color} />;",
        `        if (n.type === 'text') return <text key={n.name} className="${id}-mark-text" x={n.textAlign === 'center' ? n.x + n.w / 2 : n.textAlign === 'right' ? n.x + n.w : n.x} y={n.y + n.h / 2} textAnchor={n.textAlign === 'center' ? 'middle' : n.textAlign === 'right' ? 'end' : 'start'} dominantBaseline="central" fill={color}>{n.text}</text>;`,
        "        if (n.type === 'ellipse') return n.arcSweep === undefined ? <circle key={n.name} cx={n.x + n.w / 2} cy={n.y + n.h / 2} r={n.w / 2} fill={color} /> : <path key={n.name} d={chartSvg.arcPath(n)} fill={color} />;",
        "        return <path key={n.name} d={chartSvg.pointsPath(n)} fill={n.paint === 'stroke' ? 'none' : color} stroke={n.paint === 'fill' ? undefined : color} strokeWidth={n.paint === 'fill' ? undefined : n.strokeWidth} />;",
        '      })}',
        '    </svg>',
        '  );',
        '}',
        '',
        'function ChartEntries({ entries, dot }) {',
        '  return entries.map((entry) => (',
        `    <span key={entry.name} className="${id}-entry" style={{ gap: dot / 2 }}>`,
        `      <span style={{ width: dot, height: dot, borderRadius: '50%', background: \`var(--${id}-\${entry.token})\` }} />`,
        '      {entry.name}',
        '    </span>',
        '  ));',
        '}',
    ];
}

/**
 * The rules of the two components: the text of the marks and of the legend entries is the chart's label style.
 * @param {string} id
 * @param {(property: string) => string} label the value of a property of the label typography
 */
export function chartRules(id, label) {
    const font = ['font-family', 'font-size', 'font-weight', 'letter-spacing'].map(p => `  ${p}: ${label(p)};\n`).join('');
    return [
        `.${id}-marks {\n  display: block;\n  overflow: visible;\n}\n`,
        `.${id}-mark-text {\n${font}}\n`,
        `.${id}-entry {\n  display: flex;\n  align-items: center;\n  color: var(--${id}-fg-secondary);\n${font}  line-height: ${label('line-height')};\n}\n`,
    ];
}
