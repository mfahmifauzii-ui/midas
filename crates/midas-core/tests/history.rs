//! Commands, transactions, undo and redo, on a small document and on every repository file.
use midas_core::document::Document;
use midas_core::edit::{diff_text, parse_commands};
use midas_core::history::{History, UNDO_LIMIT};

const DOC: &str = r#"{"format":"midas","version":1,"name":"F","pageId":"p","pages":[{"id":"p","name":"One","nodes":[{"id":"a","type":"frame","name":"A","parentId":null,"x":1,"odd":{"k":1,"l":[1,2,3]},"y":2},{"id":"b","type":"rect","name":"B","parentId":"a","x":0},{"id":"c","type":"rect","name":"C","parentId":"b"},{"id":"d","type":"rect","name":"D","parentId":null}]},{"id":"q","name":"Two","nodes":[]}],"variables":{"collections":[{"id":"s","name":"Size","modes":[{"id":"m","name":"M"}]}],"items":[{"id":"v","name":"padding","type":"number","collectionId":"s","values":{"m":4}}]}}"#;

fn open() -> History {
    History::new(Document::load(DOC).unwrap())
}

fn run(history: &mut History, commands: &str) -> String {
    diff_text(&history.apply(parse_commands(commands).unwrap()).unwrap())
}

/// One step, then undo back to the original bytes and redo back to the edited ones.
fn round(commands: &str, expected: &str) {
    let mut history = open();
    run(&mut history, commands);
    assert_eq!(history.save(), expected, "{commands}");
    assert!(history.undo().is_some(), "{commands}");
    assert_eq!(history.save(), DOC, "undo of {commands}");
    history.redo().unwrap();
    assert_eq!(history.save(), expected, "redo of {commands}");
}

#[test]
fn a_set_keeps_the_place_and_a_new_key_is_written_last() {
    round(r#"[{"op":"set","on":["node","a"],"path":["x"],"value":9},{"op":"set","on":["node","a"],"path":["w"],"value":5}]"#,
        &DOC.replace(r#""x":1,"odd":{"k":1,"l":[1,2,3]},"y":2}"#, r#""x":9,"odd":{"k":1,"l":[1,2,3]},"y":2,"w":5}"#));
}

#[test]
fn a_removed_key_added_again_goes_to_the_end() {
    round(r#"[{"op":"remove","on":["node","a"],"path":["x"]},{"op":"set","on":["node","a"],"path":["x"],"value":1}]"#,
        &DOC.replace(r#""x":1,"odd":{"k":1,"l":[1,2,3]},"y":2}"#, r#""odd":{"k":1,"l":[1,2,3]},"y":2,"x":1}"#));
}

#[test]
fn nested_members_and_array_elements() {
    round(r#"[{"op":"remove","on":["node","a"],"path":["odd","k"]},{"op":"remove","on":["node","a"],"path":["odd","l",1]},{"op":"set","on":["node","a"],"path":["odd","l",2],"value":7},{"op":"set","on":["node","a"],"path":["odd","n"],"value":true}]"#,
        &DOC.replace(r#"{"k":1,"l":[1,2,3]}"#, r#"{"l":[1,3,7],"n":true}"#));
}

#[test]
fn a_delete_takes_the_descendants_and_comes_back_in_place() {
    round(r#"[{"op":"delete","list":["nodes","p"],"id":"a"}]"#, &DOC.replace(r#"{"id":"a","type":"frame","name":"A","parentId":null,"x":1,"odd":{"k":1,"l":[1,2,3]},"y":2},{"id":"b","type":"rect","name":"B","parentId":"a","x":0},{"id":"c","type":"rect","name":"C","parentId":"b"},"#, ""));
}

#[test]
fn insert_reorder_and_move() {
    round(r#"[{"op":"insert","list":["nodes","p"],"value":{"id":"e","type":"rect","parentId":null}},{"op":"reorder","list":["nodes","p"],"id":"e","index":0}]"#,
        &DOC.replace(r#""nodes":[{"id":"a""#, r#""nodes":[{"id":"e","type":"rect","parentId":null},{"id":"a""#));
    round(r#"[{"op":"move","id":"d","parent":"a","index":0}]"#,
        &DOC.replace(r#",{"id":"d","type":"rect","name":"D","parentId":null}"#, "").replace(r#""nodes":[{"id":"a""#, r#""nodes":[{"id":"d","type":"rect","name":"D","parentId":"a"},{"id":"a""#));
    let b_and_c = r#"{"id":"b","type":"rect","name":"B","parentId":"a","x":0},{"id":"c","type":"rect","name":"C","parentId":"b"}"#;
    round(r#"[{"op":"move","id":"b","page":"q"}]"#,
        &DOC.replace(&format!("{b_and_c},"), "").replace(r#""nodes":[]"#, &format!(r#""nodes":[{}]"#, b_and_c.replace(r#""parentId":"a""#, r#""parentId":null"#))));
}

#[test]
fn pages_and_variables() {
    round(r#"[{"op":"delete","list":["pages"],"id":"q"},{"op":"insert","list":["variables"],"value":{"id":"w","name":"gap","type":"number","collectionId":"s","values":{"m":2}}},{"op":"set","on":["collection","s"],"path":["modes",1],"value":{"id":"n","name":"N"}},{"op":"set","on":["variable","v"],"path":["values","n"],"value":6},{"op":"set","on":["doc"],"path":["name"],"value":"G"}]"#,
        &DOC.replace(r#",{"id":"q","name":"Two","nodes":[]}"#, "").replace(r#""values":{"m":4}}"#, r#""values":{"m":4,"n":6}},{"id":"w","name":"gap","type":"number","collectionId":"s","values":{"m":2}}"#).replace(r#""name":"M"}]"#, r#""name":"M"},{"id":"n","name":"N"}]"#).replace(r#""name":"F""#, r#""name":"G""#));
}

#[test]
fn a_transaction_is_one_step_and_one_that_changes_nothing_is_none() {
    let mut history = open();
    history.begin("Drag");
    run(&mut history, r#"[{"op":"set","on":["node","a"],"path":["x"],"value":5}]"#);
    run(&mut history, r#"[{"op":"set","on":["node","a"],"path":["x"],"value":6}]"#);
    assert!(history.commit());
    assert_eq!(history.undo().unwrap().0, "Drag");
    assert_eq!(history.save(), DOC);
    for nothing in [
        r#"[{"op":"set","on":["node","a"],"path":["x"],"value":1}]"#,
        r#"[{"op":"set","on":["node","a"],"path":["x"],"value":5},{"op":"set","on":["node","a"],"path":["x"],"value":1}]"#,
        r#"[{"op":"set","on":["node","a"],"path":["w"],"value":5},{"op":"remove","on":["node","a"],"path":["w"]}]"#,
        r#"[{"op":"insert","list":["nodes","p"],"value":{"id":"e"}},{"op":"delete","list":["nodes","p"],"id":"e"}]"#,
        r#"[{"op":"reorder","list":["nodes","p"],"id":"d","index":0},{"op":"reorder","list":["nodes","p"],"id":"d","index":3}]"#,
    ] {
        history.begin("Nothing");
        run(&mut history, nothing);
        assert!(!history.commit(), "{nothing}");
        assert_eq!(history.save(), DOC, "{nothing}");
    }
    assert!(history.redo().is_some(), "a step of no change keeps the redo list");
    // A removed key written again stands last, which is a change.
    history.undo();
    history.begin("Order");
    run(&mut history, r#"[{"op":"remove","on":["node","a"],"path":["x"]},{"op":"set","on":["node","a"],"path":["x"],"value":1}]"#);
    assert!(history.commit());
}

#[test]
fn cancel_takes_the_transaction_back() {
    let mut history = open();
    history.begin("Edit");
    run(&mut history, r#"[{"op":"delete","list":["nodes","p"],"id":"b"},{"op":"set","on":["node","a"],"path":["x"],"value":9}]"#);
    assert!(!history.cancel().is_empty());
    assert_eq!(history.save(), DOC);
    assert!(history.undo().is_none());
}

#[test]
fn a_failing_command_takes_the_whole_batch_back() {
    let mut history = open();
    for failing in [
        r#"{"op":"set","on":["node","zz"],"path":["x"],"value":1}"#,
        r#"{"op":"insert","list":["nodes","q"],"value":{"id":"a"}}"#,
        r#"{"op":"set","on":["node","a"],"path":["id"],"value":"z"}"#,
        r#"{"op":"set","on":["doc"],"path":["pages"],"value":[]}"#,
        r#"{"op":"move","id":"a","parent":"c"}"#,
    ] {
        let commands = parse_commands(&format!(r#"[{{"op":"delete","list":["nodes","p"],"id":"d"}},{failing}]"#)).unwrap();
        assert!(history.apply(commands).is_err(), "{failing}");
        assert_eq!(history.save(), DOC, "{failing}");
        assert!(history.undo().is_none());
    }
}

#[test]
fn forty_steps_are_kept_and_a_new_step_drops_redo() {
    let mut history = open();
    for i in 0..UNDO_LIMIT + 5 {
        run(&mut history, &format!(r#"[{{"op":"set","on":["node","a"],"path":["x"],"value":{}}}]"#, i + 10));
    }
    let mut steps = 0;
    while history.undo().is_some() {
        steps += 1;
    }
    assert_eq!(steps, UNDO_LIMIT);
    run(&mut history, r#"[{"op":"set","on":["node","a"],"path":["x"],"value":2}]"#);
    assert!(history.redo().is_none());
}

#[test]
fn the_token_store_follows_the_variables() {
    use serde_json::json;
    let template = midas_core::tokens::Template::new(&json!({
        "id": "t", "props": { "size": { "source": "variable" } }, "tokens": { "fromSize": ["padding", "gap"] }, "tokenKinds": { "padding": "length", "gap": "length" },
    }));
    let mut history = open();
    let read = |history: &mut History, mode: &str| {
        let (binding, modes) = (json!({ "size": "s" }), json!({ "size": mode }));
        let resolved = history.editor().store().resolve(&template, binding.as_object().unwrap(), modes.as_object().unwrap());
        serde_json::to_string(&resolved.vars).unwrap()
    };
    assert_eq!(read(&mut history, "m"), r#"{"--t-padding":"4px"}"#);
    run(&mut history, r#"[{"op":"set","on":["variable","v"],"path":["values","m"],"value":8}]"#);
    assert_eq!(read(&mut history, "m"), r#"{"--t-padding":"8px"}"#);
    run(&mut history, r#"[{"op":"set","on":["variable","v"],"path":["name"],"value":"gap"}]"#);
    assert_eq!(read(&mut history, "m"), r#"{"--t-gap":"8px"}"#);
    run(&mut history, r#"[{"op":"set","on":["collection","s"],"path":["modes",1],"value":{"id":"n"}},{"op":"set","on":["variable","v"],"path":["values","n"],"value":1.5}]"#);
    assert_eq!(read(&mut history, "n"), r#"{"--t-gap":"1.5px"}"#);
    history.undo();
    history.undo();
    history.undo();
    assert_eq!(read(&mut history, "m"), r#"{"--t-padding":"4px"}"#);
}

fn derive(history: &mut History, commands: &str) -> Result<String, String> {
    history.apply_unrecorded(parse_commands(commands).unwrap()).map(|ops| diff_text(&ops))
}

#[test]
fn an_unrecorded_apply_is_no_step_and_keeps_redo() {
    let mut history = open();
    run(&mut history, r#"[{"op":"set","on":["node","a"],"path":["x"],"value":5}]"#);
    history.undo().unwrap();
    let diff = derive(&mut history, r#"[{"op":"set","on":["node","b"],"path":["x"],"value":7}]"#).unwrap();
    assert_eq!(diff, r#"[{"op":"set","on":["node","b"],"path":["x"],"value":7}]"#);
    assert!(history.undo().is_none());
    history.redo().unwrap();
    history.undo().unwrap();
    assert_eq!(history.save(), DOC.replace(r#""parentId":"a","x":0"#, r#""parentId":"a","x":7"#));
}

#[test]
fn an_unrecorded_apply_inside_a_transaction_is_not_taken_back() {
    let mut history = open();
    history.begin("Drag");
    derive(&mut history, r#"[{"op":"set","on":["node","b"],"path":["x"],"value":7}]"#).unwrap();
    assert!(!history.commit(), "a derived write alone is no step");
    history.begin("Drag");
    run(&mut history, r#"[{"op":"set","on":["node","a"],"path":["x"],"value":5}]"#);
    derive(&mut history, r#"[{"op":"set","on":["node","b"],"path":["x"],"value":8}]"#).unwrap();
    history.cancel();
    assert_eq!(history.save(), DOC.replace(r#""parentId":"a","x":0"#, r#""parentId":"a","x":8"#));
}

#[test]
fn layers_that_arrive_late_are_inserted_unrecorded_and_stay_through_undo() {
    let mut history = open();
    run(&mut history, r#"[{"op":"set","on":["page","q"],"path":["name"],"value":"Late"}]"#);
    derive(&mut history, r#"[{"op":"insert","list":["nodes","q"],"value":{"id":"e","type":"rect","parentId":null}}]"#).unwrap();
    history.undo().unwrap();
    assert_eq!(history.save(), DOC.replace(r#""nodes":[]"#, r#""nodes":[{"id":"e","type":"rect","parentId":null}]"#));
}

#[test]
fn an_unrecorded_apply_refuses_what_would_break_history_and_takes_nothing() {
    let mut history = open();
    for refused in [
        r#"{"op":"delete","list":["nodes","p"],"id":"d"}"#,
        r#"{"op":"reorder","list":["nodes","p"],"id":"d","index":0}"#,
        r#"{"op":"move","id":"d","parent":"a"}"#,
        r#"{"op":"set","on":["node","nope"],"path":["x"],"value":1}"#,
    ] {
        let batch = format!(r#"[{{"op":"set","on":["node","a"],"path":["x"],"value":5}},{refused}]"#);
        assert!(derive(&mut history, &batch).is_err(), "{refused}");
        assert_eq!(history.save(), DOC, "{refused}");
    }
    history.begin("Draw");
    run(&mut history, r#"[{"op":"insert","list":["nodes","p"],"value":{"id":"e"}}]"#);
    assert!(derive(&mut history, r#"[{"op":"insert","list":["nodes","p"],"value":{"id":"f"}}]"#).is_err(), "the list the transaction changed");
}

#[test]
fn undo_skips_what_an_unrecorded_apply_took_away() {
    let mut history = open();
    run(&mut history, r#"[{"op":"set","on":["node","a"],"path":["odd","k"],"value":2},{"op":"set","on":["node","a"],"path":["x"],"value":5}]"#);
    derive(&mut history, r#"[{"op":"remove","on":["node","a"],"path":["odd"]}]"#).unwrap();
    history.undo().unwrap();
    assert_eq!(history.save(), DOC.replace(r#""odd":{"k":1,"l":[1,2,3]},"#, ""));
    history.redo().unwrap();
}

#[test]
fn every_repository_file_takes_edits_and_gives_its_bytes_back() {
    let root = concat!(env!("CARGO_MANIFEST_DIR"), "/../..");
    let mut files = vec![format!("{root}/testing.midas")];
    files.extend(std::fs::read_dir(format!("{root}/scripts/fixtures")).unwrap().map(|e| e.unwrap().path().display().to_string()).filter(|p| p.ends_with(".midas")));
    for file in files {
        let text = std::fs::read_to_string(&file).unwrap();
        let mut history = History::new(Document::load(&text).unwrap());
        let page = history.editor().document().pages.as_ref().unwrap().iter().find(|p| p.nodes.as_ref().is_some_and(|n| !n.is_empty())).unwrap().clone();
        let ids: Vec<String> = page.nodes.unwrap().iter().filter_map(|n| n.id.clone()).collect();
        let page = page.id.unwrap();
        let mut steps = 0;
        for id in ids.iter().step_by(1 + ids.len() / 20) {
            let commands = format!(
                r#"[{{"op":"set","on":["node","{id}"],"path":["x"],"value":12.5}},{{"op":"remove","on":["node","{id}"],"path":["name"]}},{{"op":"set","on":["node","{id}"],"path":["name"],"value":"é"}},{{"op":"delete","list":["nodes","{page}"],"id":"{id}"}}]"#
            );
            // A layer may have gone with a parent deleted before it.
            if history.apply(parse_commands(&commands).unwrap()).is_ok() {
                steps += 1;
            }
        }
        let edited = history.save();
        for _ in 0..steps.min(UNDO_LIMIT) {
            history.undo().unwrap();
        }
        assert!(history.save() == text, "{file}");
        while history.redo().is_some() {}
        assert!(history.save() == edited, "{file}");
    }
}
