/**
 * Examples that only make sense while they hold state (a box that checks all the others, a banner that changes its message).
 * `code` is what a reader copies; `run` is the same thing for the preview, written without JSX or hooks because it runs in the page as it is.
 */
export interface LiveDemo { id: string; title: string; text: string; needs: string[]; code: (pkg: string) => string; run: string }

const checkAll: LiveDemo = {
    id: 'check-all', title: 'Check all', text: 'One box stands for the whole group: checked, empty or partly picked.', needs: ['Checkbox', 'CheckboxGroup'],
    code: pkg => `import { useState } from 'react';
import { Checkbox, CheckboxGroup } from '${pkg}';

const channels = ['Email', 'SMS', 'Push'].map(label => ({ value: label, label }));

export function Notifications() {
  const [picked, setPicked] = useState(['Email']);
  const all = picked.length === channels.length;
  return (
    <>
      <Checkbox label="All channels" checked={all} indeterminate={!all && picked.length > 0}
        onChange={() => setPicked(all ? [] : channels.map(c => c.value))} />
      <CheckboxGroup options={channels} value={picked} onChange={setPicked} />
    </>
  );
}`,
    run: `function(m,box){var channels=['Email','SMS','Push'].map(function(l){return{value:l,label:l}}),picked=['Email'],root=m.createRoot(box);
function set(v){picked=v;draw()}
function draw(){var all=picked.length===channels.length;root.render(m.createElement('div',{style:{display:'grid',gap:8,justifyItems:'start'}},
m.createElement(m.lib.Checkbox,{label:'All channels',checked:all,indeterminate:!all&&picked.length>0,onChange:function(){set(all?[]:channels.map(function(c){return c.value}))}}),
m.createElement(m.lib.CheckboxGroup,{options:channels,value:picked,onChange:set})))}
draw()}`,
};

const rotating: LiveDemo = {
    id: 'rotating', title: 'Rotating banner', text: 'Several notices share one banner, a few seconds each.', needs: ['Alert'],
    code: pkg => `import { useEffect, useState } from 'react';
import { Alert } from '${pkg}';

const notices = ['Maintenance tonight at 22:00', 'Version 2 is out', 'Invite your team for free'];

export function Notices() {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setAt(i => (i + 1) % notices.length), 3000);
    return () => clearInterval(timer);
  }, []);
  return <Alert banner type="warning" label={notices[at]} style={{ width: '100%' }} />;
}`,
    run: `function(m,box){var notices=['Maintenance tonight at 22:00','Version 2 is out','Invite your team for free'],at=0,root=m.createRoot(box);
function draw(){root.render(m.createElement(m.lib.Alert,{banner:true,type:'warning',label:notices[at],style:{width:'100%'}}))}
draw();setInterval(function(){at=(at+1)%notices.length;draw()},3000)}`,
};

const LIVE: Record<string, LiveDemo[]> = { Checkbox: [checkAll], CheckboxGroup: [checkAll], Alert: [rotating] };

/** The live examples of a component whose parts the library publishes. */
export const liveDemosOf = (exportName: string, published: Set<string>): LiveDemo[] => (LIVE[exportName] ?? []).filter(d => d.needs.every(n => published.has(n)));
