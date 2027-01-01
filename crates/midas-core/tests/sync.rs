use midas_core::document::Document;
use midas_core::sync::{compute_commit_scope, plan_dirty_sync};

#[test]
fn plain_layer_edit_does_not_affect_components() {
    let doc = Document::load(r#"{"pages":[{"id":"p1","nodes":[
        {"id":"r1","type":"rect","x":0,"y":0,"w":10,"h":10},
        {"id":"m1","type":"frame","component":true,"w":100,"h":40},
        {"id":"i1","type":"frame","isInstance":true,"sourceId":"m1","w":100,"h":40}
    ]}]}"#).unwrap();
    let scope = compute_commit_scope(&doc, &["r1".into()]);
    assert!(!scope.affects_components);
    assert!(scope.dirty_roots.is_empty());
    assert!(scope.dirty_instances.is_empty());
    assert!(plan_dirty_sync(&doc, &["r1".into()]).is_empty());
}

#[test]
fn master_edit_syncs_only_its_unoverridden_instances() {
    let doc = Document::load(r#"{"pages":[{"id":"p1","nodes":[
        {"id":"m1","type":"frame","component":true,"w":120,"h":44,"radius":8},
        {"id":"i1","type":"frame","isInstance":true,"sourceId":"m1","w":100,"h":40,"radius":4},
        {"id":"i2","type":"frame","isInstance":true,"sourceId":"m1","w":100,"h":40,"overrides":{"w":200}},
        {"id":"m2","type":"frame","component":true,"w":80,"h":30},
        {"id":"i3","type":"frame","isInstance":true,"sourceId":"m2","w":80,"h":30}
    ]}]}"#).unwrap();
    let scope = compute_commit_scope(&doc, &["m1".into()]);
    assert!(scope.affects_components);
    assert_eq!(scope.dirty_roots, vec!["m1"]);
    assert_eq!(scope.dirty_instances, vec!["i1", "i2"]);

    let cmds = plan_dirty_sync(&doc, &["m1".into()]);
    assert!(cmds.len() >= 3);
    // i2 has an override for `w`, so it must NOT get a `w` command.
    let i2_w = cmds.iter().any(|c| matches!(c, midas_core::edit::Command::Set { on: midas_core::edit::Target::Node(id), path, .. } if id == "i2" && path.len() == 1 && matches!(&path[0], midas_core::edit::Key::Name(k) if k == "w")));
    assert!(!i2_w);
    // i3 belongs to m2 (unrelated) and must NOT be touched.
    let i3_any = cmds.iter().any(|c| matches!(c, midas_core::edit::Command::Set { on: midas_core::edit::Target::Node(id), .. } if id == "i3"));
    assert!(!i3_any);
}
