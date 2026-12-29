import { spaceLadder } from './size-modes.js';
import { SELECT } from './select.js';

/** @typedef {import('./schema.js').TemplateSchema} TemplateSchema */

// Cascader (antd Cascader): the Select's trigger and popup, with the options of every level in one flat list of Cascader Option instances (each with its Level, 1 to 3). In Play the popup is a
// row of columns, one per level: the first level shows always, a choice shows its children in the next column, and a choice with no children closes the popup. The trigger's text is the chosen path
// joined by " / ", or a placeholder. On the canvas the list is one column in order and the active options are the path (the designer sets them). changeOnSelect (antd's) lets a parent be the value; showSearch finds whole paths; multiple checks options (Play). Not built: showCheckedStrategy SHOW_CHILD,
// a data source, lazy loading, the export's columns.

/** @type {TemplateSchema} */
export const CASCADER = {
    ...SELECT,
    element: { ...SELECT.element, expandIcon: 'option', panel: true },
    id: 'antd-cascader',
    name: 'Cascader',
    // Its own many: the chosen path, not antd's mode.
    props: {
        ...Object.fromEntries(Object.entries(SELECT.props).filter(([name]) => !['mode', 'multi', 'chipped', 'searchable', 'tagging', 'maxCount', 'tokenSeparators'].includes(name))),
        // The Select's chips stand while multiple: one Tag for each option, shown while its checkbox is checked (the canvas) or as the strategy says (Play, conduct.js).
        multi: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'multiple', is: true } } },
        chipped: { source: 'literal', type: 'boolean', default: false, derived: { when: { all: [{ prop: 'multi', is: true }, { prop: 'blank', is: false }] } } },
        maxTagCount: { ...SELECT.props.maxTagCount, visibleIf: { prop: 'multiple', is: true } },
        maxTagTextLength: { ...SELECT.props.maxTagTextLength, visibleIf: { prop: 'multiple', is: true } },
        // antd's showCheckedStrategy: a checked parent stands for its children (SHOW_PARENT), or the checked leaves stand (SHOW_CHILD).
        showCheckedStrategy: { source: 'literal', type: 'enum', options: ['parent', 'child'], labels: { parent: 'Show parent', child: 'Show child' }, default: 'parent', visibleIf: { prop: 'multiple', is: true } },
        // antd's changeOnSelect: each choice, a parent too, is the value; off, only a choice with no children is.
        changeOnSelect: { source: 'literal', type: 'boolean', default: false },
        // antd's expandTrigger: a parent opens its children on a click, or on hover too (Play and the export).
        expandTrigger: { source: 'literal', type: 'enum', options: ['click', 'hover'], default: 'click' },
        // antd's multiple: every option holds a checkbox, which is its pick; a parent's checks the options under it and follows them (Play, conduct.js), and the trigger lists what is checked.
        multiple: { source: 'literal', type: 'boolean', default: false },
        single: { source: 'literal', type: 'boolean', default: true, derived: { when: { prop: 'multiple', is: false } } },
        // antd's showSearch: the field finds whole paths (Play, cascade.js cascadeSearch).
        searchable: { source: 'literal', type: 'boolean', default: false, derived: { when: { prop: 'showSearch', is: true } } },
    },
    anatomy: SELECT.anatomy.map(a => (a.id === 'triggerText' ? { ...a, defaultText: 'Select' } : a)).map(a => JSON.parse(JSON.stringify(a))),
    slots: [...SELECT.slots.filter(slot => slot.chipsOf === undefined).map(slot => ({
        ...slot,
        description: 'The options of every level, in order',
        accepts: ['antd-cascader-option'],
        min: 1,
        start: 3,
        seed: [{ template: 'antd-cascader-option', props: { label: 'Option' }, follow: { size: 'size' } }],
        multiple: { separator: ' / ', empty: 'Select' },
        cascade: true,
        changeOnSelect: 'changeOnSelect',
        expandTrigger: 'expandTrigger',
        conduct: { unless: 'single', show: 'showCheckedStrategy' },
        propagate: { multiple: 'checkable' },
        // An option the options after it go deeper than shows antd's expand arrow.
        parentBy: { prop: 'expandable', level: 'level' },
    })),
    // The chips: on the canvas a chip shows while its option's checkbox is checked (`checkedBy`, the option's check slot).
    ...SELECT.slots.filter(slot => slot.chipsOf !== undefined).map(slot => ({ ...slot, description: 'The checked options of a multiple Cascader', checkedBy: 'check' }))],
    // antd v6's cascader menus (cascader/style/columns.js, index.js): each column at least controlItemWidth wide and dropdownHeight high, paddingXXS inside it, a colorSplit
    // line between two columns.
    tokens: { ...SELECT.tokens, fromSize: [...SELECT.tokens.fromSize, 'columnWidth', 'columnHeight', 'split'] },
    tokenKinds: { ...SELECT.tokenKinds, columnWidth: 'length', columnHeight: 'length', split: 'color' },
    tokenRoles: { ...SELECT.tokenRoles, columnWidth: spaceLadder([80, 96, 111, 120, 140]), columnHeight: spaceLadder([120, 140, 180, 200, 240]), split: 'split' },
    popups: SELECT.popups.map(({ tags, separators, maxCount, ...popup }) => ({ ...popup, closeOnPick: false, columns: 3, column: { width: 'columnWidth', height: 'columnHeight', line: 'split', lineWidth: 'borderWidth' } })),
};
