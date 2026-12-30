/**
 * Examples that only make sense while they hold state (a box that checks all the others, tabs the reader closes).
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

const editableTabs: LiveDemo = {
    id: 'editable', title: 'Add and close', text: 'Tabs the reader opens and closes, like documents.', needs: ['Tabs'],
    code: pkg => `import { useRef, useState } from 'react';
import { Tabs } from '${pkg}';

export function Documents() {
  const [keys, setKeys] = useState(['Draft 1', 'Draft 2']);
  const [active, setActive] = useState('Draft 1');
  const made = useRef(2);
  return (
    <Tabs type="card" closable activeKey={active} onChange={setActive}
      items={keys.map(key => ({ key, label: key, children: key }))}
      onEdit={(target, action) => {
        if (action === 'add') {
          const key = \`Draft \${++made.current}\`;
          setKeys(all => [...all, key]);
          setActive(key);
        } else {
          const rest = keys.filter(k => k !== target);
          setKeys(rest);
          if (target === active) setActive(rest[0]);
        }
      }} />
  );
}`,
    run: `function(m,box){var keys=['Draft 1','Draft 2'],active='Draft 1',made=2,root=m.createRoot(box);
function draw(){root.render(m.createElement(m.lib.Tabs,{type:'card',closable:true,style:{width:'100%'},activeKey:active,onChange:function(k){active=k;draw()},items:keys.map(function(k){return{key:k,label:k,children:k}}),
onEdit:function(t,a){if(a==='add'){var k='Draft '+(++made);keys=keys.concat(k);active=k}else{keys=keys.filter(function(x){return x!==t});if(t===active)active=keys[0]}draw()}}))}
draw()}`,
};

const expandable: LiveDemo = {
    id: 'expand-filter', title: 'Filter and expand', text: 'A column narrows the rows; a row opens to say more.', needs: ['Table', 'TableRow', 'TableCell'],
    code: pkg => `import { Table } from '${pkg}';

const columns = [
  { title: 'Name', dataIndex: 'name' },
  { title: 'City', dataIndex: 'city',
    filters: [{ text: 'Bandung', value: 'Bandung' }, { text: 'Jakarta', value: 'Jakarta' }],
    onFilter: (value, record) => record.city === value },
];
const people = [
  { key: '1', name: 'Ada', city: 'Bandung', note: 'Joined in March.' },
  { key: '2', name: 'Grace', city: 'Jakarta', note: 'Leads engineering.' },
];

export function People() {
  return <Table columns={columns} dataSource={people} expandable={{ expandedRowRender: record => record.note }} />;
}`,
    run: `function(m,box){m.createRoot(box).render(m.createElement(m.lib.Table,{style:{width:'100%'},columns:[{title:'Name',dataIndex:'name'},{title:'City',dataIndex:'city',filters:[{text:'Bandung',value:'Bandung'},{text:'Jakarta',value:'Jakarta'}],onFilter:function(v,r){return r.city===v}}],
dataSource:[{key:'1',name:'Ada',city:'Bandung',note:'Joined in March.'},{key:'2',name:'Grace',city:'Jakarta',note:'Leads engineering.'}],expandable:{expandedRowRender:function(r){return r.note}}}))}`,
};

const LIVE: Record<string, LiveDemo[]> = { CheckboxGroup: [checkAll], Tabs: [editableTabs], Table: [expandable] };

/** The live examples of a component whose parts the library publishes. */
export const liveDemosOf = (exportName: string, published: Set<string>): LiveDemo[] => (LIVE[exportName] ?? []).filter(d => d.needs.every(n => published.has(n)));
