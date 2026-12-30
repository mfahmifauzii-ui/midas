// The documentation site of a published library: install steps, versions with release notes, and a page per component with its props
// and a live preview. Plain HTML pages, written from the package info of a version (lib/package.ts); the preview runs the package itself.
import type { PackageInfo } from './package.js';
import { liveDemosOf } from './docs-live.js';

export interface DocsVersion { seq: number; releaseNotes: string | null; publishedAt: number }
export interface DocsContext {
    slug: string;
    libraryName: string;
    origin: string;
    info: PackageInfo;
    versions: DocsVersion[];
    /** The version shown (`?v=`), and whether it is the newest. */
    seq: number;
    latest: boolean;
    docsPublic: boolean;
}

export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const slugify = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

type Component = PackageInfo['components'][number];
const visible = (info: PackageInfo) => info.components.filter(c => !c.internal);
const CATEGORY_ORDER = ['Action', 'Data Entry', 'Display', 'Feedback', 'Navigation', 'Layout', 'Other'];

// The look follows Modula's component pages (the user's staging site), 2026-12-30.
const DARK = '--bg:#242426;--surface:#1a1a1d;--fg:#f0eff2;--muted:#a09ea9;--line:#37373b;--soft:#2b2b2e;--brand:#7aa6dc;--link:#9cc0ea;--tint:#1f2c40;--ok:#1d2b23;--no:#33211f;--str:#8ac5a7';
// In a layer under the library's `midas` one: an element rule here (button, input, code) must never restyle a previewed component.
const CSS = `
@layer docs,midas;
@layer docs{
:root{--bg:#fff;--surface:#f9fafb;--fg:#101828;--muted:#667085;--line:#d0d5dd;--soft:#f2f4f7;--brand:#0476f5;--link:#03529f;--tint:#dbebfe;--ok:#f0fdf4;--no:#fef3f2;--str:#067647}
@media (prefers-color-scheme:dark){:root:not([data-mode=light]){${DARK}}}:root[data-mode=dark]{${DARK}}
*{box-sizing:border-box}html{scroll-behavior:smooth;scroll-padding-top:60px}@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
body{margin:0;font:12px/1.6 Inter,ui-sans-serif,system-ui,-apple-system,Segoe UI,sans-serif;background:var(--surface);color:var(--fg)}
a:where(:not(.d-stage *,.d-show *)){color:var(--link);text-decoration:none}a:where(:not(.d-stage *,.d-show *)):hover{text-decoration:underline}:focus-visible{outline:2px solid var(--brand);outline-offset:2px}
input,select,button{font:inherit;color:var(--fg)}button{cursor:pointer}[hidden]{display:none!important}
.d-top{position:sticky;top:0;z-index:5;display:flex;align-items:center;gap:12px;height:44px;padding:0 12px;border-bottom:1px solid var(--line);background:var(--bg);white-space:nowrap}
.d-crumb{color:var(--muted);overflow:hidden;text-overflow:ellipsis}.d-crumb i{font-style:normal;margin:0 4px}.d-crumb b{color:var(--fg);font-weight:600}.d-top .d-sp{flex:1}
.d-top button,.d-top select{height:28px;padding:0 8px;border:1px solid var(--line);border-radius:6px;background:var(--bg)}
.d-wrap{display:grid;grid-template-columns:224px minmax(0,1fr)}
nav:where(:not(.d-stage *,.d-show *)){background:var(--bg);border-right:1px solid var(--line);height:calc(100vh - 44px);position:sticky;top:44px;overflow:auto;padding-bottom:24px}
.d-side{position:sticky;top:0;background:var(--bg);border-bottom:1px solid var(--line);z-index:1}.d-side p{display:flex;justify-content:space-between;align-items:center;margin:0;padding:10px 12px;border-bottom:1px solid var(--line);font-weight:600}.d-count{font-size:10px;padding:0 6px;border-radius:4px;background:var(--soft);color:var(--muted)}.d-side div{padding:8px}.d-side input{width:100%;height:28px;padding:0 10px;border:1px solid var(--line);border-radius:6px;background:var(--surface)}
.d-links{padding:8px}nav:where(:not(.d-stage *,.d-show *)) h4{margin:14px 0 4px;padding:0 10px;font-size:10px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}nav:where(:not(.d-stage *,.d-show *)) a{display:block;padding:5px 10px;border-radius:4px;color:var(--muted)}nav:where(:not(.d-stage *,.d-show *)) a:hover{background:var(--soft);color:var(--fg);text-decoration:none}nav:where(:not(.d-stage *,.d-show *)) a.d-on{background:var(--tint);color:var(--link);font-weight:600}
main:where(:not(.d-stage *,.d-show *)){padding:20px 20px 96px;min-width:0;max-width:1208px}h1:where(:not(.d-stage *,.d-show *)){margin:0 0 10px;font-size:24px;font-weight:600;letter-spacing:-.01em}h2:where(:not(.d-stage *,.d-show *)){margin:40px 0 4px;font-size:16px}h3:where(:not(.d-stage *,.d-show *)){margin:20px 0 4px;font-size:13px}p:where(:not(.d-stage *,.d-show *)){margin:0 0 10px}
.d-lead{color:var(--muted);font-size:14px;line-height:1.65;margin:0 0 16px;max-width:760px}.d-sub{color:var(--muted);margin:0 0 10px}
.d-pill{display:inline-block;margin:0 6px 8px 0;padding:1px 10px;border-radius:99px;background:var(--tint);color:var(--link);font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.04em}.d-tag{font-size:10px;padding:1px 6px;border-radius:4px;background:var(--soft);color:var(--muted)}
.d-swatch{display:inline-block;width:12px;height:12px;margin-right:8px;border-radius:3px;border:1px solid var(--line);vertical-align:-2px}.d-swatch[hidden]{display:none}.d-tokens{max-height:420px;overflow:auto}
.d-page{display:grid;grid-template-columns:minmax(0,1fr) 160px;gap:24px}.d-toc{position:sticky;top:64px;align-self:start;max-height:calc(100vh - 80px);overflow:auto;border-left:1px solid var(--line)}.d-toc b{display:block;padding:2px 14px 6px;font-size:10px;letter-spacing:.05em;text-transform:uppercase;color:var(--muted)}.d-toc a{display:block;padding:4px 12px;border-left:2px solid transparent;margin-left:-1px;color:var(--muted)}.d-toc a.d-sec{padding-left:24px}.d-toc a.d-on{border-color:var(--brand);color:var(--link);text-decoration:none}
.d-box{border:1px solid var(--line);border-radius:12px;background:var(--bg);overflow:hidden;margin:0 0 16px}.d-head{display:flex;justify-content:space-between;align-items:center;gap:8px;min-height:36px;padding:4px 8px 4px 16px;background:var(--surface);border-bottom:1px solid var(--line);color:var(--muted);font-size:10px}
.d-seg{display:inline-flex;flex-wrap:wrap;gap:2px;padding:2px;border:1px solid var(--line);border-radius:8px;background:var(--surface)}.d-seg button{border:0;background:none;padding:2px 10px;border-radius:6px;color:var(--muted);font-size:11px}.d-seg button[aria-pressed=true]{background:var(--bg);color:var(--link);font-weight:600;box-shadow:0 1px 2px #10182818}
pre:where(:not(.d-stage *,.d-show *)),code:where(:not(.d-stage *,.d-show *)){font:11px/1.7 ui-monospace,SFMono-Regular,Menlo,monospace}code:where(:not(.d-stage *,.d-show *)){background:var(--surface);border:1px solid var(--line);border-radius:4px;padding:1px 5px}pre:where(:not(.d-stage *,.d-show *)){display:flex;margin:0;overflow:auto}pre:where(:not(.d-stage *,.d-show *)) .d-ln{padding:8px;border-right:1px solid var(--line);color:var(--muted);text-align:right;user-select:none;white-space:pre}pre:where(:not(.d-stage *,.d-show *)) code{border:0;background:none;padding:8px 6px;white-space:pre}.t-k,.t-t{color:var(--link)}.t-s{color:var(--str)}
.d-copy{border:0;background:none;color:var(--muted);font-size:11px;padding:2px 8px;border-radius:6px}.d-copy:hover{background:var(--soft)}
.d-play{display:grid;grid-template-columns:minmax(0,1fr) 280px}.d-play>div:first-child{display:flex;flex-direction:column;min-width:0}
.d-stage{flex:1;display:flex;align-items:center;justify-content:safe center;min-height:260px;padding:32px;background:var(--bg);overflow:auto}.d-stage[data-bg=gray]{background:var(--soft)}.d-stage[data-bg=dots]{background-image:radial-gradient(var(--line) 1px,transparent 1px);background-size:14px 14px}.d-play .d-head+.d-head,#code .d-head{border-top:1px solid var(--line)}
.d-controls{border-left:1px solid var(--line);padding:12px 16px}.d-controls>p{display:flex;justify-content:space-between;font-size:13px;font-weight:600}.d-field{display:block;margin:0 0 14px}.d-field>span{display:block;margin-bottom:4px;font:11px ui-monospace,SFMono-Regular,Menlo,monospace}.d-field input[type=text],.d-field select{width:100%;height:28px;padding:0 10px;border:1px solid var(--line);border-radius:8px;background:var(--bg)}.d-field.d-bool{display:flex;justify-content:space-between;align-items:center}
.d-switch{appearance:none;width:36px;height:20px;margin:0;border-radius:99px;background:var(--line);position:relative;cursor:pointer}.d-switch:before{content:'';position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;transition:left .15s}.d-switch:checked{background:var(--brand)}.d-switch:checked:before{left:18px}
.d-tabs{display:flex;gap:2px;padding:6px 8px 0;background:var(--surface);border-bottom:1px solid var(--line)}.d-tabs button{border:1px solid transparent;border-bottom:0;background:none;padding:3px 12px;margin-bottom:-1px;border-radius:6px 6px 0 0;color:var(--muted);font-size:11px}.d-tabs button[aria-selected=true]{background:var(--bg);border-color:var(--line);color:var(--link);font-weight:600}
.d-demo .d-show{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:16px;overflow:auto}
.d-box:has([data-open]),.d-stage:has([data-open]),.d-show:has([data-open]){overflow:visible}.d-demo .d-src .d-head{border-bottom:1px solid var(--line)}.d-stage>[data-sidertheme],.d-show>[data-sidertheme]{width:100%!important;min-height:240px}
.d-scroll{overflow-x:auto}table:where(:not(.d-stage *,.d-show *)){width:100%;border-collapse:collapse}th:where(:not(.d-stage *,.d-show *)),td:where(:not(.d-stage *,.d-show *)){text-align:left;padding:9px 12px;border-bottom:1px solid var(--line);vertical-align:top}th:where(:not(.d-stage *,.d-show *)){font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:var(--muted)}tr:where(:not(.d-stage *,.d-show *)):last-child td{border-bottom:0}
.d-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:12px}.d-card{display:block;border:1px solid var(--line);border-radius:12px;background:var(--bg);padding:12px 16px;color:var(--fg)}.d-card:hover{border-color:var(--brand);text-decoration:none}.d-card small{display:block;color:var(--muted)}
.d-cols{display:grid;grid-template-columns:1fr 1fr;gap:12px}.d-do,.d-dont{border:1px solid var(--line);border-radius:12px;padding:12px 16px}.d-do{background:var(--ok)}.d-dont{background:var(--no)}.d-do b,.d-dont b{display:block;margin-bottom:4px}.d-do ul,.d-dont ul{margin:0;padding-left:18px}
.d-note{border:1px solid var(--line);border-radius:12px;background:var(--bg);padding:14px 16px;margin:12px 0}.d-note h3{margin:0 0 2px}.d-note time{color:var(--muted)}
.d-warn{background:var(--soft);border:1px solid var(--line);border-radius:8px;padding:10px 14px;color:var(--muted)}
@media(max-width:1100px){.d-page{display:block}.d-toc{display:none}.d-play{grid-template-columns:minmax(0,1fr)}.d-controls{border-left:0;border-top:1px solid var(--line)}}
#menu{display:none}
@media(max-width:860px){.d-wrap{display:block}#menu{display:inline-block}nav:where(:not(.d-stage *,.d-show *)){display:none;position:static;height:auto;border:0;border-bottom:1px solid var(--line)}nav:where(:not(.d-stage *,.d-show *)).d-open{display:block}main:where(:not(.d-stage *,.d-show *)){padding:16px 12px 64px}.d-cols{grid-template-columns:1fr}.d-top .d-tag{display:none}.d-top button,.d-top select,.d-side input,.d-seg button,.d-tabs button,.d-copy,.d-field input[type=text],.d-field select{min-height:40px;min-width:40px}nav:where(:not(.d-stage *,.d-show *)) a{padding:10px}}
.d-stage,.d-demo .d-show{font:14px/1.5715 Inter,ui-sans-serif,system-ui,sans-serif}.d-play.d-solo,.d-play.d-wide{grid-template-columns:minmax(0,1fr)}.d-wide .d-controls{border-left:0;border-top:1px solid var(--line)}.d-wide #controls{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:0 16px}#code pre{max-height:360px;overflow:auto}.d-fill>*{width:100%!important}.d-controls{max-height:760px;overflow:auto}.d-wide .d-controls{max-height:320px}.d-stage:has([data-covers-screen]),.d-show:has([data-covers-screen]){position:relative;transform:translateZ(0);min-height:260px}
}
`;

/** Release notes as HTML: paragraphs, and lines that start with "- " as a list. */
export function notesHtml(notes: string | null): string {
    const text = String(notes ?? '').trim();
    if (!text) return '<p class="d-lead">No release notes for this version.</p>';
    const out: string[] = [];
    let list: string[] = [];
    const flush = () => { if (list.length) { out.push(`<ul>${list.join('')}</ul>`); list = []; } };
    for (const line of text.split(/\r?\n/)) {
        const m = /^\s*[-*•]\s+(.*)$/.exec(line);
        if (m) list.push(`<li>${esc(m[1])}</li>`);
        else { flush(); if (line.trim()) out.push(`<p>${esc(line)}</p>`); }
    }
    flush();
    return out.join('');
}

const date = (ms: number) => new Date(ms).toISOString().slice(0, 10);
const pkgOf = (c: DocsContext) => c.info.packageName;

function layout(c: DocsContext, active: string, title: string, body: string, extraHead = ''): string {
    const q = c.latest ? '' : `?v=${c.seq}`;
    const base = `/docs/${c.slug}`;
    const groups = new Map<string, Component[]>();
    for (const comp of visible(c.info)) {
        const cat = comp.doc?.category || comp.group?.name || 'Other';
        (groups.get(cat) || groups.set(cat, []).get(cat)!).push(comp);
    }
    // The author's categories first, then the groups of related components in the Design System's order, then the rest.
    const place = (k: Component) => k.group?.order ?? Infinity;
    const rank = (cat: string) => {
        if (cat === 'Other') return 1e6;
        if (groups.get(cat)!.every(k => k.group && !k.doc?.category)) return Math.min(...groups.get(cat)!.map(place));
        return CATEGORY_ORDER.indexOf(cat) - 1e6;
    };
    const cats = [...groups.keys()].sort((a, b) => rank(a) - rank(b) || a.localeCompare(b));
    const nav = [
        `<a class="${active === 'home' ? 'd-on' : ''}" href="${base}${q}">Getting started</a>`,
        `<a class="${active === 'versions' ? 'd-on' : ''}" href="${base}/versions${q}">Versions &amp; release notes</a>`,
        `<a class="${active === 'icons' ? 'd-on' : ''}" href="${base}/icons${q}">Icons (${c.info.icons.length})</a>`,
        ...cats.map(cat => `<section><h4>${esc(cat)}</h4>${groups.get(cat)!.sort((a, b) => place(a) - place(b) || a.name.localeCompare(b.name)).map(k => `<a class="${active === `c:${k.exportName}` ? 'd-on' : ''}" data-name="${esc(k.name.toLowerCase())}" href="${base}/components/${slugify(k.exportName)}${q}">${esc(k.name)}</a>`).join('')}</section>`),
    ].join('');
    const options = c.versions.map(v => `<option value="${v.seq}" ${v.seq === c.seq ? 'selected' : ''}>1.0.${v.seq}${v.seq === c.versions[0]?.seq ? ' (latest)' : ''}</option>`).join('');
    const side = `<div class="d-side"><p>Components <span class="d-count">${visible(c.info).length}</span></p><div><input id="search" type="search" placeholder="Filter components…" aria-label="Filter components"></div></div>`;
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} · ${esc(c.libraryName)}</title><style>${CSS}</style>${extraHead}</head><body>
<div class="d-top"><button id="menu" type="button" aria-expanded="false" aria-label="Components">☰</button><span class="d-crumb">${esc(c.libraryName)} <i>/</i> <b>${esc(title)}</b></span><span class="d-tag">${esc(pkgOf(c))}</span><span class="d-sp"></span><select id="ver" aria-label="Version">${options}</select><button id="mode" type="button" aria-label="Dark or light">◐</button></div>
<div class="d-wrap"><nav>${side}<div class="d-links">${nav}</div></nav><main>${body}</main></div>
<script>(function(){var r=document.documentElement,q=matchMedia('(prefers-color-scheme:dark)');function set(m){r.dataset.mode=m;document.querySelectorAll('[data-theme]').forEach(function(e){e.dataset.theme=m})}var saved=localStorage.getItem('docs-mode');set(saved||(q.matches?'dark':'light'));document.getElementById('mode').onclick=function(){var m=r.dataset.mode==='dark'?'light':'dark';localStorage.setItem('docs-mode',m);set(m)};
var s=document.getElementById('search');s.oninput=function(){var t=s.value.trim().toLowerCase();document.querySelectorAll('nav [data-name]').forEach(function(a){a.hidden=a.dataset.name.indexOf(t)<0});document.querySelectorAll('nav section').forEach(function(g){g.hidden=!g.querySelector('a:not([hidden])')})}})();
document.getElementById('ver').onchange=function(){var u=new URL(location.href);if(this.value==='${c.versions[0]?.seq}')u.searchParams.delete('v');else u.searchParams.set('v',this.value);location.href=u.toString()};
document.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
if(b.id==='menu')b.setAttribute('aria-expanded',document.querySelector('nav').classList.toggle('d-open'));
if(b.classList.contains('d-copy')&&b.id!=='reset'){navigator.clipboard.writeText(b.closest('.d-src').querySelector('code').textContent);b.textContent='Copied';setTimeout(function(){b.textContent='Copy'},1200)}
if(b.dataset.tab){var d=b.closest('.d-demo');d.querySelectorAll('[data-tab]').forEach(function(t){t.setAttribute('aria-selected',t===b)});d.querySelector('.d-show').hidden=b.dataset.tab!=='preview';d.querySelector('.d-src').hidden=b.dataset.tab!=='code'}
if(b.dataset.bg){document.getElementById('stage').dataset.bg=b.dataset.bg;b.parentElement.querySelectorAll('button').forEach(function(t){t.setAttribute('aria-pressed',t===b)})}});
var links=[].slice.call(document.querySelectorAll('.d-toc a'));function spy(){var on=links[0];links.forEach(function(a){var t=document.querySelector(a.getAttribute('href'));if(t&&t.getBoundingClientRect().top<120)on=a});links.forEach(function(a){a.classList.toggle('d-on',a===on)})}addEventListener('scroll',spy,{passive:true});spy();</script></body></html>`;
}

/** Strings, keywords and tag names coloured; runs on escaped text, so no quote of its own is matched. */
const tint = (src: string) => esc(src).replace(/(&quot;.*?&quot;|&#39;.*?&#39;)|\b(import|from)\b|(&lt;\/?)([A-Z]\w*)/g,
    (_m, str, kw, lt, tag) => str ? `<span class="t-s">${str}</span>` : kw ? `<span class="t-k">${kw}</span>` : `${lt}<span class="t-t">${tag}</span>`);
const pre = (src: string) => `<pre><span class="d-ln" aria-hidden="true">${src.split('\n').map((_l, i) => i + 1).join('\n')}</span><code>${tint(src)}</code></pre>`;
const head = (label: string) => `<div class="d-head"><span>${label}</span><button class="d-copy" type="button">Copy</button></div>`;
const copyable = (src: string, label = 'TSX') => `<div class="d-box d-src">${head(label)}${pre(src)}</div>`;

export function homePage(c: DocsContext): string {
    const host = new URL(c.origin).host;
    const v = c.versions.find(x => x.seq === c.seq);
    const comps = visible(c.info);
    const first = comps.find(k => k.exportName === 'Button') || comps[0];
    const install = c.latest ? `npm install ${pkgOf(c)}` : `npm install ${pkgOf(c)}@${c.info.version}`;
    const body = `<h1>${esc(c.libraryName)}</h1>
<p class="d-lead">${comps.length} React components and ${c.info.icons.length} icons, generated from the design. Version <b>${esc(c.info.version)}</b>${v ? ` · published ${date(v.publishedAt)}` : ''}.</p>
<h2>Install</h2>
<p>The package comes from the Midas server. Create an API token in Midas (<b>API tokens</b>), then put this in your project's <code>.npmrc</code>:</p>
${copyable(`${pkgOf(c).split('/')[0]}:registry=${c.origin}/api/registry/\n//${host}/api/registry/:_authToken=<your API token>`)}
${copyable(install)}
<h2>Use</h2>
${copyable(`import '${pkgOf(c)}/tokens.css';\nimport '${pkgOf(c)}/styles.css';\nimport { ${first?.exportName ?? 'Button'} } from '${pkgOf(c)}';`)}
<p>No Tailwind is needed in your project: <code>styles.css</code> is already compiled, and every class has the <code>mds:</code> prefix so it never clashes with your own. Set <code>data-theme="dark"</code> on an ancestor to switch to the dark theme.</p>
<h3>With Tailwind in your project</h3>
<p>Import <code>styles.css</code> before Tailwind so your own classes win over the components' (<code>&lt;Button className="px-6" /&gt;</code>). To write <code>bg-primary</code>, <code>text-muted-foreground</code> and so on with this library's colours:</p>
${copyable(`@import '${pkgOf(c)}/styles.css';\n@import 'tailwindcss';\n@import '${pkgOf(c)}/tokens.css';\n@import '${pkgOf(c)}/tailwind.theme.css';   /* Tailwind 4 */`)}
<p>Tailwind 3: <code>presets: [require('${pkgOf(c)}/tailwind.preset')]</code> in <code>tailwind.config.js</code>.</p>
<h2>Components</h2>
<div class="d-grid">${comps.sort((a, b) => a.name.localeCompare(b.name)).map(k => `<a class="d-card" href="/docs/${c.slug}/components/${slugify(k.exportName)}${c.latest ? '' : `?v=${c.seq}`}">${esc(k.name)}<small>${esc(k.doc?.category || '')}</small></a>`).join('')}</div>`;
    return layout(c, 'home', 'Getting started', body);
}

export function versionsPage(c: DocsContext): string {
    const body = `<h1>Versions &amp; release notes</h1><p class="d-lead">Every publish is a new version.</p>
${c.versions.map(v => `<div class="d-note"><h3>1.0.${v.seq}${v.seq === c.versions[0]?.seq ? ' <span class="d-tag">latest</span>' : ''}</h3><time>${date(v.publishedAt)}</time>${notesHtml(v.releaseNotes)}
<p><a href="/docs/${c.slug}${v.seq === c.versions[0]?.seq ? '' : `?v=${v.seq}`}">Open this version's docs</a> · <code>npm install ${esc(pkgOf(c))}@1.0.${v.seq}</code></p></div>`).join('')}`;
    return layout(c, 'versions', 'Versions', body);
}

export function iconsPage(c: DocsContext): string {
    const body = `<h1>Icons</h1><p class="d-lead">${c.info.icons.length} icons. Each takes <code>size</code> and draws in the current text colour.</p>
${copyable(`import { ${c.info.icons[0]?.exportName ?? 'ArrowLeftIcon'} } from '${pkgOf(c)}';\n\n<${c.info.icons[0]?.exportName ?? 'ArrowLeftIcon'} size={20} />`)}
<div class="d-grid" id="icons">${c.info.icons.map(i => `<div class="d-card" data-icon="${esc(i.exportName)}"><span class="ic"></span><small>${esc(i.exportName)}</small></div>`).join('')}</div>
<script src="/docs/${c.slug}/_/preview.js?v=${c.seq}"></script>
<script>var m=window.__midas;if(m)document.querySelectorAll('[data-icon]').forEach(function(el){var C=m.lib[el.dataset.icon];if(C)m.createRoot(el.querySelector('.ic')).render(m.createElement(C,{size:24}))})</script>`;
    return layout(c, 'icons', 'Icons', body, `<link rel="stylesheet" href="/docs/${c.slug}/_/tokens.css?v=${c.seq}">`);
}

type Prop = Component['props'][number];
export interface Demo { id: string; title: string; text: string; items: Record<string, unknown>[] }

/** The examples of a component, read from its props: the basic one, every value of each choice side by side, and both sides of each switch. */
export function demosOf(props: Prop[]): Demo[] {
    const base: Record<string, unknown> = Object.fromEntries(props.flatMap(p => ((p.demo ?? p.start) === undefined ? [] : [[p.name, p.demo ?? p.start]])));
    const free = props.filter(p => p.demo === undefined);
    const about = (p: Prop) => p.label || `The ${p.name} prop.`;
    return [
        { id: 'basic', title: 'Basic', text: 'The component as it is.', items: [base] },
        ...free.filter(p => p.type === 'enum' && Object.keys(p.values ?? {}).length > 1).map(p => ({ id: slugify(p.name), title: p.name, text: about(p), items: Object.values(p.values ?? {}).map(v => ({ ...base, [p.name]: v })) })),
        ...free.filter(p => p.type === 'boolean').map(p => ({ id: slugify(p.name), title: p.name, text: about(p), items: [base, { ...base, [p.name]: !(base[p.name] ?? p.def) }] })),
    ];
}

type Element = Record<string, unknown> & { $: string };
const isElement = (v: unknown): v is Element => !!v && typeof v === 'object' && typeof (v as Element).$ === 'string';
const holdsElement = (v: unknown): boolean => isElement(v) || (!!v && typeof v === 'object' && Object.values(v).some(holdsElement));
const pad = (text: string) => text.replace(/^/gm, '  ');

/** A value inside `{}`: elements as tags, data as JSON. */
function valueOf(v: unknown): string {
    if (isElement(v)) return elementOf(v);
    if (!holdsElement(v)) return JSON.stringify(v);
    if (Array.isArray(v)) return `[\n${pad(v.map(valueOf).join(',\n'))}\n]`;
    return `{ ${Object.entries(v as object).map(([k, x]) => `${k}: ${valueOf(x)}`).join(', ')} }`;
}

const attrOf = (name: string, v: unknown): string => {
    if (typeof v === 'boolean') return v ? name : `${name}={false}`;
    if (typeof v === 'string') return `${name}="${v.startsWith('data:') ? '…' : v.replace(/"/g, '&quot;')}"`;
    const code = valueOf(v);
    return code.includes('\n') ? `${name}={\n${pad(code)}\n}` : `${name}={${code}}`;
};

/** A tag with its attributes and children, on one line while it fits. */
function tagOf(name: string, attrs: string[], children?: unknown): string {
    const inside = children === undefined ? '' : [children].flat().map(c => (isElement(c) ? elementOf(c) : String(c))).join('\n');
    const long = attrs.some(a => a.includes('\n')) || [name, ...attrs].join(' ').length > 72;
    const open = long ? `<${name}\n${pad(attrs.join('\n'))}\n` : `<${[name, ...attrs].join(' ')}`;
    if (!inside) return `${open}${long ? '' : ' '}/>`;
    if (!long && !inside.includes('\n') && open.length + inside.length < 72) return `${open}>${inside}</${name}>`;
    return `${open}>\n${pad(inside)}\n</${name}>`;
}

function elementOf({ $, children, ...props }: Element): string {
    return tagOf($, Object.entries(props).map(([k, x]) => attrOf(k, x)), children);
}

/** The JSX of one item of a demo: a value the component starts with is left out. */
function jsxOf(exportName: string, props: Prop[], item: Record<string, unknown>): string {
    const { children, ...rest } = item;
    const attrs = Object.entries(rest).flatMap(([name, v]) => {
        const p = props.find(x => x.name === name);
        return p?.demo === undefined && v === p?.def ? [] : [attrOf(name, v)];
    });
    return tagOf(exportName, attrs, children);
}

/** Every component a preview of `exportName` renders: itself and the elements of its sample content. */
function importsOf(exportName: string, values: unknown[]): string {
    const names = new Set([exportName]);
    const walk = (v: unknown) => {
        if (isElement(v)) names.add(v.$);
        if (v && typeof v === 'object') Object.values(v).forEach(walk);
    };
    values.forEach(walk);
    return [...names].join(', ');
}

/** Components wide enough to take the whole row in the playground; their controls go under the preview. */
const WIDE = new Set(['Layout', 'Table', 'TableToolbar', 'FilterBar', 'PageHeader', 'Content', 'Footer', 'Row']);
/** Components that take their holder's width: alone in a centred stage they would shrink to their content. */
const STRETCH = new Set(['Row', 'Col']);

export function componentPage(c: DocsContext, comp: Component): string {
    const d = comp.doc;
    const props = comp.props;
    const rows = props.map(p => {
        const type = p.ts ? `<code>${esc(p.ts)}</code>` : p.type === 'enum' ? Object.values(p.values ?? {}).map(v => `<code>"${esc(v)}"</code>`).join(' | ') : p.type === 'node' ? '<code>ReactNode</code>' : `<code>${p.type}</code>`;
        const def = p.type === 'node' || p.def === undefined ? '—' : `<code>${esc(JSON.stringify(p.def))}</code>`;
        return `<tr><td><code>${esc(p.name)}</code></td><td>${type}</td><td>${def}</td><td>${esc(p.label ?? '')}</td></tr>`;
    }).join('');
    const list = (items?: string[]) => (items?.length ? `<ul>${items.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : '');
    const stretch = STRETCH.has(comp.exportName) ? ' d-fill' : '';
    const controls = props.some(p => p.type !== 'node' && p.demo === undefined);
    const preview = `<h2 id="playground">Playground</h2><p class="d-sub">Change props with the controls; the preview and code update together.</p>
<div class="d-box d-play${!controls ? ' d-solo' : WIDE.has(comp.exportName) ? ' d-wide' : ''}"><div><div class="d-head"><span>Preview</span><span class="d-seg">${['white', 'gray', 'dots'].map((bg, i) => `<button type="button" data-bg="${bg}" aria-pressed="${!i}">${bg[0].toUpperCase() + bg.slice(1)}</button>`).join('')}</span></div>
<div class="d-stage${stretch}" id="stage" data-theme="light"></div><div class="d-src" id="code">${head('TSX')}<div></div></div></div>
${controls ? '<div class="d-controls"><p>Controls <button class="d-copy d-reset" type="button" id="reset">Reset</button></p><div id="controls"></div></div>' : ''}</div>
<noscript><p class="d-warn">The live preview needs JavaScript.</p></noscript>`;
    const [basic, ...variants] = demosOf(props);
    const live = liveDemosOf(comp.exportName, new Set(c.info.components.map(k => k.exportName)));
    const cases = (comp.examples ?? []).map(e => ({ id: `case-${slugify(e.title)}`, title: e.title, text: e.text, items: [e.props], named: true }));
    const demos: (Demo & { named?: boolean })[] = [basic!, ...cases, ...variants];
    const sample = props.filter(p => p.demo !== undefined);
    const fixed = sample.filter(p => p.name !== 'children').map(p => attrOf(p.name, p.demo));
    const inner = sample.find(p => p.name === 'children')?.demo;
    const imports = `import { ${importsOf(comp.exportName, props.map(p => p.demo))} } from '${pkgOf(c)}';`;
    const meta = { exportName: comp.exportName, imports, fixed, inner: inner === undefined ? '' : [inner].flat().map(x => (isElement(x) ? elementOf(x) : String(x))).join('\n'), demos: demos.map(x => ({ id: x.id, items: x.items })), props: props.map(p => ({ name: p.name, type: p.type, values: p.type === 'enum' ? Object.values(p.values ?? {}) : undefined, def: p.def, demo: p.demo, start: p.start })) };
    const script = `<script id="meta" type="application/json">${JSON.stringify(meta).replace(/</g, '\\u003c')}</script>
<script src="/docs/${c.slug}/_/preview.js?v=${c.seq}"></script>
<script>(function(){var M=JSON.parse(document.getElementById('meta').textContent),m=window.__midas;if(!m){document.getElementById('stage').innerHTML='<p class="d-warn">The preview could not be loaded.</p>';return}
var C=m.lib[M.exportName],stage=document.getElementById('stage'),root=m.createRoot(stage),st={};
function dflt(p){return p.def===undefined?(p.type==='boolean'?false:p.type==='enum'?p.values[0]:''):p.def}
function made(v,k){if(Array.isArray(v))return v.map(made);if(v&&typeof v==='object'&&!v.$){var q={};for(var j in v)q[j]=made(v[j],k);return q}
if(v&&v.$){var o=Object.assign({},v,{key:k});delete o.$;for(var n in o)if(n!=='key')o[n]=made(o[n]);return m.lib[v.$]?m.createElement(m.lib[v.$],o):null}return v}
function props(it){var o={};for(var n in it)o[n]=made(it[n]);return o}
function start(){M.props.forEach(function(p){var v=p.demo!==undefined?p.demo:p.start;if(v!==undefined)st[p.name]=v})}
function now(p){return p.name in st?st[p.name]:dflt(p)}
start();
var bar=document.getElementById('controls');
function set(p,v){if(v===dflt(p))delete st[p.name];else st[p.name]=v;draw()}
function el(tag,cls){var e=document.createElement(tag);if(cls)e.className=cls;return e}
function build(){if(!bar)return;bar.innerHTML='';M.props.forEach(function(p){if(p.type==='node'||p.demo!==undefined)return;var bool=p.type==='boolean',l=el(bool||p.type==='enum'&&p.values.length<=6?'div':'label',bool?'d-field d-bool':'d-field'),n=el('span'),i;n.textContent=p.name;l.appendChild(n);
if(p.type==='enum'&&p.values.length<=6){i=el('div','d-seg');i.setAttribute('role','group');i.setAttribute('aria-label',p.name);p.values.forEach(function(v){var o=el('button');o.type='button';o.textContent=v;o.setAttribute('aria-pressed',v===now(p));o.onclick=function(){[].forEach.call(i.children,function(c){c.setAttribute('aria-pressed',c===o)});set(p,v)};i.appendChild(o)})}
else if(p.type==='enum'){i=el('select');p.values.forEach(function(v){var o=el('option');o.value=v;o.textContent=v;if(v===now(p))o.selected=true;i.appendChild(o)});i.onchange=function(){set(p,i.value)}}
else if(bool){i=el('input','d-switch');i.type='checkbox';i.setAttribute('role','switch');i.setAttribute('aria-label',p.name);i.checked=!!now(p);i.onchange=function(){set(p,i.checked)}}
else{var num=p.type==='number';i=el('input');i.type=num?'number':'text';i.value=now(p);i.oninput=function(){set(p,num?Number(i.value):i.value)}}
l.appendChild(i);bar.appendChild(l)})}
build();var rs=document.getElementById('reset');if(rs)rs.onclick=function(){M.props.forEach(function(p){if(p.demo===undefined)delete st[p.name]});start();build();draw()};
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')}
M.demos.forEach(function(d){var el=document.querySelector('#demo-'+d.id+' .d-show');m.createRoot(el).render(d.items.map(function(it,i){return m.createElement(C,Object.assign({key:i},props(it)))}))});
function draw(){root.render(m.createElement(C,props(st)));var a=[];M.props.forEach(function(p){if(p.type==='node'||p.demo!==undefined||!(p.name in st))return;var v=st[p.name];a.push(typeof v==='boolean'?(v?p.name:p.name+'={false}'):p.name+'="'+String(v).replace(/"/g,'&quot;')+'"')});
var all=a.concat(M.fixed),name=M.exportName,long=all.join(' ').length>60||all.some(function(x){return x.indexOf('\\n')>=0});
var s='<'+name+(all.length?(long?'\\n  '+all.join('\\n').replace(/\\n/g,'\\n  ')+'\\n':' '+all.join(' ')):'');
s+=M.inner?'>\\n  '+M.inner.replace(/\\n/g,'\\n  ')+'\\n</'+name+'>':(long&&all.length?'':' ')+'/>';
s=M.imports+'\\n\\n'+s;
var nums=s.split('\\n').map(function(_,i){return i+1}).join('\\n');
document.querySelector('#code>div:last-child').innerHTML='<pre><span class="d-ln" aria-hidden="true">'+nums+'</span><code>'+esc(s).replace(/"[^"\\n]*"|'[^'\\n]*'/g,'<span class="t-s">$&</span>').replace(/(&lt;\\/?)([A-Z]\\w*)/g,'$1<span class="t-t">$2</span>')+'</code></pre>'}
draw();${live.map(x => `(${x.run})(m,document.querySelector('#demo-${x.id} .d-show'));`).join('')}})()</script>`;
    const examples = `<h2 id="examples">Examples</h2>
${demos.map(x => `<section id="demo-${x.id}" class="d-demo"><h3>${esc(x.title)}</h3><p class="d-sub">${esc(x.text)}</p><div class="d-box"><div class="d-tabs" role="tablist"><button type="button" role="tab" data-tab="preview" aria-selected="true">Preview</button><button type="button" role="tab" data-tab="code" aria-selected="false">Code</button></div><div class="d-show${stretch}" data-theme="light"></div><div class="d-src" hidden>${head('TSX')}${pre((x.named ? `import { ${importsOf(comp.exportName, x.items)} } from '${pkgOf(c)}';\n\n` : '') + x.items.map(i => jsxOf(comp.exportName, props, i)).join('\n'))}</div></div></section>`).join('')}${live.map(x => `<section id="demo-${x.id}" class="d-demo"><h3>${esc(x.title)}</h3><p class="d-sub">${esc(x.text)}</p><div class="d-box"><div class="d-tabs" role="tablist"><button type="button" role="tab" data-tab="preview" aria-selected="true">Preview</button><button type="button" role="tab" data-tab="code" aria-selected="false">Code</button></div><div class="d-show d-fill" data-theme="light"></div><div class="d-src" hidden>${head('TSX')}${pre(x.code(pkgOf(c)))}</div></div></section>`).join('')}`;
    const names = comp.tokens?.names ?? [];
    const tokens = names.length ? `<h2 id="tokens">Design tokens</h2><p class="d-sub">The CSS variables of the component, with the values of the playground above: change a control or the theme and they follow. Override one through the <code>style</code> prop.</p>
<div class="d-box d-scroll d-tokens" data-root="${esc(comp.tokens!.root)}"><table><thead><tr><th>Variable</th><th>Value</th></tr></thead><tbody>${names.map(n => `<tr data-token="${esc(n)}"><td><code>${esc(n)}</code></td><td><i class="d-swatch" hidden></i><code></code></td></tr>`).join('')}</tbody></table></div>
<script>(function(){var box=document.querySelector('.d-tokens'),stage=document.getElementById('stage'),wait;
function fill(){wait=0;var el=stage.querySelector('.'+box.dataset.root)||stage.firstElementChild;if(!el)return;var s=getComputedStyle(el);box.querySelectorAll('tr[data-token]').forEach(function(tr){var v=s.getPropertyValue(tr.dataset.token).trim(),w=tr.querySelector('.d-swatch'),c=!!v&&!/^[\\d.-]/.test(v)&&CSS.supports('color',v);tr.hidden=!v;tr.querySelector('td+td code').textContent=v;w.hidden=!c;w.style.background=c?v:''})}
function later(){if(!wait)wait=requestAnimationFrame(fill)}
new MutationObserver(later).observe(stage,{attributes:true,childList:true,subtree:true});later()})()</script>` : '';
    const toc = `<aside class="d-toc" aria-label="On this page"><b>On this page</b><a href="#playground">Playground</a><a href="#examples">Examples</a>${[...demos, ...live].map(x => `<a class="d-sec" href="#demo-${x.id}">${esc(x.title)}</a>`).join('')}<a href="#api">Props</a>${tokens ? '<a href="#tokens">Design tokens</a>' : ''}${d?.a11y?.length ? '<a href="#a11y">Accessibility</a>' : ''}</aside>`;
    const body = `<div class="d-page"><div>${d?.category || comp.group ? `<span class="d-pill">${esc(d?.category || comp.group!.name)}</span>` : ''}${comp.interactive ? '<span class="d-pill">Interactive</span>' : ''}${d?.status ? `<span class="d-pill">${esc(d.status)}</span>` : ''}<h1>${esc(comp.name)}</h1>
${d?.description ? `<p class="d-lead">${esc(d.description)}</p>` : ''}
${copyable(`import { ${comp.exportName} } from '${pkgOf(c)}';`)}
${preview}
${d?.dos?.length || d?.donts?.length ? `<h2>When to use</h2><div class="d-cols"><div class="d-do"><b>Do</b>${list(d?.dos)}</div><div class="d-dont"><b>Don't</b>${list(d?.donts)}</div></div>` : ''}
${examples}
<h2 id="api">Props</h2>
${props.length ? `<div class="d-box d-scroll"><table><thead><tr><th>Prop</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody>${rows}</tbody></table></div><p class="d-sub">Every component also takes <code>className</code>, <code>style</code> and <code>testId</code>.</p>` : '<p class="d-sub">No props besides <code>className</code>, <code>style</code> and <code>testId</code>.</p>'}
${tokens}
${d?.a11y?.length ? `<h2 id="a11y">Accessibility</h2>${list(d.a11y)}` : ''}</div>${toc}</div>`;
    return layout(c, `c:${comp.exportName}`, comp.name, body + script, `<link rel="stylesheet" href="/docs/${c.slug}/_/tokens.css?v=${c.seq}"><link rel="stylesheet" href="/docs/${c.slug}/_/styles.css?v=${c.seq}">`);
}

export const notFoundPage = (message: string) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Documentation</title><style>${CSS}</style><main style="max-width:560px;margin:15vh auto;padding:0 24px"><h1>Documentation</h1><p class="d-lead">${esc(message)}</p><p><a href="/">Open Midas</a></p></main>`;
