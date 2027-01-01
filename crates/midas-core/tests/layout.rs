use midas_core::document::Document;
use midas_core::edit::{Command, Key, Target};
use midas_core::json::Value;
use midas_core::layout::plan_dirty_layout;
use std::collections::HashMap;

fn num_for(cmds: &[Command], id: &str, key: &str) -> Option<f64> {
    cmds.iter().find_map(|c| match c {
        Command::Set { on: Target::Node(nid), path, value: Value::Num(v) }
            if nid == id && path.len() == 1 && matches!(&path[0], Key::Name(k) if k == key) => Some(*v),
        _ => None,
    })
}

#[test]
fn auto_layout_hug_and_position_dirty_subtree_only() {
    let doc = Document::load(r#"{"pages":[{"id":"p1","nodes":[
        {"id":"f","type":"frame","layout":"horizontal","pad":8,"gap":10,"layoutSizingH":"hug","layoutSizingV":"hug","w":10,"h":10},
        {"id":"a","type":"rect","parentId":"f","x":0,"y":0,"w":30,"h":20,"visible":true},
        {"id":"b","type":"rect","parentId":"f","x":0,"y":0,"w":50,"h":24,"visible":true},
        {"id":"other","type":"frame","layout":"horizontal","pad":4,"gap":4,"layoutSizingH":"hug","w":1,"h":1},
        {"id":"oa","type":"rect","parentId":"other","x":0,"y":0,"w":20,"h":20,"visible":true}
    ]}]}"#).unwrap();
    let cmds = plan_dirty_layout(&doc, &["a".into()], &HashMap::new());
    assert_eq!(num_for(&cmds, "f", "w"), Some(106.0));
    assert_eq!(num_for(&cmds, "f", "h"), Some(40.0));
    assert_eq!(num_for(&cmds, "a", "x"), Some(8.0));
    assert_eq!(num_for(&cmds, "b", "x"), Some(48.0));
    // Unrelated frame `other` must NOT be recomputed.
    assert!(num_for(&cmds, "other", "w").is_none());
}

#[test]
fn grid_24_col_positions_and_widths() {
    let doc = Document::load(r#"{"pages":[{"id":"p1","nodes":[
        {"id":"g","type":"frame","layout":"grid","pad":0,"gap":0,"w":240,"h":100,"layoutSizingH":"fixed","layoutSizingV":"hug"},
        {"id":"c1","type":"rect","parentId":"g","colSpan":12,"w":10,"h":30,"visible":true},
        {"id":"c2","type":"rect","parentId":"g","colSpan":12,"w":10,"h":50,"visible":true}
    ]}]}"#).unwrap();
    let cmds = plan_dirty_layout(&doc, &["c1".into()], &HashMap::new());
    assert_eq!(num_for(&cmds, "c1", "w"), Some(120.0));
    assert_eq!(num_for(&cmds, "c2", "x"), Some(120.0));
    assert_eq!(num_for(&cmds, "g", "h"), Some(50.0));
}
