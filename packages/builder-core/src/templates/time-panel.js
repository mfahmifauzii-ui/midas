import { DEFAULT_SIZE_MODE, SIZE_MODES, roleLadder, spaceLadder } from './size-modes.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Time Panel (Modula WDS time picker panel): three columns of Time Options (hours 00 to 23, minutes and seconds 00 to 59) and, under them, the actions (Now and OK, Buttons).
// Each column is a numbered count box: its options are labelled by place, one is selected (exclusive in its column), and its height is fixed and clipped, so a long column shows
// part of its numbers. In Play a pick writes `HH:mm:ss` into the field the panel sits in, Now picks the current time and OK closes the popup (time-play.js).
// use12Hours (antd) labels the hours 12, 01 to 11 and adds an AM | PM column; the text is `hh:mm:ss AM`. Size sets the column height, the padding and the divider. Not built: scrolling a column to its selection, and a column's keys.

/** @type {TemplateSchema} */
export const TIME_PANEL = {
    id: 'antd-time-panel',
    name: 'Time Panel',
    element: { tag: 'div', attrs: { role: 'group', 'data-time-panel': '' }, blockClickProps: [] },
    anatomy: [
        { id: 'columns', kind: 'frame', layout: 'horizontal', primaryAlign: 'start', counterAlign: 'start' },
        { id: 'hoursBox', kind: 'frame', parent: 'columns', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', clip: true },
        { id: 'minutesBox', kind: 'frame', parent: 'columns', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', clip: true },
        { id: 'secondsBox', kind: 'frame', parent: 'columns', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', clip: true },
        // antd's use12Hours: an AM | PM column after the seconds.
        { id: 'meridiemBox', kind: 'frame', parent: 'columns', layout: 'vertical', primaryAlign: 'start', counterAlign: 'start', managed: true, shownWhen: { prop: 'use12Hours', is: true } },
        { id: 'actionsBox', kind: 'frame', layout: 'horizontal', primaryAlign: 'end', counterAlign: 'center', fill: true },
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
        { id: 'hoursList', name: 'Hour', description: 'The hours', holds: 'instance', accepts: ['antd-time-option'], onlyAccepts: true, min: 1, showEmpty: true, layout: 'vertical', box: 'hoursBox', seed: [{ template: 'antd-time-option', follow: { size: 'size' } }], count: 'hourCount', numbered: { pad: 2, step: 'hourStep', zero: { when: 'use12Hours', label: '12' } }, selected: 'selected' },
        { id: 'minutesList', name: 'Minute', description: 'The minutes', holds: 'instance', accepts: ['antd-time-option'], onlyAccepts: true, min: 1, showEmpty: true, layout: 'vertical', box: 'minutesBox', seed: [{ template: 'antd-time-option', follow: { size: 'size' } }], count: 'minuteCount', numbered: { pad: 2, step: 'minuteStep' }, selected: 'selected' },
        { id: 'secondsList', name: 'Second', description: 'The seconds', holds: 'instance', accepts: ['antd-time-option'], onlyAccepts: true, min: 1, showEmpty: true, layout: 'vertical', box: 'secondsBox', seed: [{ template: 'antd-time-option', follow: { size: 'size' } }], count: 'secondCount', numbered: { pad: 2, step: 'secondStep' }, selected: 'selected' },
        { id: 'meridiemList', name: 'Meridiem', description: 'AM and PM', holds: 'instance', accepts: ['antd-time-option'], onlyAccepts: true, min: 1, showEmpty: true, layout: 'vertical', box: 'meridiemBox', seed: [{ template: 'antd-time-option', props: { label: 'AM', value: 'AM' }, follow: { size: 'size' } }, { template: 'antd-time-option', props: { label: 'PM', value: 'PM' }, follow: { size: 'size' } }], selected: 'selected' },
        // Now and OK: two Buttons, in that order (Now picks the current time, OK closes the popup).
        { id: 'actions', name: 'Action', description: 'Now and OK', holds: 'instance', accepts: ['button'], onlyAccepts: true, min: 0, max: 3, showEmpty: true, layout: 'horizontal', box: 'actionsBox', seed: [{ template: 'button', props: { label: 'Now' }, follow: { size: 'size' } }, { template: 'button', props: { label: 'OK' }, follow: { size: 'size' } }] },
    ],
    // Play reads the three columns and the actions by these classes.
    timePanel: { columns: ['hoursBox', 'minutesBox', 'secondsBox'], meridiem: 'meridiemBox', actions: 'actionsBox' },
    tokens: { fromSize: ['bg', 'bgEmbedded', 'borderWidthEmbedded', 'radiusEmbedded', 'border', 'borderWidth', 'radius', 'columnHeight', 'columnWidth', 'padding', 'gap'] },
    tokenKinds: { bg: 'color', bgEmbedded: 'color', borderWidthEmbedded: 'length', radiusEmbedded: 'length', border: 'color', borderWidth: 'length', radius: 'length', columnHeight: 'length', columnWidth: 'length', padding: 'length', gap: 'length' },
    tokenRoles: {
        bg: 'bg',
        bgEmbedded: 'transparent', borderWidthEmbedded: 'border-width-none', radiusEmbedded: 'radius-none',
        border: 'border-secondary',
        borderWidth: 'border-width',
        radius: roleLadder(['radius-sm', 'radius', 'radius-lg', 'radius-lg', 'radius-xl']),
        // A column shows a few of its options: the rest is clipped.
        columnHeight: spaceLadder([96, 200, 200, 200, 200]),
        columnWidth: spaceLadder([56, 64, 72, 96, 96]),
        padding: spaceLadder([4, 6, 8, 10, 12]),
        gap: spaceLadder([4, 6, 8, 10, 12]),
    },
    persistentStates: { embedded: { prop: 'embedded', marker: true, tokens: { bg: 'bgEmbedded', borderWidth: 'borderWidthEmbedded', radius: 'radiusEmbedded' } } },
    previewStates: {},
    statePseudo: { embedded: '[data-embedded]' },
    parts: [],
    playOnly: [],
    display: {
        root: { fill: 'bg', stroke: 'border', strokeWidth: 'borderWidth', radius: 'radius', paddingX: 'padding', paddingY: 'padding', gap: 'gap' },
        columns: { gap: 'gap' },
        hoursBox: { width: 'columnWidth', height: 'columnHeight' },
        minutesBox: { width: 'columnWidth', height: 'columnHeight' },
        secondsBox: { width: 'columnWidth', height: 'columnHeight' },
        meridiemBox: { width: 'columnWidth' },
        actionsBox: { gap: 'gap' },
    },
    events: [],
};
