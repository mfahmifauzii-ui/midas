//! JSON as JavaScript reads and writes it, so a file saved by the JS editor comes back byte for byte: `parse` accepts what `JSON.parse`
//! accepts, `stringify` writes what `JSON.stringify` writes (number text, string escapes, key order with the array-index keys first), and a
//! string holding a lone surrogate, which a Rust `String` cannot, is kept as its UTF-16 units.
use indexmap::IndexMap;
use rustc_hash::FxBuildHasher;
use std::fmt::Write;

/// An object's members in the order JavaScript would hold them (index keys aside: the writer puts those first).
pub type Object = IndexMap<String, Value, FxBuildHasher>;

/// One JSON value.
#[derive(Debug, Clone, PartialEq)]
pub enum Value {
    Null,
    Bool(bool),
    Num(f64),
    Str(String),
    /// A string with a lone surrogate.
    Utf16(Vec<u16>),
    Arr(Vec<Value>),
    Obj(Object),
}

/// The deepest nesting `parse` follows: a document is flat (nodes name their parent), so only damaged text goes deeper.
const MAX_DEPTH: usize = 512;

/// The value of a JSON text, or where it stops being one.
pub fn parse(text: &str) -> Result<Value, String> {
    let mut p = Parser { text, at: 0, depth: 0, members: Vec::new() };
    let value = p.value()?;
    p.space();
    if p.at < text.len() {
        return Err(p.fail("text after the value"));
    }
    Ok(value)
}

struct Parser<'a> {
    text: &'a str,
    at: usize,
    depth: usize,
    /// The members of the objects still open, innermost last.
    members: Vec<(String, Value)>,
}

/// A string being read: text, until a lone surrogate makes it units.
enum Text {
    Utf8(String),
    Utf16(Vec<u16>),
}

impl Text {
    fn push(&mut self, run: &str) {
        match self {
            Text::Utf8(s) => s.push_str(run),
            Text::Utf16(u) => u.extend(run.encode_utf16()),
        }
    }

    fn push_lone(&mut self, unit: u16) {
        if let Text::Utf8(s) = self {
            *self = Text::Utf16(s.encode_utf16().collect());
        }
        if let Text::Utf16(u) = self {
            u.push(unit);
        }
    }
}

impl Parser<'_> {
    fn fail(&self, what: &str) -> String {
        format!("JSON: {what} at byte {}", self.at)
    }

    fn peek(&self) -> Option<u8> {
        self.text.as_bytes().get(self.at).copied()
    }

    fn space(&mut self) {
        while matches!(self.peek(), Some(b' ' | b'\n' | b'\r' | b'\t')) {
            self.at += 1;
        }
    }

    fn eat(&mut self, byte: u8) -> bool {
        self.space();
        let found = self.peek() == Some(byte);
        if found {
            self.at += 1;
        }
        found
    }

    fn value(&mut self) -> Result<Value, String> {
        self.space();
        match self.peek() {
            Some(b'{') => self.nested(Self::object),
            Some(b'[') => self.nested(Self::array),
            Some(b'"') => Ok(match self.string()? {
                Text::Utf8(s) => Value::Str(s),
                Text::Utf16(u) => Value::Utf16(u),
            }),
            Some(b't') => self.word("true", Value::Bool(true)),
            Some(b'f') => self.word("false", Value::Bool(false)),
            Some(b'n') => self.word("null", Value::Null),
            Some(b'-' | b'0'..=b'9') => self.number(),
            _ => Err(self.fail("no value")),
        }
    }

    fn nested(&mut self, read: fn(&mut Self) -> Result<Value, String>) -> Result<Value, String> {
        self.depth += 1;
        if self.depth > MAX_DEPTH {
            return Err(self.fail("nested too deeply"));
        }
        self.at += 1;
        let value = read(self)?;
        self.depth -= 1;
        Ok(value)
    }

    fn object(&mut self) -> Result<Value, String> {
        let from = self.members.len();
        if self.eat(b'}') {
            return Ok(Value::Obj(Object::default()));
        }
        loop {
            self.space();
            if self.peek() != Some(b'"') {
                return Err(self.fail("no key"));
            }
            let Text::Utf8(key) = self.string()? else { return Err(self.fail("a key with a lone surrogate")) };
            if !self.eat(b':') {
                return Err(self.fail("no colon"));
            }
            let value = self.value()?;
            self.members.push((key, value));
            if self.eat(b'}') {
                // The map is made once at its size; a repeated key keeps its first place and its last value, as in JavaScript.
                let mut out = Object::with_capacity_and_hasher(self.members.len() - from, FxBuildHasher);
                out.extend(self.members.drain(from..));
                return Ok(Value::Obj(out));
            }
            if !self.eat(b',') {
                return Err(self.fail("no comma in an object"));
            }
        }
    }

    fn array(&mut self) -> Result<Value, String> {
        let mut out = Vec::new();
        if self.eat(b']') {
            return Ok(Value::Arr(out));
        }
        loop {
            out.push(self.value()?);
            if self.eat(b']') {
                return Ok(Value::Arr(out));
            }
            if !self.eat(b',') {
                return Err(self.fail("no comma in an array"));
            }
        }
    }

    fn word(&mut self, word: &str, value: Value) -> Result<Value, String> {
        if !self.text[self.at..].starts_with(word) {
            return Err(self.fail("an unknown word"));
        }
        self.at += word.len();
        Ok(value)
    }

    fn digits(&mut self) -> Result<(), String> {
        let from = self.at;
        while matches!(self.peek(), Some(b'0'..=b'9')) {
            self.at += 1;
        }
        if self.at == from { Err(self.fail("no digit")) } else { Ok(()) }
    }

    fn number(&mut self) -> Result<Value, String> {
        let from = self.at;
        if self.peek() == Some(b'-') {
            self.at += 1;
        }
        if self.peek() == Some(b'0') {
            self.at += 1;
        }
        else {
            self.digits()?;
        }
        if self.peek() == Some(b'.') {
            self.at += 1;
            self.digits()?;
        }
        if matches!(self.peek(), Some(b'e' | b'E')) {
            self.at += 1;
            if matches!(self.peek(), Some(b'+' | b'-')) {
                self.at += 1;
            }
            self.digits()?;
        }
        self.text[from..self.at].parse().map(Value::Num).map_err(|_| self.fail("a number"))
    }

    fn hex4(&mut self) -> Result<u16, String> {
        let digits = self.text.get(self.at..self.at + 4).filter(|h| h.bytes().all(|b| b.is_ascii_hexdigit()));
        let unit = digits.and_then(|h| u16::from_str_radix(h, 16).ok()).ok_or_else(|| self.fail("a \\u escape"))?;
        self.at += 4;
        Ok(unit)
    }

    /// The string that starts at the quote under the cursor.
    fn string(&mut self) -> Result<Text, String> {
        self.at += 1;
        let mut out = Text::Utf8(String::new());
        loop {
            let from = self.at;
            while matches!(self.peek(), Some(b) if b != b'"' && b != b'\\' && b >= 0x20) {
                self.at += 1;
            }
            out.push(&self.text[from..self.at]);
            match self.peek() {
                Some(b'"') => {
                    self.at += 1;
                    return Ok(out);
                }
                Some(b'\\') => self.escape(&mut out)?,
                _ => return Err(self.fail("an unfinished string")),
            }
        }
    }

    fn escape(&mut self, out: &mut Text) -> Result<(), String> {
        let letter = self.text.as_bytes().get(self.at + 1).copied();
        self.at += 2;
        let plain = match letter {
            Some(b'"') => "\"",
            Some(b'\\') => "\\",
            Some(b'/') => "/",
            Some(b'b') => "\u{8}",
            Some(b'f') => "\u{c}",
            Some(b'n') => "\n",
            Some(b'r') => "\r",
            Some(b't') => "\t",
            Some(b'u') => {
                let unit = self.hex4()?;
                if (0xd800..0xdc00).contains(&unit) && self.text[self.at..].starts_with("\\u") {
                    let back = self.at;
                    self.at += 2;
                    let low = self.hex4()?;
                    if (0xdc00..0xe000).contains(&low) {
                        let code = 0x10000 + ((u32::from(unit) - 0xd800) << 10) + (u32::from(low) - 0xdc00);
                        out.push(char::from_u32(code).ok_or_else(|| self.fail("a surrogate pair"))?.encode_utf8(&mut [0; 4]));
                        return Ok(());
                    }
                    self.at = back;
                }
                match char::from_u32(u32::from(unit)) {
                    Some(c) => out.push(c.encode_utf8(&mut [0; 4])),
                    None => out.push_lone(unit),
                }
                return Ok(());
            }
            _ => return Err(self.fail("an unknown escape")),
        };
        out.push(plain);
        Ok(())
    }
}

/// Whether JavaScript treats a key as an array index, which puts it before every other key, in numeric order.
pub(crate) fn index_key(key: &str) -> Option<u32> {
    let canonical = key.bytes().next().is_some_and(|b| b.is_ascii_digit()) && (key == "0" || !key.starts_with('0')) && key.bytes().all(|b| b.is_ascii_digit());
    canonical.then(|| key.parse().ok()).flatten().filter(|n| *n < u32::MAX)
}

/// The text `JSON.stringify(value, null, indent)` gives.
pub fn stringify(value: &Value, indent: usize) -> String {
    let mut writer = Writer::new(indent);
    writer.value(value);
    writer.out
}

/// Builds a JSON text member by member.
pub(crate) struct Writer {
    pub(crate) out: String,
    indent: usize,
    depth: usize,
}

impl Writer {
    pub(crate) fn new(indent: usize) -> Self {
        Writer { out: String::new(), indent, depth: 0 }
    }

    pub(crate) fn value(&mut self, value: &Value) {
        match value {
            Value::Null => self.out.push_str("null"),
            Value::Bool(b) => self.bool(*b),
            Value::Num(n) => self.number(*n),
            Value::Str(s) => self.string(s),
            Value::Utf16(u) => self.utf16(u),
            Value::Arr(items) => self.array(items, Self::value),
            Value::Obj(object) => {
                self.open('{');
                let mut first = true;
                let mut indices: Vec<(u32, &String, &Value)> = object.iter().filter_map(|(k, v)| index_key(k).map(|n| (n, k, v))).collect();
                indices.sort_unstable_by_key(|i| i.0);
                for (_, k, v) in &indices {
                    self.key(&mut first, k);
                    self.value(v);
                }
                for (k, v) in object.iter().filter(|(k, _)| indices.is_empty() || index_key(k).is_none()) {
                    self.key(&mut first, k);
                    self.value(v);
                }
                self.close('}', first);
            }
        }
    }

    pub(crate) fn bool(&mut self, b: bool) {
        self.out.push_str(if b { "true" } else { "false" });
    }

    pub(crate) fn number(&mut self, n: f64) {
        if n.is_finite() {
            self.out.push_str(ryu_js::Buffer::new().format_finite(n));
        }
        else {
            self.out.push_str("null");
        }
    }

    pub(crate) fn string(&mut self, s: &str) {
        self.out.push('"');
        self.escaped(s);
        self.out.push('"');
    }

    /// The inside of a string literal.
    fn escaped(&mut self, s: &str) {
        let mut from = 0;
        for (i, b) in s.bytes().enumerate() {
            if b != b'"' && b != b'\\' && b >= 0x20 {
                continue;
            }
            self.out.push_str(&s[from..i]);
            from = i + 1;
            match b {
                b'"' => self.out.push_str("\\\""),
                b'\\' => self.out.push_str("\\\\"),
                0x8 => self.out.push_str("\\b"),
                b'\t' => self.out.push_str("\\t"),
                b'\n' => self.out.push_str("\\n"),
                0xc => self.out.push_str("\\f"),
                b'\r' => self.out.push_str("\\r"),
                _ => self.unit_escape(u16::from(b)),
            }
        }
        self.out.push_str(&s[from..]);
    }

    fn unit_escape(&mut self, unit: u16) {
        let _ = write!(self.out, "\\u{unit:04x}");
    }

    fn utf16(&mut self, units: &[u16]) {
        self.out.push('"');
        for c in char::decode_utf16(units.iter().copied()) {
            match c {
                Ok(c) => self.escaped(c.encode_utf8(&mut [0; 4])),
                Err(lone) => self.unit_escape(lone.unpaired_surrogate()),
            }
        }
        self.out.push('"');
    }

    pub(crate) fn array<T>(&mut self, items: &[T], mut write: impl FnMut(&mut Self, &T)) {
        self.open('[');
        for (i, item) in items.iter().enumerate() {
            self.next(i == 0);
            write(self, item);
        }
        self.close(']', items.is_empty());
    }

    pub(crate) fn open(&mut self, bracket: char) {
        self.out.push(bracket);
        self.depth += 1;
    }

    fn next(&mut self, first: bool) {
        if !first {
            self.out.push(',');
        }
        self.line();
    }

    /// The comma, line and key before a member's value.
    pub(crate) fn key(&mut self, first: &mut bool, key: &str) {
        self.next(*first);
        *first = false;
        self.string(key);
        self.out.push(':');
        if self.indent > 0 {
            self.out.push(' ');
        }
    }

    pub(crate) fn close(&mut self, bracket: char, empty: bool) {
        self.depth -= 1;
        if !empty {
            self.line();
        }
        self.out.push(bracket);
    }

    fn line(&mut self) {
        if self.indent > 0 {
            self.out.push('\n');
            self.out.extend(std::iter::repeat_n(' ', self.indent * self.depth));
        }
    }
}
