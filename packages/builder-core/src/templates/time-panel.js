import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Time Panel (antd v6 time panel, date-picker/style/panel.js): three columns of Time Options (hours 00 to 23, minutes and seconds 00 to 59), each timeColumnWidth wide and
// timeColumnHeight high with a colorSplit line before it, and under them antd's footer (a colorSplit line, then Now as a link and OK as a small primary Button at the end).
// Each column is a numbered count box: its options are labelled by place, one is selected (exclusive in its column), and its height is fixed and clipped, so a long column shows
// part of its numbers. In Play a pick writes `HH:mm:ss` into the field the panel sits in, Now picks the current time and OK closes the popup (time-play.js).
// use12Hours (antd) labels the hours 12, 01 to 11 and adds an AM | PM column; the text is `hh:mm:ss AM`. Size sets the columns and the footer; md is antd's. Not built: scrolling a column to its selection, the room after a column's last number (antd's ::after), and a column's keys.

/** @type {TemplateSchema} */
export const TIME_PANEL = {
    id: 'antd-time-panel',
    name: 'Time Panel',
    element: { tag: 'div', attrs: { role: 'group', 'data-time-panel': '' }, blockClickProps: [], disabledTime: true },
    anatomy: [
        { id: 'columns', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start' },
        { id: 'hoursBox', kind: 'frame', parent: 'columns', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', clip: true },
        { id: 'minutesBox', kind: 'frame', parent: 'columns', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', clip: true, strokeSides: 'left' },
        { id: 'secondsBox', kind: 'frame', parent: 'columns', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', clip: true, strokeSides: 'left', managed: true, shownWhen: { prop: 'showSecond', is: true } },
        // antd's use12Hours: an AM | PM column after the seconds.
        { id: 'meridiemBox', kind: 'frame', parent: 'columns', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', strokeSides: 'left', managed: true, shownWhen: { prop: 'use12Hours', is: true } },
        { id: 'actionsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'end', counterAlign: 'center', fill: true, strokeSides: 'top' },
    ],
    icons: [],
    rootLayout: 'vertical',
    rootAlign: 'start',
    rootPrimaryAlign: 'start',
    props: {
        size: { source: 'variable', collection: 'Size', modes: SIZE_MODES, defaultMode: DEFAULT_SIZE_MODE, standard: true },
        // antd's use12Hours: the hours are 12, 01 to 11, and an AM | PM column follows the seconds.
        // Set by the picker that holds it (propagate): in its popup the panel is the popup's (antd), with no card of its own: no border, corner or fill.
        embedded: { source: 'literal', type: 'boolean', default: false },
        use12Hours: { source: 'literal', type: 'boolean', default: false },
        // Set by the picker's `format`: HH:mm has no seconds column.
        showSecond: { source: 'literal', type: 'boolean', default: true },
        hours: { source: 'literal', type: 'number', default: 24, derived: { map: { prop: 'use12Hours', values: { true: 12, false: 24 } } } },
        minutes: { source: 'literal', type: 'number', default: 60 },
        seconds: { source: 'literal', type: 'number', default: 60 },
        // antd's hourStep, minuteStep and secondStep: a column holds every step-th number (the counts follow).
        hourStep: { source: 'literal', type: 'number', default: 1 },
        minuteStep: { source: 'literal', type: 'number', default: 1 },
        secondStep: { source: 'literal', type: 'number', default: 1 },
        hourCount: { source: 'literal', type: 'number', default: 24, derived: { pages: { total: 'hours', size: 'hourStep' } } },
        minuteCount: { source: 'literal', type: 'number', default: 60, derived: { pages: { total: 'minutes', size: 'minuteStep' } } },
        secondCount: { source: 'literal', type: 'number', default: 60, derived: { pages: { total: 'seconds', size: 'secondStep' } } },
    },
    slots: [
        { id: 'hoursList', fillCounter: true, name: 'Hour', description: 'The hours', holds: 'instance', accepts: ['antd-time-option'], onlyAccepts: true, min: 1, showEmpty: true, layout: 'vertical', box: 'hoursBox', seed: [{ template: 'antd-time-option', follow: { size: 'size' } }], count: 'hourCount', numbered: { pad: 2, step: 'hourStep', zero: { when: 'use12Hours', label: '12' } }, selected: 'selected' },
        { id: 'minutesList', fillCounter: true, name: 'Minute', description: 'The minutes', holds: 'instance', accepts: ['antd-time-option'], onlyAccepts: true, min: 1, showEmpty: true, layout: 'vertical', box: 'minutesBox', seed: [{ template: 'antd-time-option', follow: { size: 'size' } }], count: 'minuteCount', numbered: { pad: 2, step: 'minuteStep' }, selected: 'selected' },
        { id: 'secondsList', fillCounter: true, name: 'Second', description: 'The seconds', holds: 'instance', accepts: ['antd-time-option'], onlyAccepts: true, min: 1, showEmpty: true, layout: 'vertical', box: 'secondsBox', seed: [{ template: 'antd-time-option', follow: { size: 'size' } }], count: 'secondCount', numbered: { pad: 2, step: 'secondStep' }, selected: 'selected' },
        { id: 'meridiemList', fillCounter: true, name: 'Meridiem', description: 'AM and PM', holds: 'instance', accepts: ['antd-time-option'], onlyAccepts: true, min: 1, showEmpty: true, layout: 'vertical', box: 'meridiemBox', seed: [{ template: 'antd-time-option', props: { label: 'AM', value: 'AM' }, follow: { size: 'size' } }, { template: 'antd-time-option', props: { label: 'PM', value: 'PM' }, follow: { size: 'size' } }], selected: 'selected' },
        // Now and OK: two Buttons, in that order (Now picks the current time, OK closes the popup).
        // antd's footer: Now is a link at the start (it takes the row, its text at the start) and OK a small primary Button at the end.
        { id: 'actions', name: 'Action', description: 'Now and OK', holds: 'instance', accepts: ['antd-link', 'button'], onlyAccepts: true, min: 0, max: 3, showEmpty: true, layout: 'horizontal', box: 'actionsBox', seed: [{ template: 'antd-link', props: { label: 'Now' }, fill: true, follow: { size: 'size' } }, { template: 'button', props: { label: 'OK' }, modes: { variant: 'solid', color: 'primary', size: 'sm' } }] },
    ],
    // Play reads the three columns and the actions by these classes.
    timePanel: { columns: ['hoursBox', 'minutesBox', 'secondsBox'], meridiem: 'meridiemBox', actions: 'actionsBox' },
    tokens: { fromSize: ['bg', 'bgEmbedded', 'borderWidthEmbedded', 'radiusEmbedded', 'border', 'borderWidth', 'radius', 'split', 'splitWidth', 'columnHeight', 'columnWidth', 'columnPad', 'footPadX', 'footPadY'] },
    tokenKinds: { bg: 'color', bgEmbedded: 'color', borderWidthEmbedded: 'length', radiusEmbedded: 'length', border: 'color', borderWidth: 'length', radius: 'length', split: 'color', splitWidth: 'length', columnHeight: 'length', columnWidth: 'length', columnPad: 'length', footPadX: 'length', footPadY: 'length' },
    // antd v6 at md: a column timeColumnWidth (controlHeightLG x 1.4) wide and timeColumnHeight (8 cells of 28) high, marginXXS inside it, a colorSplit line before it; the footer
    // under a colorSplit line, paddingSM across, high enough for a small Button and its margins.
    tokenRoles: {
        bg: 'bg',
        bgEmbedded: 'transparent', borderWidthEmbedded: 'border-width-none', radiusEmbedded: 'radius-none',
        border: 'border-secondary',
        borderWidth: 'border-width',
        radius: roleLadder(['radius-sm', 'radius', 'radius-lg', 'radius-lg', 'radius-xl']),
        split: 'split',
        splitWidth: 'border-width',
        columnHeight: spaceLadder([160, 192, 224, 240, 288]),
        columnWidth: spaceLadder([40, 48, 56, 64, 72]),
        columnPad: spaceLadder([2, 3, 4, 4, 6]),
        footPadX: spaceLadder([8, 10, 12, 14, 16]),
        footPadY: spaceLadder([4, 6, 9, 10, 12]),
    },
    persistentStates: { embedded: { prop: 'embedded', marker: true, tokens: { bg: 'bgEmbedded', borderWidth: 'borderWidthEmbedded', radius: 'radiusEmbedded' } } },
    previewStates: {},
    statePseudo: { embedded: '[data-embedded]' },
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius' },
        ...Object.fromEntries(['hoursBox', 'minutesBox', 'secondsBox', 'meridiemBox'].map(id => [id, { width: 'columnWidth', height: 'columnHeight', paddingX: 'columnPad', paddingY: 'columnPad', ...(id === 'hoursBox' ? {} : { stroke: 'split', strokeWidth: 'splitWidth' }) }])),
        actionsBox: { stroke: 'split', strokeWidth: 'splitWidth', paddingX: 'footPadX', paddingY: 'footPadY' },
    },
    events: [],
};
