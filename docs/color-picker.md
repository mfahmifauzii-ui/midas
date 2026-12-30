# ColorPicker (Tahap 8 item 31, antd ColorPicker)

Status (2026-12-30): the colour value and the trigger are built (template `antd-color-picker`, parity passes at every Size). The popup panel, its Play behaviour and the export's state are not built.

Defaults taken while the user was away (antd's):

- Trigger: colour block, `showText`, `format` hex | rgb | hsb, `disabled`, Size xs..xl (antd small, middle, large).
- Panel (the pickers' popup panel): saturation palette, hue and alpha sliders (`disabledAlpha`), preview block, format input, `allowClear`, `presets`; `trigger` click | hover.
- `value` is user content (a hex text), not a variable, as an Image's `src`; empty is antd's cleared colour.
- Not planned in the first build: `mode` gradient, `panelRender`.

Slices:

1. `behavior-engine/color-value.js`: parse and format (hex, rgb, hsb). Done.
2. Trigger: done (node field `fillColor`, anatomy text `text.color`, export `colorRuntime.ts`).
3. Popup panel on the canvas, Play and export (saturation palette, hue and alpha sliders, preview, input, presets).
4. Play: drag the palette and sliders, pick a preset, clear.
5. Export: `value`, `defaultValue`, `onChange`, `onChangeComplete`, `open`.
