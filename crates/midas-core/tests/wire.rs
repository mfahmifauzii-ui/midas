use midas_core::edit::{Command, Key, List, Op, Target};
use midas_core::json::Value;
use midas_core::wire::{decode_commands, decode_diff, encode_commands, encode_diff};

#[test]
fn commands_round_trip_binary() {
    let cmds = vec![
        Command::Set {
            on: Target::Node("a".into()),
            path: vec![Key::Name("fills".into()), Key::Index(0), Key::Name("color".into())],
            value: Value::Str("#ff00aa".into()),
        },
        Command::Set { on: Target::Doc, path: vec![Key::Name("ok".into())], value: Value::Bool(true) },
        Command::Set { on: Target::Page("p1".into()), path: vec![Key::Name("n".into())], value: Value::Num(3.14159) },
        Command::Remove { on: Target::Variable("v1".into()), path: vec![Key::Name("desc".into())] },
        Command::Insert { list: List::Nodes("p1".into()), index: None, value: Value::Arr(vec![Value::Null, Value::Bool(false)]) },
        Command::Delete { list: List::Collections, id: "c1".into() },
        Command::Reorder { list: List::Pages, id: "p2".into(), index: 0 },
        Command::Move { id: "a".into(), parent: Some("f".into()), page: None, index: Some(1) },
    ];
    let encoded = encode_commands(&cmds);
    let decoded = decode_commands(&encoded).unwrap();
    assert_eq!(decoded, cmds);
}

#[test]
fn diff_ops_round_trip_binary() {
    let ops = vec![
        Op::Set { on: Target::Node("n1".into()), path: vec![Key::Name("x".into())], value: Value::Num(42.5), before: Some(Some("y".into())) },
        Op::Set { on: Target::Node("n2".into()), path: vec![Key::Name("z".into())], value: Value::Str("héllo 🚀".into()), before: Some(None) },
        Op::Remove { on: Target::Doc, path: vec![Key::Name("tmp".into())] },
        Op::Insert { list: List::Pages, index: 1, value: Value::Null },
        Op::Delete { list: List::Nodes("p1".into()), id: "n3".into(), index: 2 },
        Op::Reorder { list: List::Variables, id: "v1".into(), index: 0 },
    ];
    let encoded = encode_diff(&ops);
    let decoded = decode_diff(&encoded).unwrap();
    assert_eq!(decoded, ops);
}
