//! The typed document model of a `.midas` file: pages, nodes, variables, components (a master is a node with `component`, an instance one
//! with `isInstance` and `sourceId`) and behaviour data, with load and save.
//!
//! A record holds its modelled members as typed fields and everything else as [`Value`]s, in the order the file had them, so a save of an
//! unchanged document is the text that was loaded. A field that is `None` is not written; one set on a record that did not have it is
//! written last, as a JavaScript property added to an object is. A member whose value does not have its field's type stays unmodelled
//! (see [`Document::mistyped`]), never converted or dropped.
use crate::json::{self, Object, Value, Writer, index_key};
use std::fmt;

/// The `behavior` version this build reads (`BEHAVIOR_DATA_VERSION` in builder-core's `behavior-engine/data.js`).
pub const BEHAVIOR_DATA_VERSION: f64 = 2.0;

/// A type a record's field may have.
pub(crate) trait Field: Sized {
    fn accepts(value: &Value) -> bool;
    /// The field of a value [`Field::accepts`] took.
    fn read(value: Value) -> Self;
    fn write(&self, w: &mut Writer);
    fn into_value(self) -> Value;
    /// The members under this one that are modelled by name but hold another type.
    fn mistyped(&self, _path: &str, _out: &mut Vec<String>) {}
}

impl Field for Value {
    fn accepts(_: &Value) -> bool {
        true
    }
    fn read(value: Value) -> Self {
        value
    }
    fn write(&self, w: &mut Writer) {
        w.value(self);
    }
    fn into_value(self) -> Value {
        self
    }
}

impl Field for bool {
    fn accepts(value: &Value) -> bool {
        matches!(value, Value::Bool(_))
    }
    fn read(value: Value) -> Self {
        value == Value::Bool(true)
    }
    fn write(&self, w: &mut Writer) {
        w.bool(*self);
    }
    fn into_value(self) -> Value {
        Value::Bool(self)
    }
}

impl Field for f64 {
    fn accepts(value: &Value) -> bool {
        matches!(value, Value::Num(_))
    }
    fn read(value: Value) -> Self {
        if let Value::Num(n) = value { n } else { unreachable!("not a number") }
    }
    fn write(&self, w: &mut Writer) {
        w.number(*self);
    }
    fn into_value(self) -> Value {
        Value::Num(self)
    }
}

impl Field for String {
    fn accepts(value: &Value) -> bool {
        matches!(value, Value::Str(_))
    }
    fn read(value: Value) -> Self {
        if let Value::Str(s) = value { s } else { unreachable!("not a string") }
    }
    fn write(&self, w: &mut Writer) {
        w.string(self);
    }
    fn into_value(self) -> Value {
        Value::Str(self)
    }
}

/// A field that may hold `null`.
impl<T: Field> Field for Option<T> {
    fn accepts(value: &Value) -> bool {
        *value == Value::Null || T::accepts(value)
    }
    fn read(value: Value) -> Self {
        (value != Value::Null).then(|| T::read(value))
    }
    fn write(&self, w: &mut Writer) {
        match self {
            Some(v) => v.write(w),
            None => w.value(&Value::Null),
        }
    }
    fn into_value(self) -> Value {
        self.map_or(Value::Null, T::into_value)
    }
    fn mistyped(&self, path: &str, out: &mut Vec<String>) {
        if let Some(v) = self {
            v.mistyped(path, out);
        }
    }
}

impl<T: Field> Field for Vec<T> {
    fn accepts(value: &Value) -> bool {
        matches!(value, Value::Arr(items) if items.iter().all(T::accepts))
    }
    fn read(value: Value) -> Self {
        if let Value::Arr(items) = value { items.into_iter().map(T::read).collect() } else { unreachable!("not an array") }
    }
    fn write(&self, w: &mut Writer) {
        w.array(self, |w, item| item.write(w));
    }
    fn into_value(self) -> Value {
        Value::Arr(self.into_iter().map(T::into_value).collect())
    }
    fn mistyped(&self, path: &str, out: &mut Vec<String>) {
        for (i, item) in self.iter().enumerate() {
            item.mistyped(&format!("{path}[{i}]"), out);
        }
    }
}

/// The members of a record by name, typed or not, as a JavaScript object's properties: an existing one keeps its place, a new one is
/// written last (or before the one named), a removed one leaves no place behind.
pub trait Record {
    fn member(&self, key: &str) -> Option<Value>;
    /// The member written after `key`, `None` when `key` is the last or missing.
    fn key_after(&self, key: &str) -> Option<&str>;
    fn set_member(&mut self, key: &str, value: Value, before: Option<&str>);
    fn remove_member(&mut self, key: &str);
}

/// The record of a value that is an object, or `None`.
pub(crate) fn record_of<T: Field>(value: Value) -> Option<T> {
    T::accepts(&value).then(|| T::read(value))
}

/// The value a record is written as.
pub(crate) fn value_of<T: Field + Clone>(record: &T) -> Value {
    record.clone().into_value()
}

/// The place of one member of a record in its object.
#[derive(Debug, Clone)]
enum Slot {
    /// A typed field, by its place in the record's declaration.
    Field(u8),
    Other(String, Value),
}

/// A struct whose fields are members of a JSON object, at most 128 of them.
macro_rules! record {
    ($(#[$meta:meta])* $name:ident { $($(#[$field_meta:meta])* $field:ident: $type:ty = $key:literal,)* }) => {
        $(#[$meta])*
        #[derive(Debug, Clone, Default)]
        pub struct $name {
            order: Vec<Slot>,
            $($(#[$field_meta])* pub $field: Option<$type>,)*
        }

        impl $name {
            const KEYS: &'static [&'static str] = &[$($key),*];

            /// The value of a member that is not held as a typed field.
            pub fn other(&self, key: &str) -> Option<&Value> {
                self.order.iter().find_map(|slot| match slot {
                    Slot::Other(k, v) if k == key => Some(v),
                    _ => None,
                })
            }

            fn from_object(object: Object) -> Self {
                let mut out = Self::default();
                out.order.reserve_exact(object.len());
                for (key, value) in object {
                    let mut at = 0u8;
                    $(
                        if key == $key {
                            if <$type as Field>::accepts(&value) {
                                out.$field = Some(Field::read(value));
                                out.order.push(Slot::Field(at));
                            }
                            else {
                                out.order.push(Slot::Other(key, value));
                            }
                            continue;
                        }
                        at += 1;
                    )*
                    let _ = at;
                    out.order.push(Slot::Other(key, value));
                }
                out
            }

            fn write_field(&self, at: u8, w: &mut Writer, first: &mut bool) {
                let mut i = 0u8;
                $(
                    if at == i {
                        if let Some(v) = &self.$field {
                            w.key(first, $key);
                            Field::write(v, w);
                        }
                        return;
                    }
                    i += 1;
                )*
                let _ = i;
            }
        }

        impl Record for $name {
            fn member(&self, key: &str) -> Option<Value> {
                let slot = &self.order[self.place(key)?];
                match slot {
                    Slot::Other(_, v) => Some(v.clone()),
                    Slot::Field(at) => {
                        let mut i = 0u8;
                        $(
                            if *at == i {
                                return self.$field.clone().map(Field::into_value);
                            }
                            i += 1;
                        )*
                        let _ = i;
                        None
                    }
                }
            }

            fn key_after(&self, key: &str) -> Option<&str> {
                let next = self.order.get(self.place(key)? + 1)?;
                Some(Self::name_of(next))
            }

            fn set_member(&mut self, key: &str, value: Value, before: Option<&str>) {
                let found = self.place(key);
                let index = found.unwrap_or_else(|| before.and_then(|b| self.place(b)).unwrap_or(self.order.len()));
                let slot = 'slot: {
                    let mut at = 0u8;
                    $(
                        if key == $key {
                            if <$type as Field>::accepts(&value) {
                                self.$field = Some(Field::read(value));
                                break 'slot Slot::Field(at);
                            }
                            self.$field = None;
                            break 'slot Slot::Other(key.to_string(), value);
                        }
                        at += 1;
                    )*
                    let _ = at;
                    Slot::Other(key.to_string(), value)
                };
                if found.is_some() {
                    self.order[index] = slot;
                }
                else {
                    self.order.insert(index, slot);
                }
            }

            fn remove_member(&mut self, key: &str) {
                let Some(index) = self.place(key) else { return };
                if let Slot::Field(mut at) = self.order.remove(index) {
                    $(
                        if at == 0 {
                            self.$field = None;
                        }
                        at = at.wrapping_sub(1);
                    )*
                    let _ = at;
                }
            }
        }

        impl $name {
            fn name_of(slot: &Slot) -> &str {
                match slot {
                    Slot::Field(at) => Self::KEYS[usize::from(*at)],
                    Slot::Other(k, _) => k,
                }
            }

            fn place(&self, key: &str) -> Option<usize> {
                self.order.iter().position(|slot| Self::name_of(slot) == key)
            }
        }

        impl Field for $name {
            fn into_value(self) -> Value {
                let $name { order, $(mut $field,)* } = self;
                let mut out = Object::default();
                for slot in order {
                    match slot {
                        Slot::Other(k, v) => {
                            out.insert(k, v);
                        }
                        Slot::Field(at) => {
                            let mut i = 0u8;
                            $(
                                if at == i && let Some(v) = $field.take() {
                                    out.insert($key.to_string(), Field::into_value(v));
                                }
                                i += 1;
                            )*
                            let _ = i;
                        }
                    }
                }
                // A field assigned in code on a record that did not have it is written last.
                $(
                    if let Some(v) = $field {
                        out.insert($key.to_string(), Field::into_value(v));
                    }
                )*
                Value::Obj(out)
            }
            fn accepts(value: &Value) -> bool {
                matches!(value, Value::Obj(_))
            }
            fn read(value: Value) -> Self {
                if let Value::Obj(object) = value { Self::from_object(object) } else { unreachable!("not an object") }
            }
            fn write(&self, w: &mut Writer) {
                w.open('{');
                let mut first = true;
                // Only an unmodelled key can be an array index, which JavaScript lists first.
                let mut indices: Vec<(u32, &String, &Value)> = self.order.iter().filter_map(|slot| match slot {
                    Slot::Other(k, v) => index_key(k).map(|n| (n, k, v)),
                    Slot::Field(_) => None,
                }).collect();
                indices.sort_unstable_by_key(|i| i.0);
                for (_, k, v) in &indices {
                    w.key(&mut first, k);
                    w.value(v);
                }
                let mut placed = 0u128;
                for slot in &self.order {
                    match slot {
                        Slot::Field(at) => {
                            placed |= 1 << at;
                            self.write_field(*at, w, &mut first);
                        }
                        Slot::Other(k, v) => {
                            if index_key(k).is_none() {
                                w.key(&mut first, k);
                                w.value(v);
                            }
                        }
                    }
                }
                for at in 0..Self::KEYS.len() as u8 {
                    if placed & (1 << at) == 0 {
                        self.write_field(at, w, &mut first);
                    }
                }
                w.close('}', first);
            }
            fn mistyped(&self, path: &str, out: &mut Vec<String>) {
                let under = |key: &str| if path.is_empty() { key.to_string() } else { format!("{path}.{key}") };
                for slot in &self.order {
                    if let Slot::Other(k, _) = slot && Self::KEYS.contains(&k.as_str()) {
                        out.push(under(k));
                    }
                }
                $(
                    if let Some(v) = &self.$field {
                        v.mistyped(&under($key), out);
                    }
                )*
            }
        }
    };
}

record! {
    /// A node's `behavior`: a master holds the binding (`templateId`, `variables`), an instance its `props`, a layer of either its one marker.
    NodeBehavior {
        version: f64 = "version",
        template_id: String = "templateId",
        variables: Value = "variables",
        props: Value = "props",
        held: Vec<String> = "held",
        slot: String = "slot",
        part: String = "part",
        group: String = "group",
        text: String = "text",
        between: String = "between",
    }
}

record! {
    /// One layer. Nodes are flat per page and name their parent. Paints, effects, spans, points and the prototype stay plain JSON.
    Node {
        id: String = "id",
        kind: String = "type",
        name: String = "name",
        parent_id: Option<String> = "parentId",
        x: f64 = "x",
        y: f64 = "y",
        w: f64 = "w",
        h: f64 = "h",
        rotation: f64 = "rotation",
        flip_x: bool = "flipX",
        visible: bool = "visible",
        locked: bool = "locked",
        opacity: f64 = "opacity",
        fills: Vec<Value> = "fills",
        fill: String = "fill",
        stroke: String = "stroke",
        stroke_width: f64 = "strokeWidth",
        stroke_opacity: f64 = "strokeOpacity",
        stroke_align: String = "strokeAlign",
        stroke_sides: String = "strokeSides",
        stroke_t: f64 = "strokeT",
        stroke_r: f64 = "strokeR",
        stroke_b: f64 = "strokeB",
        stroke_l: f64 = "strokeL",
        stroke_style: String = "strokeStyle",
        stroke_dash: f64 = "strokeDash",
        stroke_gap: f64 = "strokeGap",
        stroke_cap: String = "strokeCap",
        stroke_join: String = "strokeJoin",
        radius: f64 = "radius",
        radii: Vec<f64> = "radii",
        effects: Vec<Value> = "effects",
        clip: bool = "clip",
        layout: String = "layout",
        layout_wrap: bool = "layoutWrap",
        layout_flip: bool = "layoutFlip",
        layout_reverse_z: bool = "layoutReverseZ",
        layout_positioning: String = "layoutPositioning",
        layout_sizing_h: String = "layoutSizingH",
        layout_sizing_v: String = "layoutSizingV",
        constraint_h: String = "constraintH",
        constraint_v: String = "constraintV",
        gap: f64 = "gap",
        gap_auto: bool = "gapAuto",
        gap_mode: String = "gapMode",
        padding: f64 = "padding",
        pad_t: f64 = "padT",
        pad_r: f64 = "padR",
        pad_b: f64 = "padB",
        pad_l: f64 = "padL",
        primary_align: String = "primaryAlign",
        counter_align: String = "counterAlign",
        text: String = "text",
        spans: Vec<Value> = "spans",
        font_family: String = "fontFamily",
        font_size: f64 = "fontSize",
        font_weight: f64 = "fontWeight",
        font_style: String = "fontStyle",
        line_height: f64 = "lineHeight",
        letter_spacing: f64 = "letterSpacing",
        text_align: String = "textAlign",
        text_decoration: String = "textDecoration",
        text_case: String = "textCase",
        text_truncate: bool = "textTruncate",
        text_wrap: String = "textWrap",
        max_lines: f64 = "maxLines",
        direction: String = "direction",
        auto_w: bool = "autoW",
        points: Vec<Value> = "points",
        contours: Vec<Value> = "contours",
        closed: bool = "closed",
        fill_rule: String = "fillRule",
        path_w: f64 = "pathW",
        path_h: f64 = "pathH",
        arc_start: f64 = "arcStart",
        arc_sweep: f64 = "arcSweep",
        arc_ratio: f64 = "arcRatio",
        boolean_op: String = "booleanOp",
        is_mask: bool = "isMask",
        asset_id: String = "assetId",
        component: bool = "component",
        is_instance: bool = "isInstance",
        source_id: String = "sourceId",
        overrides: Value = "overrides",
        vars: Value = "vars",
        var_modes: Value = "varModes",
        behavior: NodeBehavior = "behavior",
        prototype: Value = "prototype",
        version: f64 = "version",
    }
}

record! {
    Page {
        id: String = "id",
        name: String = "name",
        parent_id: Option<String> = "parentId",
        nodes: Vec<Node> = "nodes",
        prototype: Value = "prototype",
    }
}

record! {
    Mode {
        id: String = "id",
        name: String = "name",
    }
}

record! {
    Collection {
        id: String = "id",
        name: String = "name",
        modes: Vec<Mode> = "modes",
        groups: Value = "groups",
    }
}

record! {
    /// A variable: `values` maps a mode id to a literal or an alias.
    Variable {
        id: String = "id",
        name: String = "name",
        kind: String = "type",
        collection_id: String = "collectionId",
        values: Value = "values",
        description: String = "description",
        hidden: bool = "hidden",
    }
}

record! {
    Variables {
        collections: Vec<Collection> = "collections",
        items: Vec<Variable> = "items",
    }
}

record! {
    /// The document's own `behavior`: its Custom templates, which are data.
    DocumentBehavior {
        version: f64 = "version",
        templates: Value = "templates",
    }
}

record! {
    Root {
        format: String = "format",
        version: f64 = "version",
        name: String = "name",
        page_id: String = "pageId",
        pages: Vec<Page> = "pages",
        tokens: Value = "tokens",
        assets: Value = "assets",
        variables: Variables = "variables",
        behavior: DocumentBehavior = "behavior",
        guide_styles: Value = "guideStyles",
        created: f64 = "created",
    }
}

/// Why a text did not load.
#[derive(Debug, Clone, PartialEq)]
pub enum LoadError {
    /// Not a JSON object.
    Syntax(String),
    /// Pages or nodes that are not lists of objects, in the editor's words.
    Shape(&'static str),
    /// `behavior` data of another version, in the words of the JS load rules.
    Behavior(String),
}

impl fmt::Display for LoadError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            LoadError::Syntax(m) | LoadError::Behavior(m) => f.write_str(m),
            LoadError::Shape(m) => f.write_str(m),
        }
    }
}

/// A loaded file: its members (the fields of [`Root`]) and how its text was laid out.
#[derive(Debug, Clone, Default)]
pub struct Document {
    pub root: Root,
    indent: usize,
    final_newline: bool,
}

impl std::ops::Deref for Document {
    type Target = Root;
    fn deref(&self) -> &Root {
        &self.root
    }
}

impl std::ops::DerefMut for Document {
    fn deref_mut(&mut self) -> &mut Root {
        &mut self.root
    }
}

impl Document {
    /// Reads a file's text. The editor writes compact JSON, the fixture scripts indented JSON; a save keeps whichever it was.
    pub fn load(text: &str) -> Result<Document, LoadError> {
        let Value::Obj(object) = json::parse(text).map_err(LoadError::Syntax)? else {
            return Err(LoadError::Shape("This is not a supported Midas document."));
        };
        let indent = text.strip_prefix("{\n").map_or(0, |rest| rest.bytes().take_while(|b| *b == b' ').count());
        let document = Document { root: Root::from_object(object), indent, final_newline: text.ends_with('\n') };
        document.check()?;
        Ok(document)
    }

    /// The file's text, as `JSON.stringify` writes it.
    pub fn save(&self) -> String {
        let mut w = Writer::new(self.indent);
        self.root.write(&mut w);
        if self.final_newline {
            w.out.push('\n');
        }
        w.out
    }

    /// Where a member the model names holds a value of another type, as paths (`pages[0].nodes[3].gap`).
    pub fn mistyped(&self) -> Vec<String> {
        let mut out = Vec::new();
        self.root.mistyped("", &mut out);
        out
    }

    /// The version rules of `behavior`, the document's first and then each node's in file order. The rules that need the template
    /// schemas stay in builder-core (`assertBehaviorData`).
    fn check(&self) -> Result<(), LoadError> {
        if self.other("pages").is_some() {
            return Err(LoadError::Shape("This is not a supported Midas document."));
        }
        self.check_templates()?;
        for page in self.pages.iter().flatten() {
            if page.other("nodes").is_some_and(|v| *v != Value::Null) {
                return Err(LoadError::Shape("Invalid page."));
            }
            for node in page.nodes.iter().flatten() {
                let problem = match &node.behavior {
                    Some(b) if b.version == Some(BEHAVIOR_DATA_VERSION) => continue,
                    Some(b) => {
                        let version = js_string(b.version.map(Value::Num).as_ref().or(b.other("version")));
                        format!("behavior version {version} is not version {BEHAVIOR_DATA_VERSION}")
                    }
                    None if node.other("behavior").is_some() => "behavior must be an object".to_string(),
                    None => continue,
                };
                let name = |field: &Option<String>, other: Option<&Value>| field.clone().unwrap_or_else(|| js_string(other));
                return Err(LoadError::Behavior(format!(
                    "Cannot open this file: behavior data on \"{}\" ({}) on page \"{}\" is invalid: {problem}. This build reads behavior version {BEHAVIOR_DATA_VERSION}.",
                    name(&node.name, node.other("name")),
                    name(&node.id, node.other("id")),
                    name(&page.name, page.other("name")),
                )));
            }
        }
        Ok(())
    }

    fn check_templates(&self) -> Result<(), LoadError> {
        let problems = match &self.behavior {
            Some(b) if b.version == Some(BEHAVIOR_DATA_VERSION) => return Ok(()),
            Some(b) => {
                let version = js_string(b.version.map(Value::Num).as_ref().or(b.other("version")));
                let mut problems = vec![format!("behavior version {version} is not version {BEHAVIOR_DATA_VERSION}")];
                let extra: Vec<&str> = b.order.iter().filter_map(|slot| match slot {
                    Slot::Other(k, _) if k != "version" && k != "templates" => Some(k.as_str()),
                    _ => None,
                }).collect();
                if !extra.is_empty() {
                    problems.push(format!("unknown field {}", extra.join(", ")));
                }
                if !matches!(b.templates, Some(Value::Obj(_))) {
                    problems.push("templates must be an object".to_string());
                }
                problems
            }
            None if self.other("behavior").is_some() => vec!["behavior must be an object".to_string()],
            None => return Ok(()),
        };
        Err(LoadError::Behavior(format!("Cannot open this file: the custom templates are invalid: {}. This build reads behavior version {BEHAVIOR_DATA_VERSION}.", problems.join("; "))))
    }
}

/// What a JavaScript template literal makes of a value (`None` is `undefined`).
fn js_string(value: Option<&Value>) -> String {
    match value {
        None => "undefined".to_string(),
        Some(Value::Null) => "null".to_string(),
        Some(Value::Str(s)) => s.clone(),
        Some(Value::Utf16(u)) => String::from_utf16_lossy(u),
        Some(Value::Arr(items)) => items.iter().map(|v| if *v == Value::Null { String::new() } else { js_string(Some(v)) }).collect::<Vec<_>>().join(","),
        Some(Value::Obj(_)) => "[object Object]".to_string(),
        Some(v) => json::stringify(v, 0),
    }
}
