// Joined controls (antd Space.Compact): the corners where two items of a joined box meet are square.

/**
 * The corners to square of item `index` of `count`, as indexes of cornerRadii (top-left, top-right, bottom-right, bottom-left).
 * @param {number} index
 * @param {number} count
 * @param {boolean} vertical the items stack top to bottom
 * @returns {number[]}
 */
export function joinedCorners(index, count, vertical) {
    const start = vertical ? [0, 1] : [0, 3], end = vertical ? [2, 3] : [1, 2];
    return [...(index > 0 ? start : []), ...(index < count - 1 ? end : [])].sort((a, b) => a - b);
}
