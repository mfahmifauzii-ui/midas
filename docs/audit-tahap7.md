# Audit Tahap 7 (item 30): komponen yang belum disebut di Tahap 1 sampai 7

Tanggal: 2026-12-25. Pembanding: API dan demo antd v5 dari dokumentasi antd. Sumber antd (`D:/antd-ref`) tidak ada di container ini, jadi daftar ini disusun dari API antd yang terdokumentasi dan prop template Midas yang terdaftar di registry (`packages/builder-core/src/behavior-engine/registry.js`). Sebelum mengerjakan satu baris, cocokkan lagi dengan `components/<nama>/index.en-US.md` dan folder `demo/` di antd-ref.

Pengecualian sama dengan definisi selesai (roadmap bagian 2): `className`, `style`, `prefixCls`, `classNames`, `styles`, `rootClassName`; demo `debug`, `_semantic`, `component-token`, `style-class`. Callback antd (`onChange` dan sejenisnya) dicatat hanya bila export belum melaporkannya.

Status (2026-12-28): ringkasan yang belum ada di bagian "Masih terbuka" (paling bawah). Audit selesai; urutan kerja 1 sampai 12 dibangun (2026-12-26 sampai 27), lalu cek tampilan terhadap source antd v6 per komponen (bagian Outline), selesai untuk semua komponen 2026-12-28. Selisih yang masih terbuka tertulis di kolom kanan tiap tabel.
- Selesai (2026-12-30): warna, jarak, radius dan ukuran font CSS export-only memakai variable Semantic (`semanticRootCss`); ukuran geometri antd (lebar/tinggi tetap) masih angka.
- Dari `code-review`: file `*-export.js` itu menulis bagian per komponen dan menambal teks hasil codegen; melanggar aturan "tanpa kode per komponen di engine". Belum dirombak.
- `showWeek`: diperiksa 2026-12-30, grid selalu mulai Senin, jadi minggu ISO sel pertama benar.
- Dari `code-review` 2026-12-30, diperiksa: lebar sider 80/240 adalah data template (`element.sider`, ukuran geometri antd), dan `sider.js` digerakkan atribut dari data itu; tabel halaman Design System memang data. `placeExamples` kini menerima contoh tanpa `nest`.
- Suite browser 2026-12-30: semua file lolos (dijalankan per file; `template-parity` 199 kasus dalam dua bagian). Ini menutup Tahap 7 item 30.
- Setelah perubahan CSS export, pustaka CSS dan contoh docs (2026-12-30): 8 file browser export, semua file parity, `spin-types-parity` dan `template-parity` (219 kasus) lolos.


## Form dan input

Catatan: kolom "Selisih dari antd" di tabel-tabel di bawah adalah catatan saat audit dan sebagian besar sudah ditutup. Yang berlaku ada di bagian "Masih terbuka".

Form (`antd-form`) selesai 2026-12-28: `layout`, `labelAlign`, `disabled`, `initialValues`, `onFinish`, `onFinishFailed`, `onValuesChange`, `name` di FormItem. `useForm` (instance), `onReset`, `scrollToFirstError`, `Form.List` (`FormList`), `requiredMark` di Form selesai di export 2026-12-29.


| Komponen (template) | Sudah ada | Selisih dari antd |
|---|---|---|
| Input (`input`) | variant (outlined, filled, borderless, underlined seperti v6, 2026-12-27), status, size, value, placeholder, min/maxLength, allowClear, showCount, prefix, suffix, disabled, readOnly; kind text, password, textarea (rows, autoSize, resize) | `addonBefore`/`addonAfter` lewat Space.Compact + Space Addon (antd v5 sendiri mengarahkan ke Space.Compact); `count` (strategy, max, exceedFormatter); Password `visibilityToggle` (selalu ada mata); `onPressEnter` dan `onClear` di export selesai (2026-12-28) |
| Search Field (`antd-search`) | Input disambung tombol search seperti antd, `enterButton`, `loading`, placeholder, allowClear, disabled (selesai 2026-12-26) | `onSearch` di export selesai (2026-12-28); tombol berteks (ganti Icon Button dengan Button di slot) |
| Autocomplete (`antd-autocomplete`) | Input family, daftar Select Option yang disaring di Play | `backfill`, `defaultActiveFirstOption`, `notFoundContent`, `filterOption`/`onSearch`/`onSelect` di export, isi TextArea, opsi berkelompok; export belum menyimpan state saran |
| Checkbox (`checkbox`) | checked, indeterminate, label, disabled, Color, Size | lengkap untuk prop antd; demo "check all" (Group + indeterminate) masuk halaman contoh situs docs (Tahap 9 item 41) |
| Radio (`radio`) dan Radio Group (`antd-radio-group`) | checked, label, disabled; Group: direction, disabled, options/value di export; Radio.Button `optionType`, `buttonStyle`, `block` (selesai 2026-12-26) | - |
| Switch (`switch`) | checked, loading, disabled, checkedChildren/unCheckedChildren (teks atau ikon), Size | lengkap untuk prop antd |
| Cascader (`antd-cascader`) | trigger dan popup Select, kolom per level, path dengan " / ", placeholder, clear, loading, placement | `changeOnSelect`, `showSearch` (path utuh) dan `multiple` (checkbox, induk mengikuti anak, chip, `showCheckedStrategy` parent dan child; di Play) selesai (2026-12-26); `expandTrigger: 'hover'` selesai (2026-12-28, Play dan export); `loadData`, `Cascader.Panel`; `displayRender` selesai (2026-12-28, export: `(labels) => ReactNode`, bukan untuk multiple); export menggambar `options` (kolom, search, multiple, chip) sejak 2026-12-26 |
| Date Picker (`antd-date-picker`) | trigger, popup Calendar + Time Panel, Appearance box/underline, Status, clear, min/maxDate | `picker` date, month, year dan `range` (RangePicker) selesai (2026-12-26); `picker` week dan quarter; `variant` outlined/filled/borderless/underlined dan `presets` (komponen Picker Presets di popup, selalu di kiri; klik preset jalan di Play dan export) selesai (2026-12-26); panel popup seperti antd (satu panel elevated dengan shadow, Calendar tanpa border sendiri) selesai (2026-12-26); `format`; `showTime` sebagai prop; `needConfirm`, `multiple` (`showNow` selesai 2026-12-27); `disabledDate` di export Calendar selesai (2026-12-28; export Date Picker belum meneruskannya) |
| Time Picker (`antd-time-picker`) | trigger, popup Time Panel, Appearance, Status, clear | `hourStep`/`minuteStep`/`secondStep` dan `use12Hours` (kolom AM/PM) selesai (2026-12-26); `format` HH:mm:ss | HH:mm selesai (2026-12-28; format lain belum), `showNow`, `RangePicker`, `disabledTime`; `variant` seperti Date Picker sudah ada |

## Data

| Komponen | Sudah ada | Selisih dari antd |
|---|---|---|
| Tag (`antd-tag`), Checkable Tag (`antd-checkable-tag`) | Color preset (warna status antd = preset success, info, danger, warning, neutral), Variant filled/solid/outlined, Size, icon, closable; CheckableTag checked dan disabled (selesai 2026-12-26) | ikon status antd dipilih designer lewat icon; grup CheckableTag tidak ada di antd v5; warna kustom (di luar preset, harus lewat variabel) |
| List (`list`, `antd-list-item`) | kotak List Item, separator, Size, disabled; item: title, description, leading/trailing | `header`, `footer` (teks), `bordered` selesai (2026-12-26); `pagination` selesai (2026-12-26); `itemLayout` selesai (2026-12-28, canvas, Play, export), `grid` selesai (2026-12-28, export: `column`, `gutter`; tanpa breakpoint `xs`..`xxl`); `loading`, `loadMore` dan List.Item `extra` selesai (2026-12-28) (List.Item `actions` dan Meta `avatar` selesai 2026-12-26) |
| Tree (`antd-tree`, `antd-tree-node`) | daftar datar dengan Level, chevron, lipat di Play, checkable, selected | `multiple`, `showLine` dan `checkStrictly` (centang induk mengikuti anak, di Play) selesai (2026-12-26); `showIcon` selesai (2026-12-28, ikon bawaan file, diganti per node), `blockNode`, `draggable` (Play), garis leluhur dan `directory` (ikon folder/file, baris terpilih penuh) selesai di canvas, Play dan export (2026-12-29); belum: `defaultExpandAll`/mulai terlipat, `loadData` (sudah di TreeSelect) |
| Calendar (`antd-calendar`) | bulan dan tahun, nilai, range, min/max, hari ini | `fullscreen` dan header Select bulan/tahun selesai (2026-12-27); `cellRender` (isi sel, Tahap 8 "Calendar jadwal"), `headerRender` kustom, `showWeek` (`validRange` sudah ada sebagai `minDate`/`maxDate`) |
| Descriptions | sudah di Tahap 2 | - |
| Empty (`antd-empty`) | ikon default, deskripsi, aksi | `image` simple selesai (2026-12-26: gambar lebih kecil dan lebih terang); `imageStyle` |
| Typography: Text, Title, Paragraph, Link | type, strong, italic, underline, delete, code, mark, disabled; Title level 1 sampai 5; Paragraph ellipsis, rows, expandable, copyable; Link href | `keyboard` dan Link `target` selesai (2026-12-26; keyboard memakai kotak code, tepi bawah kbd yang lebih tebal belum); `editable`; `copyable` dan `ellipsis` di Text dan Title selesai (2026-12-26); ellipsis `suffix`, `tooltip`, `symbol`, expandable `collapsible` |

## Feedback dan overlay

| Komponen | Sudah ada | Selisih dari antd |
|---|---|---|
| Alert (`antd-alert`) | type, Variant, showIcon, title, description, action, closable, banner, Size | antd tidak punya Variant (tambahan Midas, tetap); `onClose` di export sudah ada; `afterClose` selesai (2026-12-28, export); demo banner loop (marquee) masuk Tahap 9 item 41 |
| Dialog / Modal (`antd-dialog`) | title, closable, close icon, description, footer (slot Button), closeOnEsc, Size; buka dan tutup lewat overlay Prototype | `okText`, `cancelText`, `okType`, `confirmLoading` selesai (2026-12-26: Cancel dan OK Button asli di footer, keduanya menutup dialog); `open`, `centered`, `mask`, `maskClosable`, `onOk` selesai di export (2026-12-28), `loading` selesai (2026-12-28: Skeleton menggantikan body dan footer); `Modal.confirm/info/...` dan `useModal` |
| Spin (`antd-spin`) | spinning, type (dots, arc, ring), Color, Size | `tip` selesai (2026-12-26: baris di bawah indikator, root jadi kolom); `percent` selesai (2026-12-28; `'auto'` belum); `delay` di export selesai (2026-12-28); `fullscreen` selesai (2026-12-28: mask di belakang indikator putih, menutup jendela di export dan frame di Play; `spin-fullscreen.browser.test.mjs`); Spin yang membungkus isi (children diredupkan) |
| Tooltip (`antd-tooltip`) | trigger slot, bubble hover, placement, ikon depan, Size | `arrow`, `pointAtCenter`, `trigger`, `color` (preset) selesai (2026-12-26); latar colorBgSpotlight, padding 6 x 8, shadow seperti antd selesai (2026-12-26); `mouseEnterDelay`/`mouseLeaveDelay` selesai (2026-12-28: detik, 0,1 bawaan, Play dan export); `open` terkendali di export selesai (2026-12-28) |
| Popover (`antd-popover`) | Button trigger, panel judul, deskripsi, isi, aksi, placement | `arrow`, `pointAtCenter`, `trigger` selesai (2026-12-26, hover bawaan seperti antd); `open`/`onOpenChange` di export selesai (2026-12-28); `mouseEnterDelay`/`mouseLeaveDelay` selesai (2026-12-28) |
| Skeleton (`antd-skeleton`) | type text, paragraph, avatar, button, input, image, node; active; shape; block | `paragraph.rows` (1 sampai 6) dan `round` selesai (2026-12-26); lebar baris dan `title.width` selesai di export (2026-12-28); `loading` yang membungkus isi selesai (2026-12-28, export: `loading={false}` menggambar children) |

## Navigasi dan tata letak

| Komponen | Sudah ada | Selisih dari antd |
|---|---|---|
| Breadcrumb (`antd-breadcrumb`, item) | item dengan href, separator teks atau ikon, truncated dengan dropdown di Play | menu dropdown pada satu item dan `params` selesai di export (2026-12-28); canvas dan Play selesai 2026-12-29 (`hasMenu` pada item, terbuka saat hover) |
| Anchor (`antd-anchor`, link) | kolom link, ink di kiri, Size | `direction: 'horizontal'` selesai (2026-12-28); link bersarang; `affix`, `offsetTop`/`targetOffset` dan gulir ke target selesai di export (2026-12-28), di Play ada di Tahap 8 item 40 |
| Layout (`antd-layout`, Header/PageHeader, Content, Footer, Sider via Menu) | slot header, sider, footer; Sider Theme, logo | Sider `collapsed` selesai (2026-12-26, lewat inlineCollapsed Menu; logo ikut menyempit di canvas, 2026-12-29); `collapsible`, `collapsedWidth`, `breakpoint`, `trigger`, `reverseArrow`; header tetap selesai (2026-12-28: `stickyHeader`, Play dan export; Layout perlu tinggi sendiri); susunan (2026-12-29): Sider kiri/kanan (`siderPosition`), header menerima Menu, Content menerima Layout (sider setinggi penuh), tombol lipat tampil di canvas, Play, export (klik melipat di Play dan export; di Play item terlipat belum punya tooltip) |
| Card (`antd-card`) | head (title, extra), cover, body, actions, Size, Variant, Type inner, hoverable | `Card.Meta` selesai (2026-12-26, `antd-card-meta`: Avatar, title, description, diisi ke body) dan `loading` selesai (2026-12-26: Skeleton paragraph di body); `tabList` selesai (2026-12-28: Tabs di bawah head; `activeTabKey` dan `tabBarExtraContent` milik Tabs/host), `Card.Grid` |
| Divider (`antd-divider`) | orientation, teks, placement start/center/end, plain, Style dashed/dotted | `orientationMargin` selesai (2026-12-26: collection Margin none/sm/md/lg, bukan angka bebas, keputusan pengguna); Size antd small/middle/large untuk jarak (Divider tidak punya Size di Midas, keputusan 2026-11-19) |

## Bukan komponen antd (Modula atau Midas)

SectionHeader, Profile, Filter Bar, Chart, Leaderboard, Goal Card, CellValue, Code Cell, Table Toolbar, PageHeader dan Icon Button tidak punya padanan antd v5 (PageHeader ada di antd v4 dan ProComponents). Tidak diaudit terhadap antd; strukturnya mengikuti Modula atau keputusan user.

## Urutan kerja (sudah dibangun, 2026-12-26 sampai 27)

Catatan sejarah; yang masih terbuka ada di bagian "Masih terbuka".

1. Radio.Button (`optionType`, `buttonStyle`, `block`) dan Tag status serta CheckableTag
2. Input.Search `enterButton` dan `loading`; Input `addonBefore`/`addonAfter`
3. Card `loading`, `Card.Meta`, `tabList`
4. Dialog `centered`, `mask`, `maskClosable`, `confirmLoading`, `useModal`
5. Tooltip dan Popover `arrow` dan `trigger`
6. List `header`, `footer`, `bordered`, `itemLayout`, `actions`, `extra`, `pagination`
7. Date Picker `picker` dan `RangePicker`, `variant` lengkap, `presets`; Time Picker `use12Hours` dan step
8. Tree `showLine`, `showIcon`, `multiple`, centang induk; Cascader `multiple`, `showSearch`, `changeOnSelect`
9. Spin `tip`, `percent`, membungkus isi; Skeleton `paragraph.rows`, `round`
10. Typography `copyable`/`ellipsis` di Text dan Title, `keyboard`, `editable`, Link `target`
11. Layout Sider `collapsible`/`breakpoint`; Anchor horizontal dan bersarang
12. Empty simple, Calendar `fullscreen` dan header Select, Divider `orientationMargin`

## Outline (2026-12-26)

Dicek terhadap source antd v6 (6.7.5): border, shadow, sudut, dan latar. Diperbaiki:
- Panel popup Select, Cascader, TreeSelect, AutoComplete, Dropdown, Profile, Popover, Popconfirm, filter Table, dan picker sekarang `colorBgElevated`, radius LG, `boxShadowSecondary`, tanpa border. Sebelumnya ber-border, dan Select-family tanpa shadow.
- Calendar dan Time Panel di popup picker tidak punya kartu sendiri (`embedded`).
- Tooltip (dan tip Menu Item dan Rate), Popover dan Popconfirm: shadow `dropShadowPopover` v6 (filter drop-shadow, panah ikut berbayang). Tooltip `colorBgSpotlight` (bukan brand), padding 6 x 8, font 14.
- Filter Table: radius `borderRadius` (bukan LG).
- Popover: padding 12 dan jarak 8 di md (sebelumnya 16 dan 16, dari Modula).

- Calendar (2026-12-27): panel v6 (lebar 288, header 40 dengan garis colorSplit, « ‹ judul › », judul `Dec 2026`, body 8 x 18), sel kotak 24 radius SM (bukan lingkaran 40), pita rentang, hover colorFillTertiary, hari ini border primary, tampilan bulan/tahun sel lebar.
- Opsi Select dan Cascader (2026-12-27): padding 12, radius SM, hover controlItemBgHover, terpilih controlItemBgActive dengan teks colorText tebal; judul grup colorTextDescription. Kolom Cascader: lebar minimal 111, tinggi 180, garis colorSplit di antaranya (Play dan export).

- Time Panel dan footer picker (2026-12-27): kolom 56 x 224 dengan garis colorSplit, sel 28 radius SM, pilihan controlItemBgActive; footer Now (link) dan OK (Button kecil primary); Date Picker `showNow` dengan footer Today (bukan untuk range, bulan, tahun); popup picker selebar isinya. Panah expand pada opsi Cascader yang punya anak.

- Detail v6 (2026-12-27): role `split` (colorSplit) untuk semua garis pemisah; tampilan tahun per dekade (2020-2029, 12 sel, ujungnya di luar); opsi di bawah judul grup menjorok 24 di sisi awal; item Picker Presets (tinggi 24, radius SM, jarak 8, lebar minimal 120).

- Calendar standalone (2026-12-27): header Select tahun, Select bulan dan Radio Group Month | Year (kecil, satu step di bawah Size), tanpa border, body 8 x 0; pilihan di Play memindah tampilan.

- Calendar `fullscreen` (2026-12-27, default seperti antd): blok tanggal antd (garis atas 2px colorSplit, hari ini primary, angka di kanan, area konten 86), terpilih itemActiveBg dengan angka primary, label hari rata kanan, tanpa radius.

- Kolom Cascader (2026-12-27): satu kolom per level yang menggulir sendiri (Play dan export), garis colorSplit di antaranya. Tinggi trigger Select dan picker = controlHeight, radius menurut Size.
- Export Calendar (2026-12-27): grid, header dan state sendiri seperti Calendar antd (onChange, onSelect, onPanelChange).
- Button (2026-12-27, `button/style` v6): shadow diam 2px per Color (solid, outlined, dashed); disabled ber-border colorBorderDisabled (text dan link tanpa border dan latar); variant text hover dengan fill terang; Color default: filled memakai fill netral, solid hover dan tekan tetap netral.
- Checkbox, Radio, Switch (2026-12-27, `checkbox`, `radio`, `switch/style` v6): hover saat checked lebih terang; Radio checked terisi warna aksen dengan titik putih 6px; Switch disabled tetap berwarna dan diredupkan 0.65 tanpa shadow handle; teks Switch 12 (`text-sm`) di semua Size; Radio.Button punya hover saat checked dan disabled-checked netral.
- Susulan (2026-12-28): cursor pointer/not-allowed/loading di Button, Icon Button, Checkbox, Radio, Switch; kotak unchecked `bg`; spinner Switch punya warna sendiri; Switch loading tanpa shadow handle; Icon Button punya shadow diam Button; border Button default colorBorder; Radio.Button punya warna tekan.
- Input (2026-12-27, `input/style/variants` v6): varian `underlined` (hanya sisi bawah, tanpa radius); filled colorFillTertiary, hover colorFillSecondary, fokus putih dengan border primary tanpa halo, error/warning memakai latar dan teks status; borderless tanpa halo, cincin hanya untuk fokus keyboard; prefix/suffix warna status (colorErrorAffix); count colorTextDescription; mata password dan hover clear colorIcon. Selisih tersisa: cincin borderless 2px (antd 1px).
- Sisa komponen (2026-12-28, style antd 6.7.5): ukuran, warna, radius dan teks InputNumber (kolom hilang saat disabled/read only), Slider (rail 4, handle 10 + ring 2, warna primary muda, tooltip spotlight), Rate, Segmented (tinggi 28, hover, shadow item terpilih), OTP, FormItem, Tag, Badge, Avatar, Card, Statistic, Empty, Alert, Message, Notification, Dialog, Drawer, Result, Skeleton, Progress, Menu, Tabs, Breadcrumb, Pagination (halaman aktif ber-border, bukan terisi), Steps, Anchor, List, Descriptions, Tree, Collapse, Timeline, Upload, Typography, Divider.

Selisih yang ditutup (2026-12-28): item Dropdown radius 4 dan hover colorFillTertiary; garis pemisah antar sel header Table; ring 1px Badge (effect `shadow/badge-ring`, gelap di Dark); handle Slider membesar dengan halo 6px saat ditahan; bintang Rate 1.1 saat hover; tombol InputNumber 60% saat hover dan teks merah di luar min/max; Footer 24 x 48 (50 bukan step ukuran). Sekaligus: state turunan beratribut root (panah InputNumber di batas) kini benar berubah warna di Play dan export.

Ditutup sesudahnya (2026-12-28): progress Notification bergradasi (stop terikat variabel, canvas, Play dan export); header Layout memakai mode Semantic Dark (`headerTheme`, default light sejak 2026-12-29); gambar Empty adalah placeholder yang bisa diganti. Warna mengikuti palet Midas (antd hanya untuk struktur dan props), jadi beda warna dengan antd bukan selisih.

Timeline Item (2026-12-28): judul, deskripsi dan label mengisi kolomnya sehingga membungkus di canvas seperti di Play, rata ke rail; parity teks panjang (mode label dan right) lolos di semua Size.

Selisih tampilan di bagian ini sudah tertutup. Selisih prop dan perilaku masih terbuka di kolom kanan tabel di atas.

## Masih terbuka (2026-12-28, dicek ke kode)

Cara cek: prop antd 6.7.5 (dibaca TypeScript) dibandingkan dengan props template dan `Props` hasil export tiap komponen. Prop antd yang deprecated, event DOM (lewat `...rest`), dan prop infrastruktur popup (`getPopupContainer`, `motion`, `virtual`, dsb.) tidak dihitung.

### 1. State dan event di export (belum pernah tercatat sebagai satu kelompok)

Export hanya menggambar prop yang diberikan; komponen ini belum bisa dipakai tanpa host mengurus semuanya sendiri.

| Komponen | Belum ada |
|---|---|
| Input, AutoComplete, InputNumber | selesai (2026-12-28): `value`, `defaultValue`, `onChange` |
| Checkbox, Radio, Switch | `onChange`, `defaultChecked` selesai (2026-12-28). `<input>` native (`name`, `required`) selesai 2026-12-29 |
| Segmented | selesai (2026-12-28): `options`, `value`, `defaultValue`, `onChange` |
| Slider | selesai (2026-12-28): `value`, `defaultValue`, `onChange`, `onChangeComplete`, geser dan keyboard |
| Rate | selesai (2026-12-28): `value`, `defaultValue`, `onChange`, `onHoverChange`, bintang digambar sendiri |
| Tabs | `items`, `activeKey`, `defaultActiveKey`, `onChange` selesai (2026-12-28). `onEdit`, `hideAdd` selesai 2026-12-29 |
| Collapse | selesai (2026-12-28): `items`, `activeKey`, `defaultActiveKey`, `onChange` |
| Menu | `items`, `selectedKeys`, `onClick`, `onSelect` selesai (2026-12-28). `openKeys`, `defaultOpenKeys`, `onOpenChange` selesai 2026-12-29 |
| Tree | selesai (2026-12-28): `treeData`, `selectedKeys`, `checkedKeys`, `expandedKeys`, `defaultExpandAll`, `onSelect`, `onCheck`, `onExpand`, `loadData` |
| Table | `columns` (title, dataIndex, render, width, sorter), `dataSource`, `rowKey`, `rowSelection`, `pagination`, `loading`, `onChange` selesai (2026-12-28). filter per kolom (`filters`, `onFilter`) dan `expandable` dari data selesai 2026-12-29 |
| Pagination | `current`, `defaultCurrent`, `onChange(page, pageSize)`, nomor halaman selesai (2026-12-28). `onShowSizeChange` dan size changer yang digambar sendiri selesai 2026-12-29 |
| Time Picker | Tidak ada di export (format bebas, `showNow`, `disabledTime`, `TimePickerRangePicker` selesai 2026-12-29) |
| Date Picker | Tidak ada di export (week, quarter, `format`, `showTime`, `needConfirm`, `multiple`, `placement`, `cellRender`, `showWeek` selesai 2026-12-29; `showTime` memakai input waktu native, bukan Time Panel; `inputReadOnly` tidak berlaku: trigger bukan input) |

### 2. Komponen antd yang belum ada

- `Form` sudah ada (2026-12-28); selisihnya di bagian Form di atas.
- Tahap 8 (memang belum dijadwalkan di Tahap 7): ColorPicker, Transfer, Mentions, Tour, Carousel, Splitter, Affix, FloatButton, Masonry.

### 3. Prop yang belum ada

| Komponen | Belum ada |
|---|---|
| Button | Tidak ada (`href`, `target`, `block`, `autoInsertSpace` selesai di export 2026-12-28) |
| Input / Search | Tidak ada (`count` selesai di export 2026-12-29; tombol Search berteks = Button yang diisi host lewat `children`). Password `visibilityToggle` sengaja tidak dibuat (ikon mata selalu ada) |
| InputNumber | Tidak ada (`stringMode`, `upIcon`, `downIcon` selesai di export 2026-12-29) |
| Autocomplete | Tidak ada (`textArea`, `rows`, opsi berkelompok selesai di export 2026-12-29) |
| Select | Tidak ada (`popupRender`, `defaultOpen`, `fieldNames`, `labelInValue`, `labelRender`, `optionLabelProp` selesai di export 2026-12-28) |
| Cascader | Tidak ada (`CascaderPanel`, `expandIcon` selesai di export 2026-12-29) |
| Date Picker | Tidak ada di export (week, quarter, `format`, `showTime`, `needConfirm`, `multiple`, `placement`, `cellRender`, `showWeek` selesai 2026-12-29; `showTime` memakai input waktu native, bukan Time Panel; `inputReadOnly` tidak berlaku: trigger bukan input) |
| Time Picker | Tidak ada di export (format bebas, `showNow`, `disabledTime`, `TimePickerRangePicker` selesai 2026-12-29) |
| Calendar | Tidak ada di export (`cellRender`, `headerRender`, `showWeek` selesai 2026-12-29) |
| FormItem | (`hidden`, `valuePropName`, `normalize`, `dependencies`, `noStyle`, `labelCol`/`wrapperCol` selesai di export 2026-12-28; `validator` sinkron mengembalikan true/false, bukan Promise) |
| Avatar | Tidak ada (`gap`, `srcSet`, `crossOrigin`, `draggable` selesai di export 2026-12-29: `<img>` di atas latar) |
| List | Tidak ada (`grid` di canvas, Play dan export selesai 2026-12-29: props `columns` + per breakpoint, 1/2/3/4/6/8; `column` bebas tetap lewat prop export `grid`) |
| Card | Tidak ada (`tabList`, `activeTabKey`, `tabBarExtraContent`, `CardGrid` selesai di export 2026-12-29) |
| Breadcrumb | (`items`, `params`, `itemRender`, `path`, menu per item, dropdown truncated selesai di export 2026-12-28) |
| Anchor | Tidak ada (link bersarang lewat `items[].children` selesai di export 2026-12-29) |
| Tree (tampilan) | Tidak ada di export (`blockNode`, `draggable`/`onDrop`, garis leluhur, `DirectoryTree` selesai 2026-12-29; canvas dan Play juga selesai 2026-12-29) |
| Typography | Tidak ada di export (`symbol`, `suffix`, `tooltip`, `collapsible`, tepi bawah kbd selesai 2026-12-29) |
| Dialog | Tidak ada (isi menjorok di bawah judul saat ber-`type`, di canvas, Play dan export 2026-12-29) |
| Drawer | Tidak ada (`push`, `resizable` selesai di export 2026-12-29) |
| Spin | Tidak ada (`percent` 'auto', `indicator`, membungkus isi selesai di export 2026-12-28) |
| Skeleton | Tidak ada (`titleWidth`, `paragraphWidth` selesai di export 2026-12-28) |
| Progress | Tidak ada (`percentPosition` `inner`, `strokeWidth` circle selesai di export 2026-12-29) |
| Upload | Tidak ada (`itemRender`, `progress` selesai di export 2026-12-29) |
| Layout Sider | Tidak ada (`zeroWidthTriggerStyle` di export; logo ikut menyempit di canvas 2026-12-29); di Play item terlipat tanpa tooltip |
| Contoh | demo Alert banner marquee, demo Checkbox "check all" (keduanya Tahap 9 item 41, roadmap bagian 5) |

Sudah dicek dan bukan selisih: Empty `imageStyle` (deprecated di antd).

Sisa setelah 2026-12-29: prop dan event yang tercatat di atas sudah habis; tinggal dua demo (Tahap 9 item 41). Belum ditutup:

- Suite browser penuh (dijalankan per file) dan `code-review` (keduanya sudah dijalankan, lihat bagian atas).
- Ditemukan dan ditutup 2026-12-30: anak yang diberikan host ke Steps, Timeline, Leaderboard dan kotak sejenis kini mendapat prop induk dan nilai urutannya di export (`placed-export.js`).
- Ditemukan user dan ditutup 2026-12-30: titik Timeline tidak sejajar title, dan baris Leaderboard mengikuti lebar isinya sendiri-sendiri (terlihat seperti pil terpisah). Parity Leaderboard dan Timeline lolos (11/11). Muncul di file setelah Design System di-generate ulang dan library dipublish ulang.
