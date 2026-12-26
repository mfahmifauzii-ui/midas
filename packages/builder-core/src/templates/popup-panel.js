// antd's popup panel, one look for every floating panel (the Select, Cascader, TreeSelect and AutoComplete lists, the Dropdown menu, Popover, Popconfirm, a Table column's
// filter, the pickers): colorBgElevated, borderRadiusLG at md, boxShadowSecondary and no border. A template spreads these into its tokens, roles and the display of its
// popup box; its own padding is the panel padding token it names.
import { roleLadder } from './size-modes.js';

/** The panel's tokens and their kinds (the padding is the template's own). */
export const PANEL_KINDS = { panelBg: 'color', panelRadius: 'length', panelShadow: 'effect' };
export const PANEL_TOKENS = Object.keys(PANEL_KINDS);
export const PANEL_ROLES = {
    panelBg: 'bg-elevated',
    panelRadius: roleLadder(['radius-sm', 'radius', 'radius-lg', 'radius-lg', 'radius-xl']),
    panelShadow: 'shadow-float',
};

/**
 * The display of a popup box: the panel's fill, corner and shadow, padded by a token of the template.
 * @param {string} [padding]
 */
export const panelDisplay = padding => ({ fill: 'panelBg', radius: 'panelRadius', shadow: 'panelShadow', ...(padding ? { paddingX: padding, paddingY: padding } : {}) });
