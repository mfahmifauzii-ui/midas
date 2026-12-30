//! The typed document: every file of the repository comes out of a load and a save byte for byte.
use midas_core::document::{Document, LoadError};
use std::fs;
use std::path::PathBuf;

fn repo(path: &str) -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../..").join(path)
}

fn repository_files() -> Vec<PathBuf> {
    let mut files: Vec<PathBuf> = fs::read_dir(repo("scripts/fixtures")).unwrap().map(|e| e.unwrap().path()).filter(|p| p.extension().is_some_and(|e| e == "midas")).collect();
    files.push(repo("testing.midas"));
    files.sort();
    files
}

#[test]
fn every_repository_file_round_trips_byte_for_byte() {
    let files = repository_files();
    assert!(files.len() >= 9, "{files:?}");
    for path in files {
        let text = fs::read_to_string(&path).unwrap();
        let saved = Document::load(&text).unwrap_or_else(|e| panic!("{path:?}: {e}")).save();
        let at = text.bytes().zip(saved.bytes()).position(|(a, b)| a != b);
        assert!(saved == text, "{path:?} differs at byte {at:?} ({} bytes read, {} written)", text.len(), saved.len());
    }
}

#[test]
fn pages_nodes_variables_and_behavior_are_typed() {
    let doc = Document::load(&fs::read_to_string(repo("scripts/fixtures/behavior-fixture.midas")).unwrap()).unwrap();
    let pages = doc.pages.as_ref().unwrap();
    let nodes: Vec<_> = pages.iter().flat_map(|p| p.nodes.iter().flatten()).collect();
    assert!(nodes.iter().all(|n| n.id.is_some() && n.kind.is_some() && n.x.is_some() && n.w.is_some()));
    let master = nodes.iter().find(|n| n.behavior.as_ref().is_some_and(|b| b.template_id.is_some())).unwrap();
    assert_eq!(master.component, Some(true));
    assert!(nodes.iter().any(|n| n.is_instance == Some(true) && n.source_id.is_some() && n.behavior.as_ref().is_some_and(|b| b.props.is_some())));
    let variables = doc.variables.as_ref().unwrap();
    let collection = &variables.collections.as_ref().unwrap()[0];
    assert!(collection.modes.as_ref().unwrap()[0].id.is_some());
    assert!(variables.items.as_ref().unwrap().iter().all(|v| v.collection_id.is_some() && v.values.is_some()));
}

/// No modelled field of the repository's files is left in the untyped rest because its type was guessed wrong.
#[test]
fn no_modelled_field_is_read_as_unmodelled() {
    for path in repository_files() {
        let doc = Document::load(&fs::read_to_string(&path).unwrap()).unwrap();
        assert_eq!(doc.mistyped(), Vec::<String>::new(), "{path:?}");
    }
}

#[test]
fn unmodelled_and_unexpected_values_are_kept_in_place() {
    let text = r#"{"format":"midas","zzz":{"b":1,"a":2},"pages":[{"id":"p","later":[1],"name":"P","nodes":[{"id":"n","gap":"auto","parentId":null,"mystery":true,"x":1.5,"behavior":{"version":2,"slot":"s","extra":0}}]}],"version":1}"#;
    let doc = Document::load(text).unwrap();
    let node = &doc.pages.as_ref().unwrap()[0].nodes.as_ref().unwrap()[0];
    assert_eq!((node.gap, node.parent_id.clone(), node.x), (None, Some(None), Some(1.5)));
    assert_eq!(doc.save(), text);
    assert_eq!(doc.mistyped(), ["pages[0].nodes[0].gap"]);
}

#[test]
fn a_field_written_or_removed_is_saved_so() {
    let mut doc = Document::load(r#"{"name":"a","pageId":"p","pages":[]}"#).unwrap();
    doc.name = Some("b".into());
    doc.page_id = None;
    doc.version = Some(1.0);
    assert_eq!(doc.save(), r#"{"name":"b","pages":[],"version":1}"#);
}

fn refusal(text: &str) -> String {
    match Document::load(text) {
        Err(LoadError::Behavior(message)) => message,
        other => panic!("{other:?}"),
    }
}

#[test]
fn an_unknown_behavior_version_of_a_node_is_refused_with_the_js_message() {
    let text = r#"{"pages":[{"name":"Home","nodes":[{"id":"n1","name":"Save","behavior":{"version":3,"props":{}}}]}]}"#;
    assert_eq!(refusal(text), "Cannot open this file: behavior data on \"Save\" (n1) on page \"Home\" is invalid: behavior version 3 is not version 2. This build reads behavior version 2.");
    let text = r#"{"pages":[{"nodes":[{"id":"n1","behavior":{}}]}]}"#;
    assert_eq!(refusal(text), "Cannot open this file: behavior data on \"undefined\" (n1) on page \"undefined\" is invalid: behavior version undefined is not version 2. This build reads behavior version 2.");
    let text = r#"{"pages":[{"name":"P","nodes":[{"id":"n","name":"N","behavior":null}]}]}"#;
    assert_eq!(refusal(text), "Cannot open this file: behavior data on \"N\" (n) on page \"P\" is invalid: behavior must be an object. This build reads behavior version 2.");
}

#[test]
fn an_unknown_behavior_version_of_the_document_is_refused_with_the_js_message() {
    assert_eq!(refusal(r#"{"behavior":{"version":1,"templates":{}},"pages":[]}"#), "Cannot open this file: the custom templates are invalid: behavior version 1 is not version 2. This build reads behavior version 2.");
    assert_eq!(refusal(r#"{"behavior":[],"pages":[]}"#), "Cannot open this file: the custom templates are invalid: behavior must be an object. This build reads behavior version 2.");
}

#[test]
fn text_that_is_no_json_object_does_not_load() {
    assert!(matches!(Document::load("[1]"), Err(LoadError::Shape(_))));
    assert!(matches!(Document::load(r#"{"pages":{}}"#), Err(LoadError::Shape(_))));
    assert!(matches!(Document::load(r#"{"pages":[{"nodes":[1]}]}"#), Err(LoadError::Shape(_))));
    assert!(matches!(Document::load("{"), Err(LoadError::Syntax(_))));
}
