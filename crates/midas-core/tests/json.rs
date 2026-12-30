//! The JSON text the document is read from and written to must be `JSON.parse` and `JSON.stringify`'s.
use midas_core::json::{Value, parse, stringify};

fn round(text: &str) -> String {
    stringify(&parse(text).unwrap(), 0)
}

#[test]
fn numbers_are_written_as_javascript_writes_them() {
    for (read, written) in [
        ("1.0", "1"),
        ("-0", "0"),
        ("0.1", "0.1"),
        ("1e21", "1e+21"),
        ("100000000000000000000", "100000000000000000000"),
        ("1e-7", "1e-7"),
        ("0.000001", "0.000001"),
        ("-12.5e2", "-1250"),
        ("0.30000000000000004", "0.30000000000000004"),
        ("9007199254740993", "9007199254740992"),
        ("1e400", "null"),
    ] {
        assert_eq!(round(read), written, "{read}");
    }
}

#[test]
fn strings_are_escaped_as_javascript_escapes_them() {
    let text = "\"a\\\"b\\\\c\\b\\f\\n\\r\\t\\u0001\\u001f/é\u{2028}😀\"";
    assert_eq!(round(text), text);
    assert_eq!(round(r#""\/\u0041\ud83d\ude00""#), "\"/A😀\"");
}

#[test]
fn a_lone_surrogate_survives() {
    for text in [r#""a\ud800b""#, r#""\udc00""#, r#""\ud800\ud800""#, r#""\ud800A""#] {
        assert_eq!(round(text), text);
    }
    assert!(matches!(parse(r#""\ud800""#).unwrap(), Value::Utf16(_)));
}

#[test]
fn keys_keep_their_order_and_index_keys_come_first_as_in_javascript() {
    assert_eq!(round(r#"{"b":1,"a":2,"10":3,"2":4,"01":5}"#), r#"{"2":4,"10":3,"b":1,"a":2,"01":5}"#);
    assert_eq!(round(r#"{"a":1,"b":2,"a":3}"#), r#"{"a":3,"b":2}"#);
}

#[test]
fn an_indented_text_is_laid_out_as_json_stringify_does() {
    let value = parse(r#"{"a":[],"b":{},"c":[1,{"d":null}]}"#).unwrap();
    assert_eq!(stringify(&value, 2), "{\n  \"a\": [],\n  \"b\": {},\n  \"c\": [\n    1,\n    {\n      \"d\": null\n    }\n  ]\n}");
}

#[test]
fn what_json_parse_refuses_is_refused() {
    for text in ["", "{", "[1,]", "{\"a\":1,}", "01", "1.", ".5", "+1", "NaN", "\"\u{1}\"", "\"\\x\"", "tru", "1 2", "{a:1}", "\u{feff}1"] {
        assert!(parse(text).is_err(), "{text:?}");
    }
    assert!(parse(&"[".repeat(100_000)).is_err(), "too deep");
}
