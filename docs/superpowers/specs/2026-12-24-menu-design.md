# Menu (Tahap 5, item 15): design

Status: approved by the user 2026-12-24 (SubMenu as a component, theme light|dark on the Menu, SideNavbar replaced by Layout Sider + Menu).

## Intent

The Menu follows antd's Menu: items, sub menus, groups and dividers, the modes inline, vertical and horizontal, the collapsed inline menu, and the light and dark themes.
It replaces the Modula SideNavbar and Nav Item (`docs/prioritas-p0-p3.md` 0.3): a side navigation is a Layout Sider holding a dark Menu, with the app's logo or name above it.

## Approaches

- **SubMenu as its own template (picked).** `antd-submenu`: a title row (icon, label, chevron) over a box of items (Menu Items, SubMenus, Groups, Dividers). Inline: the box folds in place
  (the Accordion's flow popup). Vertical, horizontal and collapsed: the box is a popup beside or under the title. Same tree as antd.
- Flat list with levels (Tree, Cascader). Simpler data, but popups for the vertical and horizontal modes have no tree to hang on, and it is not antd's structure. Dropped.

## Parts

- `antd-menu-item` (replaces `antd-nav-item`): icon, label, extra, danger, disabled, selected. Its Theme (light | dark) and Size follow the Menu.
- `antd-submenu`: title row, chevron that turns, items box; open state; disabled; follows the Menu's Theme, Size and mode.
- `antd-menu-group`: a quiet title over a box of items.
- Divider: an `antd-divider` in an items box.
- `antd-menu`: Mode inline | vertical | horizontal, Theme light | dark, Inline collapsed (icons only, 80 wide, sub menus pop out), Size. Selection is single across the whole menu, sub menus included.
- Layout Sider: a logo slot above the Menu. `antd-side-navbar` is deleted.
- Dropdown Menu and Profile hold Menu Items.

## Slices (each with its unit tests, browser tests of what it changed, docs)

1. Menu Item and Theme: rename, Theme collection on the Menu passed to its items, danger and extra; delete SideNavbar and Nav Item; Layout Sider logo slot; Dropdown Menu and Profile on Menu Items.
2. SubMenu, Group, Divider in the inline mode: fold and unfold in Play, selection across the menu.
3. Vertical and horizontal modes: sub menus as popups, the horizontal row and its active underline.
4. Inline collapsed.

## Left to the builder

Token ladders per Size step, the popup offsets (antd's), exact Play events (antd opens a vertical sub menu on hover).
