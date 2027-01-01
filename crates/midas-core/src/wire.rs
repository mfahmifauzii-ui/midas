//! Compact binary codec for commands and diffs across the WASM boundary (zero JSON in the hot path).
use crate::edit::{Command, Key, List, Op, Target};
use crate::json::{Object, Value};
use rustc_hash::FxBuildHasher;

pub struct Buf {
    out: Vec<u8>,
}

impl Buf {
    pub fn with_capacity(cap: usize) -> Buf {
        Buf { out: Vec::with_capacity(cap) }
    }
    pub fn into_vec(self) -> Vec<u8> {
        self.out
    }
    fn u8(&mut self, v: u8) {
        self.out.push(v);
    }
    fn u32(&mut self, v: u32) {
        self.out.extend_from_slice(&v.to_le_bytes());
    }
    fn f64(&mut self, v: f64) {
        self.out.extend_from_slice(&v.to_le_bytes());
    }
    fn str(&mut self, s: &str) {
        self.u32(s.len() as u32);
        self.out.extend_from_slice(s.as_bytes());
    }
    fn opt_str(&mut self, s: Option<&str>) {
        match s {
            None => self.u8(0),
            Some(v) => {
                self.u8(1);
                self.str(v);
            }
        }
    }
    fn opt_usize(&mut self, v: Option<usize>) {
        match v {
            None => self.u8(0),
            Some(n) => {
                self.u8(1);
                self.u32(n as u32);
            }
        }
    }
    fn target(&mut self, t: &Target) {
        match t {
            Target::Doc => self.u8(0),
            Target::Page(id) => { self.u8(1); self.str(id); }
            Target::Node(id) => { self.u8(2); self.str(id); }
            Target::Variable(id) => { self.u8(3); self.str(id); }
            Target::Collection(id) => { self.u8(4); self.str(id); }
        }
    }
    fn list(&mut self, l: &List) {
        match l {
            List::Pages => self.u8(0),
            List::Nodes(p) => { self.u8(1); self.str(p); }
            List::Variables => self.u8(2),
            List::Collections => self.u8(3),
        }
    }
    fn path(&mut self, path: &[Key]) {
        self.u32(path.len() as u32);
        for k in path {
            match k {
                Key::Name(n) => { self.u8(0); self.str(n); }
                Key::Index(i) => { self.u8(1); self.u32(*i as u32); }
            }
        }
    }
    fn value(&mut self, v: &Value) {
        match v {
            Value::Null => self.u8(0),
            Value::Bool(false) => self.u8(1),
            Value::Bool(true) => self.u8(2),
            Value::Num(n) => { self.u8(3); self.f64(*n); }
            Value::Str(s) => { self.u8(4); self.str(s); }
            Value::Utf16(units) => {
                self.u8(5);
                self.u32(units.len() as u32);
                for u in units {
                    self.out.extend_from_slice(&u.to_le_bytes());
                }
            }
            Value::Arr(items) => {
                self.u8(6);
                self.u32(items.len() as u32);
                for item in items {
                    self.value(item);
                }
            }
            Value::Obj(map) => {
                self.u8(7);
                self.u32(map.len() as u32);
                for (k, val) in map {
                    self.str(k);
                    self.value(val);
                }
            }
        }
    }
}

struct Reader<'a> {
    data: &'a [u8],
    at: usize,
}

impl<'a> Reader<'a> {
    fn new(data: &'a [u8]) -> Reader<'a> {
        Reader { data, at: 0 }
    }
    fn take(&mut self, n: usize) -> Result<&'a [u8], String> {
        let end = self.at.checked_add(n).ok_or("wire: overflow")?;
        if end > self.data.len() {
            return Err("wire: unexpected end of buffer".into());
        }
        let slice = &self.data[self.at..end];
        self.at = end;
        Ok(slice)
    }
    fn u8(&mut self) -> Result<u8, String> {
        Ok(self.take(1)?[0])
    }
    fn u32(&mut self) -> Result<u32, String> {
        let b = self.take(4)?;
        Ok(u32::from_le_bytes([b[0], b[1], b[2], b[3]]))
    }
    fn f64(&mut self) -> Result<f64, String> {
        let b = self.take(8)?;
        Ok(f64::from_le_bytes([b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7]]))
    }
    fn str(&mut self) -> Result<String, String> {
        let len = self.u32()? as usize;
        let bytes = self.take(len)?;
        std::str::from_utf8(bytes).map(str::to_string).map_err(|_| "wire: invalid utf-8".into())
    }
    fn opt_str(&mut self) -> Result<Option<String>, String> {
        match self.u8()? {
            0 => Ok(None),
            1 => Ok(Some(self.str()?)),
            t => Err(format!("wire: bad opt_str tag {t}")),
        }
    }
    fn opt_usize(&mut self) -> Result<Option<usize>, String> {
        match self.u8()? {
            0 => Ok(None),
            1 => Ok(Some(self.u32()? as usize)),
            t => Err(format!("wire: bad opt_usize tag {t}")),
        }
    }
    fn target(&mut self) -> Result<Target, String> {
        match self.u8()? {
            0 => Ok(Target::Doc),
            1 => Ok(Target::Page(self.str()?)),
            2 => Ok(Target::Node(self.str()?)),
            3 => Ok(Target::Variable(self.str()?)),
            4 => Ok(Target::Collection(self.str()?)),
            t => Err(format!("wire: bad target tag {t}")),
        }
    }
    fn list(&mut self) -> Result<List, String> {
        match self.u8()? {
            0 => Ok(List::Pages),
            1 => Ok(List::Nodes(self.str()?)),
            2 => Ok(List::Variables),
            3 => Ok(List::Collections),
            t => Err(format!("wire: bad list tag {t}")),
        }
    }
    fn path(&mut self) -> Result<Vec<Key>, String> {
        let count = self.u32()? as usize;
        let mut out = Vec::with_capacity(count);
        for _ in 0..count {
            match self.u8()? {
                0 => out.push(Key::Name(self.str()?)),
                1 => out.push(Key::Index(self.u32()? as usize)),
                t => return Err(format!("wire: bad key tag {t}")),
            }
        }
        Ok(out)
    }
    fn value(&mut self) -> Result<Value, String> {
        match self.u8()? {
            0 => Ok(Value::Null),
            1 => Ok(Value::Bool(false)),
            2 => Ok(Value::Bool(true)),
            3 => Ok(Value::Num(self.f64()?)),
            4 => Ok(Value::Str(self.str()?)),
            5 => {
                let len = self.u32()? as usize;
                let mut units = Vec::with_capacity(len);
                for _ in 0..len {
                    let b = self.take(2)?;
                    units.push(u16::from_le_bytes([b[0], b[1]]));
                }
                Ok(Value::Utf16(units))
            }
            6 => {
                let len = self.u32()? as usize;
                let mut items = Vec::with_capacity(len);
                for _ in 0..len {
                    items.push(self.value()?);
                }
                Ok(Value::Arr(items))
            }
            7 => {
                let len = self.u32()? as usize;
                let mut map: Object = Object::with_capacity_and_hasher(len, FxBuildHasher);
                for _ in 0..len {
                    let k = self.str()?;
                    let v = self.value()?;
                    map.insert(k, v);
                }
                Ok(Value::Obj(map))
            }
            t => Err(format!("wire: bad value tag {t}")),
        }
    }
}

pub fn encode_commands(cmds: &[Command]) -> Vec<u8> {
    let mut b = Buf::with_capacity(cmds.len() * 24 + 4);
    b.u32(cmds.len() as u32);
    for cmd in cmds {
        match cmd {
            Command::Set { on, path, value } => {
                b.u8(0); b.target(on); b.path(path); b.value(value);
            }
            Command::Remove { on, path } => {
                b.u8(1); b.target(on); b.path(path);
            }
            Command::Insert { list, index, value } => {
                b.u8(2); b.list(list); b.opt_usize(*index); b.value(value);
            }
            Command::Delete { list, id } => {
                b.u8(3); b.list(list); b.str(id);
            }
            Command::Reorder { list, id, index } => {
                b.u8(4); b.list(list); b.str(id); b.u32(*index as u32);
            }
            Command::Move { id, parent, page, index } => {
                b.u8(5); b.str(id); b.opt_str(parent.as_deref()); b.opt_str(page.as_deref()); b.opt_usize(*index);
            }
        }
    }
    b.into_vec()
}

pub fn decode_commands(bytes: &[u8]) -> Result<Vec<Command>, String> {
    let mut r = Reader::new(bytes);
    let count = r.u32()? as usize;
    let mut out = Vec::with_capacity(count);
    for _ in 0..count {
        let cmd = match r.u8()? {
            0 => Command::Set { on: r.target()?, path: r.path()?, value: r.value()? },
            1 => Command::Remove { on: r.target()?, path: r.path()? },
            2 => Command::Insert { list: r.list()?, index: r.opt_usize()?, value: r.value()? },
            3 => Command::Delete { list: r.list()?, id: r.str()? },
            4 => Command::Reorder { list: r.list()?, id: r.str()?, index: r.u32()? as usize },
            5 => Command::Move { id: r.str()?, parent: r.opt_str()?, page: r.opt_str()?, index: r.opt_usize()? },
            t => return Err(format!("wire: unknown command tag {t}")),
        };
        out.push(cmd);
    }
    Ok(out)
}

pub fn encode_diff(ops: &[Op]) -> Vec<u8> {
    let mut b = Buf::with_capacity(ops.len() * 24 + 4);
    b.u32(ops.len() as u32);
    for op in ops {
        match op {
            Op::Set { on, path, value, before } => {
                b.u8(0); b.target(on); b.path(path); b.value(value);
                match before {
                    None => b.u8(0),
                    Some(None) => b.u8(1),
                    Some(Some(k)) => { b.u8(2); b.str(k); }
                }
            }
            Op::Remove { on, path } => {
                b.u8(1); b.target(on); b.path(path);
            }
            Op::Insert { list, index, value } => {
                b.u8(2); b.list(list); b.u32(*index as u32); b.value(value);
            }
            Op::Delete { list, id, index } => {
                b.u8(3); b.list(list); b.str(id); b.u32(*index as u32);
            }
            Op::Reorder { list, id, index } => {
                b.u8(4); b.list(list); b.str(id); b.u32(*index as u32);
            }
        }
    }
    b.into_vec()
}

pub fn decode_diff(bytes: &[u8]) -> Result<Vec<Op>, String> {
    let mut r = Reader::new(bytes);
    let count = r.u32()? as usize;
    let mut out = Vec::with_capacity(count);
    for _ in 0..count {
        let op = match r.u8()? {
            0 => {
                let on = r.target()?;
                let path = r.path()?;
                let value = r.value()?;
                let before = match r.u8()? {
                    0 => None,
                    1 => Some(None),
                    2 => Some(Some(r.str()?)),
                    t => return Err(format!("wire: bad before tag {t}")),
                };
                Op::Set { on, path, value, before }
            }
            1 => Op::Remove { on: r.target()?, path: r.path()? },
            2 => Op::Insert { list: r.list()?, index: r.u32()? as usize, value: r.value()? },
            3 => Op::Delete { list: r.list()?, id: r.str()?, index: r.u32()? as usize },
            4 => Op::Reorder { list: r.list()?, id: r.str()?, index: r.u32()? as usize },
            t => return Err(format!("wire: unknown op tag {t}")),
        };
        out.push(op);
    }
    Ok(out)
}
