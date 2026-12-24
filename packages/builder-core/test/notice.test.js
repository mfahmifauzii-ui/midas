// Notification and Message (antd notification, message): templates with a `notice` that Play and the export float at an edge of the screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPLATES } from '../src/behavior-engine/registry.js';
import { validateTemplateSchema } from '../src/behavior-engine/validate-schema.js';
import { resolveProps } from '../src/behavior-engine/instance-props.js';
import { iconRoleOf } from '../src/behavior-engine/icon-set.js';

const notification = TEMPLATES.get('antd-notification'), message = TEMPLATES.get('antd-message');
const valid = t => validateTemplateSchema(t, { templateIds: new Set(TEMPLATES.keys()), schemas: TEMPLATES });

test('Notification and Message are valid, and Toast is gone', () => {
    assert.deepEqual(valid(notification), []);
    assert.deepEqual(valid(message), []);
    assert.equal(TEMPLATES.get('antd-toast'), undefined);
});

test('the notice says where the box stands, how long it stays and what pauses it', () => {
    assert.deepEqual(notification.notice, { placement: 'placement', duration: 'duration', pauseOnHover: 'pauseOnHover', gap: 'stackGap', inset: 'stackInset', progress: 'progressBar' });
    assert.deepEqual(notification.props.placement.options, ['topLeft', 'topRight', 'bottomLeft', 'bottomRight', 'top', 'bottom']);
    assert.equal(notification.props.duration.default, 4.5);
    assert.equal(message.notice.placement, 'top');
    assert.equal(message.notice.content, 'label');
    assert.equal(message.props.duration.default, 3);
    assert.deepEqual(valid({ ...message, notice: { ...message.notice, placement: 'left' } }), ['notice placement must be one of topLeft, topRight, bottomLeft, bottomRight, top, bottom, or an enum prop of them']);
    assert.deepEqual(valid({ ...message, notice: { ...message.notice, duration: 'label', progress: 'nothing' } }), ['notice duration must name a number prop (seconds, 0 keeps it)', 'notice progress must name a frame of the anatomy']);
});

test('the type picks the glyph; none draws no icon, loading draws the turning arc', () => {
    for (const [type, role] of [['success', 'alertSuccess'], ['info', 'alertInfo'], ['warning', 'alertWarning'], ['error', 'alertError']]) {
        const props = resolveProps(notification, { type });
        assert.equal(props.iconShown, true);
        assert.equal(iconRoleOf(notification.icons[0], props), role);
    }
    assert.equal(resolveProps(notification, { type: 'none' }).iconShown, false);
    assert.equal(resolveProps(message, { type: 'loading' }).iconShown, false);
    assert.deepEqual(message.anatomy.find(a => a.id === 'spinner').shownWhen, { prop: 'type', is: 'loading' });
});

test('Play marks a notice with its placement, duration and pause, and its progress bar', async () => {
    const { playRootOf } = await import('./helpers/play-root.js');
    const root = playRootOf(notification, { placement: 'bottomLeft', duration: 2, showProgress: true }).root;
    assert.equal(root.attrs['data-notice'], '');
    assert.equal(root.attrs['data-notice-placement'], 'bottomLeft');
    assert.equal(root.attrs['data-notice-duration'], '2');
    assert.equal(root.attrs['data-notice-pause'], '');
    assert.equal(root.attrs['data-notice-gap'], '--antd-notification-stack-gap');
    const find = (el, test) => test(el) ? el : (el.children ?? []).map(c => find(c, test)).find(Boolean);
    assert.ok(find(root, el => el.attrs?.['data-notice-progress'] === ''), 'the bar is marked');
    const msg = playRootOf(message, { pauseOnHover: false }).root;
    assert.equal(msg.attrs['data-notice-placement'], 'top');
    assert.equal(msg.attrs['data-notice-duration'], '3');
    assert.equal('data-notice-pause' in msg.attrs, false);
});

test('the stack stands at its placement, and the clock pauses and goes on', async () => {
    const { noticeStackStyle, noticeClock } = await import('../src/prototype/notice.js');
    assert.deepEqual(noticeStackStyle('topRight', '24px', '16px'), { position: 'absolute', display: 'flex', flexDirection: 'column', gap: '16px', top: '24px', right: '24px', alignItems: 'flex-end', pointerEvents: 'none' });
    assert.deepEqual(noticeStackStyle('bottom', '8px', '8px'), { position: 'absolute', display: 'flex', flexDirection: 'column-reverse', gap: '8px', bottom: '8px', left: '50%', transform: 'translateX(-50%)', alignItems: 'center', pointerEvents: 'none' });
    let t = 0;
    const clock = noticeClock(2, () => t);
    t = 500; assert.equal(clock.left(), 1500);
    clock.pause(); t = 5000; assert.equal(clock.left(), 1500, 'held by the pointer');
    clock.resume(); t = 5500; assert.equal(clock.left(), 1000);
    assert.equal(noticeClock(0, () => t).left(), null, '0 keeps it');
});

test('the export gives each notice antd\'s hook, the stack in the stylesheet, and a bar that shrinks over the duration', async () => {
    const { generateComponent, componentNameOf } = await import('../src/behavior-engine/codegen.js');
    const { modelFor } = await import('./helpers/box-template.js');
    const files = t => {
        const m = modelFor(t);
        const out = generateComponent(t, m.binding, m.variables, componentNameOf(t), m.frame, id => m.created.filter(x => x.parentId === id), { composed: id => modelFor(TEMPLATES.get(id)).binding });
        assert.deepEqual(out.problems, []);
        return { tsx: out.files[`${componentNameOf(t)}.tsx`], css: out.files[`${componentNameOf(t)}.css`] };
    };
    const n = files(notification);
    assert.match(n.tsx, /export function useNotification\(\): \[NotificationApi, ReactNode\]/);
    assert.match(n.tsx, /success: \(args: NotificationArgs\) => open\(\{ \.\.\.args, type: "success" \}\),/);
    assert.match(n.tsx, /const seconds = args\.duration \?\? 4\.5;/);
    assert.match(n.tsx, /items\.filter\(i => \(i\.placement \?\? "topRight"\) === place\)/);
    assert.match(n.tsx, /onClose=\{\(\) => close\(\{ key, onClose \}\)\}/);
    assert.match(n.tsx, /'--antd-notification-notice-duration': `\$\{duration\}s`/);
    assert.match(n.tsx, /data-notice-pause=\{pauseOnHover \|\| undefined\}/);
    assert.match(n.css, /\.antd-notification-stack \{\n  position: fixed;\n  z-index: var\(--z-toast\);/);
    assert.match(n.css, /\.antd-notification-stack\[data-stack\$="Right"\] > \.antd-notification \{\n  margin-right: var\(--antd-notification-stack-inset\);/);
    assert.match(n.css, /\.antd-notification-progressBar \{\n  transform-origin: left;\n  animation: antd-notification-progress var\(--antd-notification-notice-duration\) linear forwards;/);
    assert.match(n.css, /\.antd-notification\[data-notice-pause\]:hover \.antd-notification-progressBar \{\n  animation-play-state: paused;/);
    const m = files(message);
    assert.match(m.tsx, /export function useMessage\(\): \[MessageApi, ReactNode\]/);
    assert.match(m.tsx, /loading: \(label: string, duration\?: number, onClose\?: \(\) => void\) => open\(\{ type: "loading", label, duration, onClose \}\),/);
    assert.match(m.tsx, /const places = items\.length \? \["top"\] : \[\];/);
    assert.doesNotMatch(m.tsx, /<Message [^>]*onClose=/, 'a Message has no close');
});

test('an empty icon prop draws its role\'s glyph in the export: the type\'s glyph, the close', async () => {
    const { generateComponent, componentNameOf } = await import('../src/behavior-engine/codegen.js');
    const { modelFor } = await import('./helpers/box-template.js');
    const m = modelFor(notification);
    const tsx = generateComponent(notification, m.binding, m.variables, 'Notification', m.frame, id => m.created.filter(x => x.parentId === id), { composed: id => modelFor(TEMPLATES.get(id)).binding }).files['Notification.tsx'];
    assert.match(tsx, /\{icon \?\? \(type === "success" \? <svg viewBox="0 0 24 24"[^]*?type === "error" \? <svg[^]*?: null\)\}/);
    assert.match(tsx, /\{closeIcon \?\? <svg viewBox="0 0 24 24"/);
});
