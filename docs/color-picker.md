# ColorPicker (Tahap 8 item 31, antd ColorPicker)

Status (2026-12-30): slice 1 built (the colour value). Slices 2 to 4 not built.

Defaults taken while the user was away (antd's):

- Trigger: colour block, `showText`, `format` hex | rgb | hsb, `disabled`, Size xs..xl (antd small, middle, large).
- Panel (the pickers' popup panel): saturation palette, hue and alpha sliders (`disabledAlpha`), preview block, format input, `allowClear`, `presets`; `trigger` click | hover.
- `value` is user content (a hex text), not a variable, as an Image's `src`; empty is antd's cleared colour.
- Not planned in the first build: `mode` gradient, `panelRender`.

Slices:

1. `behavior-engine/color-value.js`: parse and format (hex, rgb, hsb). Done.
2. Template `antd-color-picker` with its registry, Design System page and canvas/Play parity; needs a generic node field that writes a solid fill from a text prop.
3. Play: drag the palette and sliders, pick a preset, clear.
4. Export: `value`, `defaultValue`, `onChange`, `onChangeComplete`, `open`.
