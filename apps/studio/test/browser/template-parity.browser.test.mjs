// Parity of the components that had no browser parity run (2026-12-14): each one is built alone with templateAlone, its seeded parts first, then
// measured on the canvas and in Play at every Size mode, the same comparison as the other suites (every canvas node is a Play element within 0.5px).
// Run one at a time: `npm run test:browser -- --test-name-pattern="<Component>"`.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { ARTIFACTS, ensureDevServers, openImportedFile, launchBrowser, settle } from './harness.mjs';
import { isolatedStage, measurePair, setProp, templateAlone } from './parity-helpers.mjs';

/** The components (Drawer has its own suite, drawer.browser.test.mjs, which fills its Body first): the template, its name, and the masters it seeds (built first, so the seed finds them). */
const CASES = [
    { name: 'Image alone', id: 'antd-image', deps: [] },
    { name: 'Image Group alone', id: 'antd-image-group', deps: ['antd-image'] },
    { name: 'Tree Select alone', id: 'antd-tree-select', deps: ['checkbox', 'antd-tag', 'antd-tree-node'] },
    { name: 'Col alone', id: 'antd-col', deps: ['antd-text'] },
    { name: 'Step alone', frameWidth: 400, id: 'antd-step', deps: [] },
    { name: 'Anchor Link alone', id: 'antd-anchor-link', deps: [] },
    { name: 'Code Cell alone', id: 'antd-code-cell', deps: [] },
    { name: 'Day Cell alone', id: 'antd-day-cell', deps: [] },
    { name: 'Calendar Row alone', id: 'antd-calendar-row', deps: ['antd-day-cell'] },
    { name: 'Time Option alone', pixelShare: 0.08, id: 'antd-time-option', deps: [] },
    { name: 'Picker Preset alone', pixelShare: 0.08, id: 'antd-picker-preset', deps: [] },
    { name: 'Tree Node alone', id: 'antd-tree-node', deps: ['checkbox'] },
    { name: 'Descriptions Item alone', pixelShare: 0.08, id: 'antd-descriptions-item', deps: [] },
    { name: 'Leaderboard Entry alone', id: 'antd-leaderboard-entry', deps: ['antd-avatar'], pixelShare: 0.04 },
    { name: 'Table Cell alone', pixelShare: 0.08, id: 'antd-table-cell', deps: ['antd-tag', 'antd-rate-star', 'antd-rate', 'antd-cell-value'] },
    { name: 'Table Row alone', id: 'antd-table-row', deps: ['antd-tag', 'antd-rate-star', 'antd-rate', 'antd-cell-value', 'antd-table-cell'] },
    { name: 'Avatar alone', id: 'antd-avatar', deps: [] },
    { name: 'Tooltip', id: 'antd-tooltip', deps: ['button'], open: 'hover', placements: ['top', 'top-left', 'top-right', 'bottom', 'bottom-left', 'bottom-right', 'left', 'right'] },
    { name: 'Tooltip danger', id: 'antd-tooltip', deps: ['button'], open: 'hover', placements: ['bottom'], modes: { color: 'danger' } },
    { name: 'Popover', id: 'antd-popover', deps: ['button'], open: 'press', props: { placement: 'top', trigger: 'click' } },
    { name: 'Popover hover', id: 'antd-popover', deps: ['button'], open: 'hover', props: { placement: 'top' } },
    { name: 'Popconfirm', id: 'antd-popconfirm', deps: ['button'], open: 'press', placements: ['top', 'top-left', 'top-right', 'bottom', 'bottom-left', 'bottom-right', 'left', 'left-top', 'left-bottom', 'right', 'right-top', 'right-bottom'] },
    { name: 'Popconfirm pointing at the centre', id: 'antd-popconfirm', deps: ['button'], open: 'press', props: { pointAtCenter: true }, placements: ['top-left', 'top-right', 'bottom-left', 'bottom-right', 'left-top', 'left-bottom', 'right-top', 'right-bottom'] },
    { name: 'Segmented', id: 'antd-segmented', deps: ['antd-segment'] },
    { name: 'Segmented vertical round', id: 'antd-segmented', deps: ['antd-segment'], pixelShare: 0.03, props: { vertical: true, shape: 'round' } },
    { name: 'Collapse', id: 'antd-collapse', deps: ['antd-collapse-panel'] },
    { name: 'Collapse borderless', id: 'antd-collapse', deps: ['antd-collapse-panel'], props: { bordered: false } },
    { name: 'Collapse ghost', id: 'antd-collapse', deps: ['antd-collapse-panel'], props: { ghost: true, expandIconPosition: 'end' } },
    // pixelShare: a small picture of vector glyphs (stars, step marks, dots) has its glyph edges drawn about a pixel apart by the canvas raster and the DOM's SVG while every box agrees within 0.5px (the rasterizer's residual, see AGENTS.md), so the share of differing pixels is the glyphs' outline.
    { name: 'Steps', id: 'antd-steps', deps: ['antd-step'], pixelShare: 0.08, props: { current: 1 } },
    { name: 'Steps vertical', id: 'antd-steps', deps: ['antd-step'], pixelShare: 0.08, props: { direction: 'vertical', current: 1, status: 'error' } },
    { name: 'Steps dot', id: 'antd-steps', deps: ['antd-step'], pixelShare: 0.08, props: { progressDot: true, current: 2 } },
    { name: 'Steps label vertical', id: 'antd-steps', deps: ['antd-step'], pixelShare: 0.08, props: { labelPlacement: 'vertical', current: 1 } },
    { name: 'Steps inline', id: 'antd-steps', deps: ['antd-step'], pixelShare: 0.08, props: { type: 'inline', current: 1 } },
    { name: 'Steps navigation', id: 'antd-steps', deps: ['antd-step'], pixelShare: 0.08, props: { type: 'navigation', current: 1 } },
    { name: 'Steps percent', id: 'antd-steps', deps: ['antd-step'], pixelShare: 0.08, props: { current: 1, percent: 60 } },
    { name: 'Rate', id: 'antd-rate', deps: ['antd-rate-star'], pixelShare: 0.08 },
    { name: 'Rate half', id: 'antd-rate', deps: ['antd-rate-star'], pixelShare: 0.08, props: { allowHalf: true, value: 2.5 } },
    { name: 'Rate text character', id: 'antd-rate', deps: ['antd-rate-star'], pixelShare: 0.08, props: { characterKind: 'text', character: 'A', allowHalf: true, value: 1.5 } },
    // A ratio width is written by the studio's prop sync, so a Slider or a Progress is measured once a prop has been written (a new instance holds a hair until then).
    { name: 'Slider', id: 'antd-slider', deps: [], props: { value: 50 } },
    // The boxes agree; two ringed thumbs at fractional places carry the vector anti-aliasing residual (docs/component-recipe.md 9).
    { name: 'Slider range', id: 'antd-slider', deps: [], pixelShare: 0.08, props: { range: true, value: 70 } },
    { name: 'Slider vertical', id: 'antd-slider', deps: [], pixelShare: 0.04, props: { vertical: true, value: 30 } },
    { name: 'Slider vertical range', id: 'antd-slider', deps: [], pixelShare: 0.08, props: { vertical: true, range: true, value: 80 } },
    // The marks' labels are text: the text rasterizer's residual.
    { name: 'Slider marks', id: 'antd-slider', deps: [], pixelShare: 0.08, props: { marks: '0:0°C, 26:26°C, 37:37°C, 100:100°C', value: 37 } },
    { name: 'Slider marks not included', id: 'antd-slider', deps: [], pixelShare: 0.08, props: { marks: '0:0°C, 50:50°C, 100:100°C', value: 60, included: false } },
    { name: 'Slider reverse', id: 'antd-slider', deps: [], pixelShare: 0.08, props: { reverse: true, value: 30, marks: '0:0, 50:50, 100:100' } },
    { name: 'Slider vertical reverse', id: 'antd-slider', deps: [], pixelShare: 0.08, props: { vertical: true, reverse: true, range: true, value: 70 } },
    { name: 'Slider vertical marks', id: 'antd-slider', deps: [], pixelShare: 0.08, props: { vertical: true, marks: '0:0°C, 26:26°C, 100:100°C', value: 26 } },
    { name: 'Calendar', id: 'antd-calendar', deps: ['antd-day-cell', 'antd-calendar-row', 'antd-select-option', 'antd-select', 'radio', 'antd-radio-group'], pixelShare: 0.12, sizes: ['xs', 'sm'] },
    { name: 'Calendar mini', id: 'antd-calendar', deps: ['antd-day-cell', 'antd-calendar-row', 'antd-select-option', 'antd-select', 'radio', 'antd-radio-group'], pixelShare: 0.12, props: { fullscreen: false } },
    { name: 'Calendar year view', id: 'antd-calendar', deps: ['antd-day-cell', 'antd-calendar-row', 'antd-select-option', 'antd-select', 'radio', 'antd-radio-group'], pixelShare: 0.12, props: { type: 'month', fullscreen: false } },
    { name: 'Calendar year view full', id: 'antd-calendar', deps: ['antd-day-cell', 'antd-calendar-row', 'antd-select-option', 'antd-select', 'radio', 'antd-radio-group'], pixelShare: 0.12, sizes: ['xs', 'sm'], props: { type: 'month' } },
    { name: 'Time Panel', id: 'antd-time-panel', deps: ['button', 'antd-link', 'antd-time-option'] },
    { name: 'Time Panel steps', id: 'antd-time-panel', deps: ['button', 'antd-link', 'antd-time-option'], props: { minuteStep: 15, secondStep: 10 } },
    { name: 'Time Panel 12 hours', id: 'antd-time-panel', deps: ['button', 'antd-link', 'antd-time-option'], props: { use12Hours: true } },
    { name: 'Time Panel no seconds', id: 'antd-time-panel', deps: ['button', 'antd-link', 'antd-time-option'], props: { showSecond: false } },
    { name: 'Date Picker filled', id: 'antd-date-picker', deps: ['antd-day-cell', 'antd-calendar-row', 'antd-calendar', 'button', 'antd-link', 'antd-time-option', 'antd-time-panel'], pixelShare: 0.04, modes: { variant: 'filled' } },
    { name: 'Date Picker underlined', id: 'antd-date-picker', deps: ['antd-day-cell', 'antd-calendar-row', 'antd-calendar', 'button', 'antd-link', 'antd-time-option', 'antd-time-panel'], pixelShare: 0.04, modes: { variant: 'underlined' } },
    { name: 'Date Picker', id: 'antd-date-picker', deps: ['antd-day-cell', 'antd-calendar-row', 'antd-calendar', 'button', 'antd-link', 'antd-time-option', 'antd-time-panel'], pixelShare: 0.04 },
    { name: 'Time Picker', id: 'antd-time-picker', deps: ['button', 'antd-link', 'antd-time-option', 'antd-time-panel'] },
    { name: 'Progress', id: 'antd-progress', deps: [], props: { percent: 50 } },
    // The boxes agree; the label lands on a different sub-pixel (16 px in from a hugging root), the text rasterizer's residual.
    { name: 'Button round', id: 'button', deps: [], pixelShare: 0.04, props: { shape: 'round' } },
    { name: 'Button circle', id: 'button', deps: [], props: { shape: 'circle', label: 'A' } },
    { name: 'Button ghost', id: 'button', deps: [], props: { ghost: true } },
    { name: 'Badge on an Avatar', id: 'antd-badge', deps: ['antd-avatar'], props: { hasChildren: true, count: 5 } },
    { name: 'Badge dot on an Avatar', id: 'antd-badge', deps: ['antd-avatar'], props: { hasChildren: true, type: 'dot' } },
    { name: 'Badge offset on an Avatar', id: 'antd-badge', deps: ['antd-avatar'], props: { hasChildren: true, count: 5, offsetX: -6, offsetY: 4 } },
    { name: 'Badge status on an Avatar', id: 'antd-badge', deps: ['antd-avatar'], props: { hasChildren: true, type: 'status' } },
    { name: 'Avatar Group', id: 'antd-avatar-group', deps: ['antd-avatar'] },
    { name: 'Avatar Group max', id: 'antd-avatar-group', deps: ['antd-avatar'], props: { maxCount: 2 } },
    { name: 'Avatar Group max color', id: 'antd-avatar-group', deps: ['antd-avatar'], props: { maxCount: 2 }, modes: { maxColor: 'danger' } },
    { name: 'Progress circle', id: 'antd-progress', deps: [], props: { percent: 75, type: 'circle' } },
    { name: 'Progress success', id: 'antd-progress', deps: [], props: { percent: 100, status: 'success' } },
    { name: 'Progress full', id: 'antd-progress', deps: [], props: { percent: 100 } },
    { name: 'Progress steps', id: 'antd-progress', deps: [], props: { steps: 5, percent: 60 } },
    { name: 'Progress success segment', id: 'antd-progress', deps: [], props: { percent: 60, successPercent: 30 } },
    { name: 'Progress dashboard', id: 'antd-progress', deps: [], props: { type: 'dashboard', percent: 75, successPercent: 25 } },
    { name: 'Progress dashboard gap left', id: 'antd-progress', deps: [], pixelShare: 0.04, props: { type: 'dashboard', percent: 60, gapDegree: 120, gapPosition: 'left' } },
    { name: 'Progress butt', id: 'antd-progress', deps: [], props: { percent: 60, strokeLinecap: 'butt' } },
    { name: 'Progress active', id: 'antd-progress', deps: [], props: { percent: 60, status: 'active' } },
    { name: 'Progress circle exception', id: 'antd-progress', deps: [], props: { percent: 30, type: 'circle', status: 'exception' } },
    { name: 'Timeline', id: 'antd-timeline', deps: ['antd-timeline-item'], pixelShare: 0.08 },
    { name: 'Descriptions', id: 'antd-descriptions', deps: ['antd-descriptions-item'] },
    { name: 'Descriptions bordered', id: 'antd-descriptions', deps: ['antd-descriptions-item'], props: { bordered: true, column: 2 } },
    { name: 'Descriptions responsive', id: 'antd-descriptions', deps: ['antd-descriptions-item'], props: { columnXs: 2 } },
    { name: 'Descriptions vertical bordered', id: 'antd-descriptions', deps: ['antd-descriptions-item'], props: { bordered: true, layout: 'vertical' } },
    { name: 'Tree', id: 'antd-tree', deps: ['antd-tree-node'] },
    { name: 'Tree checkable', id: 'antd-tree', deps: ['checkbox', 'antd-tree-node'], props: { checkable: true } },
    { name: 'Tree show icon', id: 'antd-tree', deps: ['checkbox', 'antd-tree-node'], props: { showIcon: true, checkable: true }, pixelShare: 0.08 },
    { name: 'Tree show line', id: 'antd-tree', deps: ['antd-tree-node'], props: { showLine: true }, childBox: 'itemsBox', childProps: [{ hasChildren: true }, { level: 'l2', hasChildren: true }, { level: 'l3' }, { level: 'l2' }] },
    { name: 'Table', id: 'antd-table', deps: ['antd-tag', 'antd-rate-star', 'antd-rate', 'antd-cell-value', 'antd-table-cell', 'antd-table-row'] },
    { name: 'Select', id: 'antd-select', deps: ['antd-select-option'] },
    { name: 'Select clear', id: 'antd-select', deps: ['antd-select-option'], props: { allowClear: true } },
    { name: 'Select loading', id: 'antd-select', deps: ['antd-select-option'], props: { loading: true } },
    { name: 'Notification', id: 'antd-notification', deps: ['button'] },
    { name: 'Select filled', id: 'antd-select', deps: ['antd-select-option'], modes: { variant: 'filled' } },
    { name: 'Input filled', id: 'input', deps: [], props: { value: 'Hello' }, modes: { variant: 'Filled' } },
    { name: 'Input underlined', id: 'input', deps: [], props: { value: 'Hello', hasPrefix: true, prefixText: 'Rp' }, modes: { variant: 'Underlined' } },
    { name: 'Input underlined error', id: 'input', deps: [], props: { value: 'Hello', hasPrefix: true, prefixText: 'Rp' }, modes: { variant: 'Underlined', status: 'Error' } },
    { name: 'Notification success with actions and progress', id: 'antd-notification', deps: ['button'], props: { type: 'success', action: true, showProgress: true } },
    { name: 'Notification none', id: 'antd-notification', deps: ['button'], props: { type: 'none', closable: false } },
    { name: 'Message', id: 'antd-message', deps: [] },
    { name: 'Message loading', id: 'antd-message', deps: [], props: { type: 'loading', label: 'Action in progress..' }, pixelShare: 0.08 },
    // Added 2026-12-14 (the batch that had no browser parity).
    { name: 'Tag', id: 'antd-tag', deps: [] },
    { name: 'Badge', id: 'antd-badge', deps: [], pixelShare: 0.06 },
    { name: 'Checkbox', id: 'checkbox', deps: [], pixelShare: 0.08 },
    { name: 'Radio', id: 'radio', deps: [], pixelShare: 0.08 },
    { name: 'Color Picker', id: 'antd-color-picker', deps: [] },
    { name: 'Color Picker text', id: 'antd-color-picker', deps: [], pixelShare: 0.08, props: { showText: true, value: '#ff4d4f80', format: 'rgb' } },
    { name: 'Color Picker disabled', id: 'antd-color-picker', deps: [], pixelShare: 0.08, props: { showText: true, disabled: true } },
    { name: 'Checkable Tag', id: 'antd-checkable-tag', deps: [], pixelShare: 0.08 },
    { name: 'Checkable Tag checked', id: 'antd-checkable-tag', deps: [], pixelShare: 0.08, props: { checked: true } },
    { name: 'Switch', id: 'switch', deps: [] },
    { name: 'Checkbox checked', id: 'checkbox', deps: [], pixelShare: 0.08, props: { checked: true } },
    { name: 'Radio checked', id: 'radio', deps: [], pixelShare: 0.08, props: { checked: true } },
    { name: 'Switch checked disabled', id: 'switch', deps: [], props: { checked: true, disabled: true } },
    // The stepper shows on hover only (antd), so Play is measured hovered and its border takes the hover colour: a looser share for that outline.
    { name: 'Input Number', id: 'inputnumber', deps: [], open: 'hover', pixelShare: 0.3 },
    { name: 'Input Number spinner', id: 'inputnumber', deps: [], props: { mode: 'spinner', value: '12' }, pixelShare: 0.3 },
    // Text, Title and Link (2026-12-21): the boxes and the ink extents agree within a pixel; what is left is the rasterizer's (DOM text has LCD sub-pixel fringes and hinting, canvas text is grey-scale), larger on a text-only component than on a label.
    { name: 'Text', id: 'antd-text', deps: [], pixelShare: 0.08 },
    { name: 'List Item avatar actions', id: 'antd-list-item', deps: ['antd-avatar', 'antd-link'], pixelShare: 0.08, props: { hasAvatar: true, hasActions: true, description: 'A description' } },
    { name: 'Divider margin lg', id: 'antd-divider', deps: [], pixelShare: 0.08, props: { hasText: true, placement: 'start' }, modes: { orientationMargin: 'lg' } },
    { name: 'Card Meta', id: 'antd-card-meta', deps: ['antd-avatar'], pixelShare: 0.08 },
    { name: 'Card loading', id: 'antd-card', deps: ['antd-link', 'icon-button', 'antd-skeleton'], pixelShare: 0.08, props: { loading: true } },
    { name: 'List bordered', id: 'list', deps: ['antd-list-item', 'antd-divider'], pixelShare: 0.08, props: { header: 'Header', footer: 'Footer', bordered: true } },
    { name: 'List pagination', id: 'list', deps: ['antd-list-item', 'antd-divider', 'antd-select-option', 'antd-select', 'antd-pagination-item', 'antd-pagination'], pixelShare: 0.08, frameFill: true, props: { hasPagination: true } },
    { name: 'Skeleton rows', id: 'antd-skeleton', deps: [], pixelShare: 0.08, props: { type: 'paragraph', rows: 5, round: true } },
    { name: 'Empty simple', id: 'antd-empty', deps: [], pixelShare: 0.08, props: { image: 'simple' } },
    { name: 'Spin tip', id: 'antd-spin', deps: [], pixelShare: 0.12, props: { tip: 'Loading' } },
    { name: 'Text copyable', id: 'antd-text', deps: [], pixelShare: 0.08, props: { copyable: true } },
    { name: 'Title copyable', id: 'antd-title', deps: [], pixelShare: 0.08, props: { copyable: true, ellipsis: true } },
    { name: 'Text keyboard', id: 'antd-text', deps: [], pixelShare: 0.08, props: { keyboard: true } },
    { name: 'Title', id: 'antd-title', deps: [] },
    { name: 'Link', id: 'antd-link', deps: [] },
    { name: 'Icon Button', id: 'icon-button', deps: [], pixelShare: 0.08 },
    { name: 'Radio Group', id: 'antd-radio-group', deps: ['radio'], pixelShare: 0.12 },
    { name: 'Radio Group button', id: 'antd-radio-group', deps: ['radio'], pixelShare: 0.12, props: { optionType: 'button' } },
    { name: 'Radio Group solid', id: 'antd-radio-group', deps: ['radio'], pixelShare: 0.12, props: { optionType: 'button', buttonStyle: 'solid' }, childBox: 'options', childProps: [{ checked: true }] },
    { name: 'Radio Group button checked', id: 'antd-radio-group', deps: ['radio'], pixelShare: 0.12, props: { optionType: 'button' }, childBox: 'options', childProps: [{}, { checked: true }] },
    { name: 'Checkbox Group', id: 'antd-checkbox-group', deps: ['checkbox'], pixelShare: 0.12 },
    { name: 'Form', id: 'antd-form', deps: ['input', 'formitem', 'button'], pixelShare: 0.08 },
    { name: 'Result', id: 'antd-result', deps: ['button'], pixelShare: 0.08 },
    { name: 'Result error with content', id: 'antd-result', deps: ['button'], props: { status: 'error', title: 'Submission Failed', subTitle: 'Please check and modify the following information before resubmitting.', hasContent: true }, pixelShare: 0.08 },
    { name: 'Result 404', id: 'antd-result', deps: ['button'], props: { status: '404', title: '404', subTitle: 'Sorry, the page you visited does not exist.' } },
    { name: 'Space', id: 'antd-space', deps: ['button'], pixelShare: 0.08 },
    { name: 'Space vertical', id: 'antd-space', deps: ['button'], pixelShare: 0.04, props: { orientation: 'vertical', align: 'end' } },
    { name: 'Space baseline', id: 'antd-space', deps: ['button'], pixelShare: 0.08, props: { align: 'baseline' } },
    // Narrowed to 200px so the three Buttons wrap: the rows are Row size apart.
    { name: 'Space stretch', id: 'antd-space', deps: ['button'], pixelShare: 0.08, width: 200, props: { orientation: 'vertical', align: 'stretch' } },
    { name: 'Space separator', id: 'antd-space', deps: ['button', 'antd-divider'], pixelShare: 0.08, props: { separator: true } },
    { name: 'Space vertical separator', id: 'antd-space', deps: ['button', 'antd-divider'], pixelShare: 0.08, width: 200, props: { orientation: 'vertical', separator: true } },
    { name: 'Space Addon', id: 'antd-space-addon', deps: [], pixelShare: 0.08 },
    { name: 'Space Addon filled error', id: 'antd-space-addon', deps: [], pixelShare: 0.08, props: { variant: 'filled', status: 'error' } },
    { name: 'Space Compact', id: 'antd-space-compact', deps: ['antd-space-addon', 'input', 'button'], pixelShare: 0.08 },
    { name: 'Space Compact vertical', id: 'antd-space-compact', deps: ['antd-space-addon', 'input', 'button'], pixelShare: 0.08, props: { orientation: 'vertical' } },
    { name: 'Flex', id: 'antd-flex', deps: ['button'], pixelShare: 0.08, props: { gap: 'medium' } },
    { name: 'Flex space between', id: 'antd-flex', deps: ['button'], pixelShare: 0.08, props: { justify: 'space-between' } },
    { name: 'Flex space evenly', id: 'antd-flex', deps: ['button'], pixelShare: 0.08, props: { justify: 'space-evenly', align: 'center' } },
    { name: 'Flex space around wrap', id: 'antd-flex', deps: ['button'], pixelShare: 0.08, width: 200, props: { justify: 'space-around', wrap: true, gap: 'small' } },
    { name: 'Space Compact nested', id: 'antd-space-compact', deps: ['antd-space-addon', 'input', 'button'], pixelShare: 0.08, nest: true, props: { orientation: 'vertical' } },
    { name: 'Flex nested', id: 'antd-flex', deps: ['button'], pixelShare: 0.08, nest: true, nestItem: 'button', props: { orientation: 'vertical', gap: 'small' } },
    { name: 'Flex nested turned', id: 'antd-flex', deps: ['button'], pixelShare: 0.08, nest: true, nestFirst: true, nestItem: 'button', props: { orientation: 'vertical', gap: 'small' } },
    { name: 'Flex wrap reverse', id: 'antd-flex', deps: ['button'], pixelShare: 0.08, width: 200, props: { wrap: true, wrapReverse: true, gap: 'small' } },
    { name: 'Flex end vertical', id: 'antd-flex', deps: ['button'], pixelShare: 0.08, props: { orientation: 'vertical', align: 'end', gap: 'large' } },
    { name: 'Flex stretch vertical', id: 'antd-flex', deps: ['button'], pixelShare: 0.08, width: 200, props: { orientation: 'vertical', gap: 'small' } },
    { name: 'Row', id: 'antd-row', deps: ['antd-text', 'antd-col'], pixelShare: 0.08, width: 600, props: { gutter: 'medium' } },
    { name: 'Row breakpoints', id: 'antd-row', deps: ['antd-text', 'antd-col'], pixelShare: 0.08, width: 400, props: { gutterXs: 'large', justifyXs: 'center', alignXs: 'middle' } },
    { name: 'Row middle center', id: 'antd-row', deps: ['antd-text', 'antd-col'], pixelShare: 0.08, width: 400, props: { justify: 'center', align: 'middle' } },
    { name: 'Row space between', id: 'antd-row', deps: ['antd-text', 'antd-col'], pixelShare: 0.08, width: 400, props: { justify: 'space-between', gutter: 'small' } },
    { name: 'Row offset push order', id: 'antd-row', deps: ['antd-text', 'antd-col'], pixelShare: 0.08, width: 480, props: { gutter: 'medium' }, childProps: [{ span: 6, offset: 4, order: 2 }, { span: 8, push: 2, order: 1 }] },
    { name: 'Row breakpoints', id: 'antd-row', deps: ['antd-text', 'antd-col'], pixelShare: 0.08, width: 800, props: { gutter: 'medium' }, childProps: [{ span: 24, spanMd: 6, offsetSm: 2 }, { span: 24, spanSm: 10 }] },
    { name: 'Row flex', id: 'antd-row', deps: ['antd-text', 'antd-col'], pixelShare: 0.08, width: 600, props: { gutter: 'medium' }, childProps: [{ flex: '100px' }, { flex: 'auto' }] },
    { name: 'Row flex grow', id: 'antd-row', deps: ['antd-text', 'antd-col'], pixelShare: 0.08, width: 600, childProps: [{ flex: '2' }, { flex: '3' }] },
    { name: 'Row responsive all', id: 'antd-row', deps: ['antd-text', 'antd-col'], pixelShare: 0.08, width: 800, props: { gutter: 'medium' }, childProps: [{ spanMd: 8, orderMd: 2, pushSm: 2 }, { flexMd: '100px', orderSm: 1 }] },
    { name: 'Row hidden column', id: 'antd-row', deps: ['antd-text', 'antd-col'], pixelShare: 0.08, width: 600, props: { gutter: 'medium' }, childProps: [{ spanSm: 0 }] },
    { name: 'Space wrap', id: 'antd-space', deps: ['button'], pixelShare: 0.08, width: 200, props: { wrap: true, rowSize: 'lg' } },
    { name: 'Breadcrumb', id: 'antd-breadcrumb', deps: ['antd-breadcrumb-item'] },
    // Batch of 2026-12-22 (tests written, not yet run in a browser; unit tests only before). Pixel shares start at the text default: raise one only for text anti-aliasing, as the cases above.
    // Pinned columns, Fixed layout and Always show scrollbar of the Table are Play and export only (the canvas draws every column in place), so they are not compared here.
    { name: 'Input OTP', id: 'antd-input-otp', deps: ['antd-code-cell'] },
    { name: 'Input OTP separator', id: 'antd-input-otp', deps: ['antd-code-cell'], props: { value: '123', separator: '-' }, pixelShare: 0.06 },
    { name: 'Filter Bar', id: 'antd-filter-bar', deps: ['antd-segment', 'antd-segmented', 'checkbox', 'icon-button', ...['antd-day-cell', 'antd-calendar-row', 'antd-calendar', 'button', 'antd-link', 'antd-time-option', 'antd-time-panel', 'antd-date-picker']] },
    { name: 'Select prefix', id: 'antd-select', deps: ['antd-select-option'], props: { hasPrefix: true, prefixText: 'User' } },
    { name: 'Select prefix icon', id: 'antd-select', deps: ['antd-select-option'], props: { hasPrefix: true, prefixKind: 'icon' } },
    { name: 'Select search', id: 'antd-select', deps: ['antd-select-option'], props: { showSearch: true } },
    { name: 'Select multiple', id: 'antd-select', deps: ['antd-tag', 'antd-select-option'], props: { mode: 'multiple' } },
    { name: 'Select multiple chosen', id: 'antd-select', deps: ['antd-tag', 'antd-select-option'], props: { mode: 'multiple' }, childBox: 'optionsBox', childProps: [{ active: true }, { active: true }], pixelShare: 0.08 },
    { name: 'Select multiple over the count', id: 'antd-select', deps: ['antd-tag', 'antd-select-option'], props: { mode: 'multiple', maxTagCount: 1, maxTagTextLength: 3 }, childBox: 'optionsBox', childProps: [{ active: true }, { active: true }], pixelShare: 0.08 },
    { name: 'Select multiple wrapped', id: 'antd-select', deps: ['antd-tag', 'antd-select-option'], props: { mode: 'multiple' }, childBox: 'optionsBox', childProps: [{ active: true, label: 'A rather long option label' }, { active: true, label: 'Another long option label' }], pixelShare: 0.08 },
    { name: 'Select group heading', id: 'antd-select-option', deps: [], props: { label: 'Asia', heading: true } },
    { name: 'Autocomplete', id: 'antd-autocomplete', deps: ['antd-select-option'] },
    { name: 'Picker Presets', id: 'antd-picker-presets', deps: ['antd-picker-preset'], pixelShare: 0.08 },
    { name: 'Cascader', id: 'antd-cascader', deps: ['antd-cascader-option'] },
    { name: 'Cascader multiple', id: 'antd-cascader', deps: ['checkbox', 'antd-tag', 'antd-cascader-option'], props: { multiple: true } },
    { name: 'Cascader Option checkable', id: 'antd-cascader-option', deps: ['checkbox'], props: { checkable: true } },
    { name: 'Anchor', id: 'antd-anchor', deps: ['antd-anchor-link'], frameFill: true },
    { name: 'Anchor horizontal', id: 'antd-anchor', deps: ['antd-anchor-link'], props: { direction: 'horizontal' }, frameFill: true, pixelShare: 0.08 },
    { name: 'Leaderboard', id: 'antd-leaderboard', deps: ['antd-avatar', 'antd-leaderboard-entry'] },
    { name: 'Goal Card', id: 'antd-goal-card', deps: ['antd-tag', 'antd-progress'] },
    { name: 'Chart column', id: 'antd-chart', pixelShare: 0.04, deps: [] },
    { name: 'Chart pie', id: 'antd-chart', pixelShare: 0.04, deps: [], props: { type: 'pie' } },
    { name: 'Chart line', id: 'antd-chart', pixelShare: 0.04, deps: [], props: { type: 'line' } },
    { name: 'Tab badge', id: 'antd-tab', pixelShare: 0.06, deps: ['antd-badge'], props: { hasBadge: true } },
    // The same components with their optional parts on.
    { name: 'Statistic success', id: 'antd-statistic', deps: [], props: { status: 'success', hasPrefix: true, prefixText: '+', value: '11.28', precision: 2, hasSuffix: true, suffixText: '%' } },
    // A format of whole days only, so the text Play ticks stays the same while it is measured; a text-only component carries the text rasterizer's residual (as Text does).
    { name: 'Statistic countdown', id: 'antd-statistic', deps: [], props: { title: 'Countdown', timer: 'countdown', value: '172830', format: 'D [days]' }, pixelShare: 0.08 },
    { name: 'Filter Bar with parts', id: 'antd-filter-bar', deps: ['antd-segment', 'antd-segmented', 'checkbox', 'icon-button', 'antd-day-cell', 'antd-calendar-row', 'antd-calendar', 'button', 'antd-link', 'antd-time-option', 'antd-time-panel', 'antd-date-picker'], props: { description: 'Sales', withDateRange: true, withCompare: true, withRefresh: true } },
    // antd's modes and the activity feed form: an Avatar for a dot.
    ...['right', 'alternate'].map(mode => ({ name: `Timeline ${mode}`, id: 'antd-timeline', deps: ['antd-timeline-item'], pixelShare: 0.08, props: { mode } })),
    { name: 'Timeline pending', id: 'antd-timeline', deps: ['antd-timeline-item'], pixelShare: 0.08, props: { pending: true } },
    { name: 'Timeline Item label', id: 'antd-timeline-item', deps: [], pixelShare: 0.08, props: { label: '2015-09-01', description: 'Create a site' } },
    { name: 'Timeline Item avatar', id: 'antd-timeline-item', deps: ['antd-avatar'], pixelShare: 0.08, props: { customDot: true, description: 'Commented on the design' } },
    { name: 'Timeline Item long', id: 'antd-timeline-item', deps: [], pixelShare: 0.08, props: { description: 'Create a services site with a very long description that has to wrap onto several lines' } },
    { name: 'Timeline Item long label', id: 'antd-timeline-item', deps: [], pixelShare: 0.08, props: { label: '2015-09-01', description: 'Create a services site with a very long description that has to wrap onto several lines' } },
    { name: 'Timeline Item long right', id: 'antd-timeline-item', deps: [], pixelShare: 0.08, props: { mode: 'right', description: 'Create a services site with a very long description that has to wrap onto several lines' } },
    { name: 'Spin percent', id: 'antd-spin', deps: [], props: { percent: 40, tip: 'Loading' }, pixelShare: 0.08 },
    { name: 'List loading', id: 'list', deps: ['antd-list-item', 'antd-divider', 'antd-pagination-item', 'antd-pagination', 'antd-skeleton'], props: { loading: true }, pixelShare: 0.08 },
    { name: 'List load more', id: 'list', deps: ['antd-avatar', 'antd-link', 'button', 'antd-list-item', 'antd-divider', 'antd-pagination-item', 'antd-pagination', 'antd-skeleton'], props: { hasLoadMore: true }, pixelShare: 0.08, frameFill: true },
    { name: 'List Item extra', id: 'antd-list-item', deps: ['antd-avatar', 'antd-link', 'button'], props: { hasExtra: true }, pixelShare: 0.08 },
    { name: 'List Item vertical', id: 'antd-list-item', deps: ['antd-avatar', 'antd-link', 'button'], props: { itemLayout: 'vertical', hasAvatar: true, hasActions: true, description: 'A description' }, pixelShare: 0.08 },
    { name: 'Breadcrumb Item menu', id: 'antd-breadcrumb-item', deps: ['antd-menu-item'], props: { hasMenu: true }, pixelShare: 0.08 },
    { name: 'Card tabs', id: 'antd-card', deps: ['button', 'antd-link', 'icon-button', 'antd-skeleton', 'antd-badge', 'antd-tab', 'antd-tab-pane', 'antd-tabs'], props: { hasTabs: true }, pixelShare: 0.08, frameFill: true },
    { name: 'Dialog loading', id: 'antd-dialog', deps: ['button', 'antd-skeleton'], props: { loading: true }, pixelShare: 0.08 },
    { name: 'Table plain header, numbers, highlight', id: 'antd-table', deps: ['antd-tag', 'antd-rate-star', 'antd-rate', 'antd-cell-value', 'antd-table-cell', 'antd-table-row'], props: { plainHeader: true, rowNumbers: true, highlightRows: 1 } },
    { name: 'Table pagination', id: 'antd-table', deps: [...['antd-tag', 'antd-rate-star', 'antd-rate', 'antd-cell-value', 'antd-table-cell', 'antd-table-row'], 'antd-pagination-item', 'antd-pagination'], props: { hasPagination: true }, frameFill: true },
];

/** A second instance of the component inside its own box slot (a Compact in a Compact): before the case's props with `nestFirst`, else after them. */
async function nestInside(page, c, id, early) {
    if (!c.nest || !!c.nestFirst !== early) return;
    await page.evaluate(([id, item]) => {
        const { doc } = window.midas, box = doc.descendants(id).find(n => n.behavior?.group === 'items');
        window.midas.instantiate(doc.get(id).sourceId, null, box, { keepSelection: true });
        // An item of its own for the inner one when the case names it: an empty box keeps room on the canvas only.
        const inner = doc.children(box.id).at(-1), items = item && doc.descendants(inner.id).find(n => n.behavior?.group === 'items');
        if (item && doc.children(items.id).length === 0) window.midas.instantiate(doc.data.pages.flatMap(p => p.nodes).find(n => n.component && n.behavior?.templateId === item).id, null, items, { keepSelection: true });
    }, [id, c.nestItem]);
    await settle(page, 6);
}

for (const c of CASES) {
    test(`${c.name} measures the same on the canvas and in Play at every Size, within 0.5px`, { skip: c.skip }, async t => {
        const stop = await ensureDevServers();
        t.after(stop);
        mkdirSync(ARTIFACTS, { recursive: true });
        const browser = await launchBrowser();
        t.after(() => browser.close());
        const { page, errors } = await openImportedFile(browser, isolatedStage({ name: `parity-${c.name.replace(/\W+/g, '-').toLowerCase()}.midas`, allIcons: true }));

        for (const dep of c.deps) await templateAlone(page, dep, { name: dep });
        const id = await templateAlone(page, c.id, { name: c.name });
        await nestInside(page, c, id, true);
        // In a frame of its own, as the Design tab places it: Play starts at the frame that holds the selection, and a loose instance has none.
        // The component sits in the middle of its frame, so Play's header does not cover it when the screenshot is taken.
        // A component with a transparent part over the frame (a Table's Pagination) gets a white frame (`frameFill`): the canvas stage behind it is grey, and Play's backdrop
        // is taken from the shot's corner, which such a component covers with its own colour.
        await page.evaluate(([id, white, width]) => window.midas.transaction('Frame the component', () => {
            const doc = window.midas.doc; const inst = doc.get(id);
            // A component that fills its frame (a Step) is measured in a narrower one (`frameWidth`): past the canvas's width the panels cover it.
            const w = width ?? Math.max(960, Math.round(inst.w) + 600), h = Math.max(360, Math.round(inst.h) + 480);
            const fills = white ? [{ type: 'solid', color: '#ffffff', opacity: 1, visible: true }] : [];
            const frame = doc.add({ id: `parity-frame-${id}`, type: 'frame', name: 'Parity', parentId: null, x: 0, y: 0, w, h, fills, clip: true, component: false, visible: true, opacity: 1 });
            inst.parentId = frame.id; inst.x = Math.round((w - inst.w) / 2); inst.y = Math.round((h - inst.h) / 2); doc.refresh(); doc.touch(inst); // rebuilds the child index, as instantiate does
        }), [id, c.frameFill === true, c.frameWidth ?? null]);
        await settle(page, 4);
        for (const [name, value] of Object.entries(c.props ?? {})) {
            await page.evaluate(id => window.midas.select([id]), id);
            await setProp(page, name, value);
        }
        // A variable prop the case sets by its mode's name (a Max Color preset).
        for (const [name, label] of Object.entries(c.modes ?? {})) {
            await page.evaluate(id => window.midas.select([id]), id);
            await page.locator('#inspector-tab-behavior').click();
            await page.locator(`[data-bp-prop="${name}"]`).first().selectOption({ label });
            await settle(page, 4);
        }
        await nestInside(page, c, id, false);
        // The props of the instances a box slot holds, by place (a Row's Cols).
        for (const [index, props] of (c.childProps ?? []).entries()) {
            const child = await page.evaluate(([id, index, name]) => { const doc = window.midas.doc; const box = doc.descendants(id).find(n => (name ? n.name === name : n.columnRow)); return doc.children(box.id)[index].id; }, [id, index, c.childBox ?? null]);
            for (const [name, value] of Object.entries(props)) {
                await page.evaluate(id => window.midas.select([id]), child);
                await setProp(page, name, value);
            }
        }
        await settle(page, 4);
        if (c.width) {
            // Selected, as a designer resizes it: an instance keeps a change as its override only on a selected layer.
            await page.evaluate(id => window.midas.select([id]), id);
            await page.evaluate(([id, w]) => window.midas.transaction('Narrow the component', () => { const inst = window.midas.doc.get(id); inst.w = w; inst.layoutSizingH = 'fixed'; window.midas.doc.touch(inst); }), [id, c.width]);
            await settle(page, 4);
        }

        const master = await page.evaluate(id => window.midas.doc.get(window.midas.doc.get(id).sourceId), id);
        const sizeColl = master.behavior.variables.size;
        // A case may measure some Sizes only (`sizes`): a fullscreen Calendar from md up is wider than the window, which makes Play scale it.
        const modes = sizeColl ? (await page.evaluate(sizeColl => window.midas.doc.data.variables.collections.find(x => x.id === sizeColl).modes, sizeColl)).filter(m => !c.sizes || c.sizes.includes(m.name)) : [null];

        const failures = [];
        // A popup's placement is a prop: each placement the case lists is set, then every Size is measured with it.
        for (const placement of c.placements ?? [null]) {
            if (placement) {
                await page.evaluate(id => window.midas.select([id]), id);
                await setProp(page, 'placement', placement);
                await settle(page, 4);
            }
            for (const mode of modes) {
                if (mode) {
                    if (c.childBox) await page.evaluate(id => window.midas.select([id]), id);
                    await page.locator('[data-inspector-tab="design"]').click();
                    await page.selectOption(`select[data-var-mode="${sizeColl}"]`, mode.id);
                    await page.evaluate(() => document.fonts.ready);
                    await settle(page, 6);
                }
                // A component that grows with its Size or its props (a Result with content at xl) would be clipped by the frame it was framed in at its first size:
                // the frame takes the room it needs, no more (a frame taller than the window makes Play scale it).
                const grown = await page.evaluate(id => window.midas.transaction('Fit the frame', () => {
                    const doc = window.midas.doc, inst = doc.get(id), frame = doc.get(inst.parentId);
                    if (inst.y + inst.h + 60 <= frame.h) return false;
                    frame.h = Math.round(inst.h + 120); inst.y = 60; doc.touch(frame); doc.touch(inst);
                    return true;
                }), id);
                if (grown) await settle(page, 6);
                const label = `${c.name}${placement ? ' ' + placement : ''} ${mode?.name ?? 'default'}`;
                const pair = `pair-${c.id}${c.props ? '-' + c.name.replace(/\W+/g, '-').toLowerCase() : ''}${placement ? '-' + placement : ''}-${(mode?.name ?? 'default').toLowerCase()}`;
                const m = await measurePair(page, browser, id, label, pair, { outline: false, matchBackdrop: c.matchBackdrop !== false, open: c.open ?? null, pixelShare: c.pixelShare });
                failures.push(...m.failures);
            }
        }
        assert.deepEqual(errors, [], 'console errors while measuring');
        assert.deepEqual(failures, [], 'canvas and Play differ');
    });
}
