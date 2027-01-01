//! The token resolver: the document's variables (collections, modes, aliases) held in a [`Store`] with its lookups built once, and the
//! tokens of a [`Template`] resolved against it into CSS custom properties. It mirrors the text rules of JavaScript (number formatting,
//! trimming, rounding), since the result is compared with and written into CSS by JS.
use serde::{Serialize, Serializer, ser::SerializeMap};
use serde_json::Value;
use std::collections::HashMap;

/// A variable name as it is matched: trimmed, lower case, without dashes.
pub fn variable_key(name: &str) -> String {
    name.trim_matches(|c: char| c.is_whitespace() || c == '\u{feff}').to_lowercase().replace('-', "")
}

/// JavaScript's `String(n)`.
fn number(n: f64) -> String {
    ryu_js::Buffer::new().format(n).to_string()
}

/// JavaScript's `String(value)` (for a value found where another kind was wanted).
fn js_string(v: Option<&Value>) -> String {
    match v {
        None => "undefined".into(),
        Some(Value::Null) => "null".into(),
        Some(Value::String(s)) => s.clone(),
        Some(Value::Number(n)) => number(n.as_f64().unwrap_or(f64::NAN)),
        Some(Value::Bool(b)) => b.to_string(),
        Some(Value::Array(a)) => a.iter().map(|x| if x.is_null() { String::new() } else { js_string(Some(x)) }).collect::<Vec<_>>().join(","),
        Some(Value::Object(_)) => "[object Object]".into(),
    }
}

/// JavaScript's truthiness.
fn truthy(v: &Value) -> bool {
    match v {
        Value::Null => false,
        Value::Bool(b) => *b,
        Value::Number(n) => n.as_f64().is_some_and(|n| n != 0.0),
        Value::String(s) => !s.is_empty(),
        _ => true,
    }
}

fn text(v: &Value) -> Option<String> {
    v.as_str().map(str::to_string)
}

/// A colour as its 6-digit form and its alpha in percent (#rgb, #rgba, #rrggbb, #rrggbbaa).
fn split_color(color: &str) -> Option<(String, i64)> {
    let h = color.strip_prefix('#')?;
    if !matches!(h.len(), 3 | 4 | 6 | 8) || !h.bytes().all(|b| b.is_ascii_hexdigit()) {
        return None;
    }
    let h: String = if h.len() <= 4 { h.chars().flat_map(|c| [c, c]).collect() } else { h.to_string() };
    let alpha = if h.len() == 8 { round(f64::from(u8::from_str_radix(&h[6..8], 16).ok()?) / 255.0 * 100.0) as i64 } else { 100 };
    Some((format!("#{}", h[..6].to_ascii_lowercase()), alpha))
}

/// JavaScript's `Math.round`.
fn round(n: f64) -> f64 {
    (n + 0.5).floor()
}

/// The colour with its alpha multiplied by `percent`.
fn with_opacity(color: &str, percent: f64) -> Option<String> {
    let (rgb, alpha) = split_color(color)?;
    let a = round(alpha as f64 * percent / 100.0).clamp(0.0, 100.0);
    Some(if a < 100.0 { format!("{rgb}{:02x}", round(a / 100.0 * 255.0) as u8) } else { rgb })
}

struct Collection {
    id: String,
    modes: Vec<String>,
}

struct Item {
    id: String,
    kind: String,
    collection: String,
    values: HashMap<String, Value>,
}

/// The variables of one document, with the lookups the resolver reads built once. A snapshot: a change of the document needs a new store.
pub struct Store {
    collections: Vec<Collection>,
    collection_at: HashMap<String, usize>,
    items: Vec<Item>,
    /// By id: the last of a repeated id.
    by_id: HashMap<String, usize>,
    /// The first of a repeated id.
    first_id: HashMap<String, usize>,
    /// Collection id and name key to the variables of that name, in order.
    by_name: HashMap<String, HashMap<String, Vec<usize>>>,
}

/// The mode a collection is read in.
type ModeOf<'m> = dyn Fn(&str) -> Option<&'m str> + 'm;

/// What a variable resolves to: the variable the chain of aliases ends at, its value and the alias opacities, outermost first.
struct Found<'a> {
    item: &'a Item,
    value: &'a Value,
    opacities: Vec<f64>,
}

impl Store {
    /// Reads `{"collections": [...], "items": [...]}`; either may be missing.
    pub fn new(variables: &Value) -> Store {
        let list = |key: &str| variables.get(key).and_then(Value::as_array).map(Vec::as_slice).unwrap_or_default();
        let id_of = |v: &Value, key: &str| v.get(key).and_then(text).unwrap_or_default();
        let collections: Vec<Collection> = list("collections")
            .iter()
            .map(|c| Collection {
                id: id_of(c, "id"),
                modes: c.get("modes").and_then(Value::as_array).map(|m| m.iter().map(|m| id_of(m, "id")).collect()).unwrap_or_default(),
            })
            .collect();
        let items: Vec<Item> = list("items")
            .iter()
            .map(|i| Item {
                id: id_of(i, "id"),
                kind: id_of(i, "type"),
                collection: id_of(i, "collectionId"),
                values: i.get("values").and_then(Value::as_object).map(|m| m.iter().map(|(k, v)| (k.clone(), v.clone())).collect()).unwrap_or_default(),
            })
            .collect();
        let mut collection_at = HashMap::new();
        for (at, c) in collections.iter().enumerate() {
            collection_at.entry(c.id.clone()).or_insert(at);
        }
        let mut by_id = HashMap::new();
        let mut first_id = HashMap::new();
        let mut by_name: HashMap<String, HashMap<String, Vec<usize>>> = HashMap::new();
        for (at, (item, raw)) in items.iter().zip(list("items")).enumerate() {
            by_id.insert(item.id.clone(), at);
            first_id.entry(item.id.clone()).or_insert(at);
            let name = raw.get("name").filter(|n| !n.is_null()).map(|n| js_string(Some(n))).unwrap_or_default();
            by_name.entry(item.collection.clone()).or_default().entry(variable_key(&name)).or_default().push(at);
        }
        Store { collections, collection_at, items, by_id, first_id, by_name }
    }

    /// Replaces the values of one variable, the one edit that leaves every lookup as it is. `false` when the id does not name exactly
    /// one variable: the store then has to be made again.
    pub(crate) fn set_values(&mut self, id: &str, values: Option<&Value>) -> bool {
        let Some(&at) = self.by_id.get(id).filter(|at| self.first_id.get(id) == Some(at)) else { return false };
        self.items[at].values = values.and_then(Value::as_object).map(|m| m.iter().map(|(k, v)| (k.clone(), v.clone())).collect()).unwrap_or_default();
        true
    }

    fn collection(&self, id: &str) -> Option<&Collection> {
        self.collection_at.get(id).map(|&at| &self.collections[at])
    }

    fn named(&self, collection: &str, key: &str) -> &[usize] {
        self.by_name.get(collection).and_then(|names| names.get(key)).map(Vec::as_slice).unwrap_or_default()
    }

    fn first_mode(&self, collection: &str) -> Option<&str> {
        self.collection(collection)?.modes.first().map(String::as_str)
    }

    /// Follows aliases, reading each variable in the mode of its own collection.
    fn value_in<'a>(&'a self, start: &'a Item, mode_of: &ModeOf<'a>) -> Result<Found<'a>, &'static str> {
        let mut seen: Vec<&str> = Vec::new();
        let mut opacities = Vec::new();
        let mut current = start;
        loop {
            if seen.contains(&current.id.as_str()) {
                return Err("alias-cycle");
            }
            seen.push(&current.id);
            let value = mode_of(&current.collection).and_then(|m| current.values.get(m)).ok_or("no-value-in-mode")?;
            let Some(alias) = value.as_object().filter(|o| o.contains_key("alias")) else {
                return Ok(Found { item: current, value, opacities });
            };
            if let Some(o) = alias.get("opacity").and_then(Value::as_f64).filter(|&o| o < 100.0) {
                opacities.push(o);
            }
            current = alias.get("alias").and_then(Value::as_str).and_then(|id| self.by_id.get(id)).map(|&at| &self.items[at]).ok_or("alias-missing")?;
        }
    }

    /// The value in the mode a collection is read in, falling back to its first mode, then to the first mode that has one.
    fn value_in_mode<'a>(&'a self, item: &'a Item, mode_of: &ModeOf<'a>) -> Option<&'a Value> {
        let collection = self.collection(&item.collection).filter(|c| !c.modes.is_empty())?;
        mode_of(&collection.id)
            .and_then(|m| item.values.get(m))
            .or_else(|| collection.modes.iter().find_map(|m| item.values.get(m)))
    }

    /// The value of a variable, following aliases to targets of its own type.
    fn variable_value<'a>(&'a self, item: &'a Item, mode_of: &ModeOf<'a>, depth: usize) -> Option<Value> {
        let value = self.value_in_mode(item, mode_of)?;
        let Some(alias) = value.as_object().filter(|o| o.contains_key("alias")) else { return Some(value.clone()) };
        let target = alias.get("alias").and_then(Value::as_str).and_then(|id| self.first_id.get(id)).map(|&at| &self.items[at])?;
        if target.kind != item.kind || depth > 20 {
            return None;
        }
        let reached = self.variable_value(target, mode_of, depth + 1)?;
        if item.kind == "color"
            && let (Some(color), Some(o)) = (reached.as_str(), alias.get("opacity").and_then(Value::as_f64).filter(|&o| o < 100.0))
            && split_color(color).is_some()
        {
            return with_opacity(color, o).map(Value::String);
        }
        Some(reached)
    }

    /// The value of a variable by id, reading each collection in the mode given by `modes` (falling back to first mode).
    pub fn variable_value_by_id(&self, id: &str, modes: &HashMap<String, String>) -> Option<Value> {
        let &at = self.first_id.get(id)?;
        let item = &self.items[at];
        let mode_of = |c: &str| modes.get(c).map(String::as_str);
        self.variable_value(item, &mode_of, 0)
    }

    /// The resolved style object of a typography variable by id (fontFamily, fontSize, fontWeight, lineHeight, letterSpacing).
    pub fn typography_by_id(&self, id: &str, modes: &HashMap<String, String>) -> Result<serde_json::Map<String, Value>, String> {
        let &at = self.first_id.get(id).ok_or("not a typography variable")?;
        let item = &self.items[at];
        let mode_of = |c: &str| modes.get(c).map(String::as_str);
        self.typography_style(item, &mode_of, 0)
    }

    /// The resolved raw members of a typography variable, or all problems found.
    fn typography_style<'a>(&'a self, item: &'a Item, mode_of: &ModeOf<'a>, depth: usize) -> Result<serde_json::Map<String, Value>, String> {
        if item.kind != "typography" {
            return Err("not a typography variable".into());
        }
        if depth > 20 {
            return Err("alias cycle".into());
        }
        let raw = self.value_in_mode(item, mode_of).ok_or("no value in this mode")?;
        let follow = |id: &Value| id.as_str().and_then(|id| self.first_id.get(id)).map(|&at| &self.items[at]);
        if let Some(alias) = raw.as_object().and_then(|o| o.get("alias")) {
            let target = follow(alias).filter(|t| t.kind == "typography").ok_or("style alias is missing or not typography")?;
            return self.typography_style(target, mode_of, depth + 1);
        }
        let mut style = serde_json::Map::new();
        let mut problems = Vec::new();
        for (member, kind) in [("fontFamily", "string"), ("fontSize", "number"), ("fontWeight", "string"), ("lineHeight", "number"), ("letterSpacing", "number")] {
            let mut value = raw.get(member).cloned();
            if let Some(alias) = value.as_ref().and_then(Value::as_object).and_then(|o| o.get("alias")) {
                let Some(target) = follow(alias).filter(|t| t.kind == kind) else {
                    problems.push(format!("{member} alias is missing or not a {kind}"));
                    continue;
                };
                value = self.variable_value(target, mode_of, depth + 1);
            }
            if member == "fontWeight" && value.as_ref().and_then(Value::as_str).and_then(weight_number).is_none() {
                problems.push(format!("fontWeight \"{}\" is not a known weight", js_string(value.as_ref())));
                continue;
            }
            let Some(value) = value.filter(|v| if kind == "string" { v.is_string() } else { v.is_number() }) else {
                problems.push(format!("{member} has no {kind} value"));
                continue;
            };
            if member == "lineHeight" && value.as_f64().is_some_and(|n| n > 0.0 && n < 4.0) {
                problems.push("lineHeight is a ratio; it must be px".into());
                continue;
            }
            style.insert(member.to_string(), value);
        }
        if problems.is_empty() { Ok(style) } else { Err(problems.join("\n")) }
    }

    /// The members of a typography variable as CSS declarations, or the first thing wrong with it.
    fn typography<'a>(&'a self, item: &'a Item, mode_of: &ModeOf<'a>, depth: usize) -> Result<[(&'static str, String); 5], String> {
        let style = self.typography_style(item, mode_of, depth)?;
        let px = |k: &str| format!("{}px", number(style.get(k).and_then(Value::as_f64).unwrap_or_default()));
        Ok([
            ("font-family", font_family_css(style.get("fontFamily").and_then(Value::as_str).unwrap_or_default())),
            ("font-size", px("fontSize")),
            ("font-weight", weight_number(style.get("fontWeight").and_then(Value::as_str).unwrap_or_default()).unwrap_or_default().to_string()),
            ("line-height", px("lineHeight")),
            ("letter-spacing", px("letterSpacing")),
        ])
    }

    /// The tokens of a template for one instance. `binding` is the master's `variables` (dimension to collection id), `modes` the
    /// instance's mode per dimension, and per collection id for a collection that is no dimension (the theme).
    pub fn resolve<'a>(&'a self, template: &Template, binding: &'a serde_json::Map<String, Value>, modes: &'a serde_json::Map<String, Value>) -> Resolved {
        let mode_of = |collection: &str| {
            let dimension = binding.iter().find(|(_, c)| c.as_str() == Some(collection)).map(|(d, _)| d);
            if let Some(mode) = dimension.and_then(|d| modes.get(d)).filter(|m| truthy(m)) {
                return mode.as_str();
            }
            if let Some(mode) = modes.get(collection).filter(|m| truthy(m)) {
                return mode.as_str();
            }
            self.first_mode(collection)
        };
        let mut out = Resolved::default();
        for token in &template.tokens {
            if let Err(reason) = self.resolve_token(token, binding, modes, &mode_of, &mut out.vars) {
                out.unresolved.push(Unresolved { token: token.name.clone(), dimension: token.dimension.clone(), reason });
            }
        }
        out
    }

    fn resolve_token<'a>(
        &'a self,
        token: &Token,
        binding: &'a serde_json::Map<String, Value>,
        modes: &'a serde_json::Map<String, Value>,
        mode_of: &ModeOf<'a>,
        vars: &mut Vars,
    ) -> Result<(), String> {
        let kind = token.kind.as_deref().filter(|k| !k.is_empty()).ok_or("no-kind")?;
        let dimension = token.dimension.as_deref().filter(|_| token.has_prop).ok_or("no-dimension")?;
        let bound = binding.get(dimension).filter(|c| truthy(c)).ok_or("dimension-unbound")?;
        let collection = bound.as_str().and_then(|id| self.collection(id)).ok_or("collection-missing")?;
        let mode = modes.get(dimension).filter(|m| !m.is_null()).ok_or("no-mode-selected")?;
        if !mode.as_str().is_some_and(|m| collection.modes.iter().any(|x| x == m)) {
            return Err("mode-missing".into());
        }
        let item = match self.named(&collection.id, &token.key) {
            [] => return Err("no-variable".into()),
            [at] => &self.items[*at],
            _ => return Err("ambiguous".into()),
        };
        if kind == "typography" {
            if item.kind != "typography" {
                return Err("type-mismatch".into());
            }
            for (member, css) in self.typography(item, mode_of, 0)? {
                vars.set(format!("{}-{member}", token.css), css);
            }
            return Ok(());
        }
        let found = self.value_in(item, mode_of)?;
        let wanted = match kind {
            "color" => "color",
            "effect" | "dropShadow" => "effect",
            "easing" => "string",
            _ => "number",
        };
        if item.kind != wanted || found.item.kind != wanted {
            return Err("type-mismatch".into());
        }
        let css = match kind {
            "effect" => effects_css(found.value),
            "dropShadow" => drop_shadows_css(found.value),
            _ => format_of(kind, found.value, &found.opacities),
        };
        vars.set(token.css.clone(), css.ok_or("invalid-value")?);
        Ok(())
    }

    /// The number a length token has in its collection's first mode (and every alias's first mode), or `None`.
    pub fn token_value<'a>(&'a self, template: &Template, binding: &'a serde_json::Map<String, Value>, token: &str) -> Option<f64> {
        let dimension = template.tokens.iter().find(|t| t.name == token)?.dimension.as_deref()?;
        let collection = self.collection(binding.get(dimension)?.as_str()?)?;
        let item = match self.named(&collection.id, &variable_key(token)) {
            [at] if self.items[*at].kind == "number" => &self.items[*at],
            _ => return None,
        };
        self.value_in(item, &|c| self.first_mode(c)).ok()?.value.as_f64()
    }
}

/// The CSS family list of a family name, the same list the canvas measures with.
fn font_family_css(family: &str) -> String {
    if family == "Inter" {
        r#"Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif"#.into()
    } else {
        format!("\"{}\", sans-serif", family.replace(['"', '\\'], ""))
    }
}

fn weight_number(name: &str) -> Option<u32> {
    const NAMES: [&str; 9] = ["Thin", "ExtraLight", "Light", "Regular", "Medium", "SemiBold", "Bold", "ExtraBold", "Black"];
    NAMES.iter().position(|n| *n == name).map(|at| (at as u32 + 1) * 100)
}

/// The CSS text of a value of a kind, or `None` when the stored value does not fit the kind.
fn format_of(kind: &str, value: &Value, opacities: &[f64]) -> Option<String> {
    match kind {
        "color" => opacities.iter().rev().try_fold(value.as_str()?.to_string(), |text, &percent| with_opacity(&text, percent)),
        "easing" => text(value),
        _ => {
            let n = number(value.as_f64()?);
            Some(match kind {
                "duration" => format!("{n}ms"),
                "length" => format!("{n}px"),
                _ => n,
            })
        }
    }
}

/// The CSS shadow of one drop or inner effect. `spread` false leaves the spread out (a `drop-shadow` filter has none).
pub fn shadow_css(e: &Value, spread: bool) -> String {
    let part = |key: &str| e.get(key).filter(|v| truthy(v)).map_or("0".to_string(), |v| js_string(Some(v)));
    let color = e.get("color").filter(|c| !c.is_null()).map_or("#000000".to_string(), |c| js_string(Some(c)));
    let opacity = e.get("opacity").filter(|o| !o.is_null()).map_or(0.25, |o| o.as_f64().unwrap_or(f64::NAN));
    let color = if opacity >= 1.0 {
        color
    } else {
        let o = opacity.max(0.0);
        if color.len() == 7 && split_color(&color).is_some() {
            format!("{color}{:02x}", round(o * 255.0) as u8)
        } else {
            format!("color-mix(in srgb, {color} {}%, transparent)", number(round(o * 100.0)))
        }
    };
    let inset = if e.get("type").and_then(Value::as_str) == Some("inner") { "inset " } else { "" };
    let spread = if spread { format!("{}px ", part("spread")) } else { String::new() };
    format!("{inset}{}px {}px {}px {spread}{color}", part("x"), part("y"), part("blur"))
}

/// The visible effects of a list whose type is one of `types`, or `None` when the value is not a list.
fn shown<'a>(value: &'a Value, types: &'a [&str]) -> Option<impl Iterator<Item = &'a Value>> {
    Some(value.as_array()?.iter().filter(move |e| {
        truthy(e) && e.get("visible") != Some(&Value::Bool(false)) && e.get("type").and_then(Value::as_str).is_some_and(|t| types.contains(&t))
    }))
}

/// The box-shadow text of an effect list, or `none`.
pub fn effects_css(value: &Value) -> Option<String> {
    let shadows: Vec<String> = shown(value, &["drop", "inner"])?.map(|e| shadow_css(e, true)).collect();
    Some(if shadows.is_empty() { "none".into() } else { shadows.join(", ") })
}

/// The filter text of an effect list drawn as drop shadows.
pub fn drop_shadows_css(value: &Value) -> Option<String> {
    let shadows: Vec<String> = shown(value, &["drop"])?.map(|e| format!("drop-shadow({})", shadow_css(e, false))).collect();
    Some(if shadows.is_empty() { "none".into() } else { shadows.join(" ") })
}

/// What the resolver reads of a template.
pub struct Template {
    tokens: Vec<Token>,
}

struct Token {
    name: String,
    key: String,
    css: String,
    kind: Option<String>,
    /// The variable prop the token's group is named for.
    dimension: Option<String>,
    has_prop: bool,
}

/// `--<templateId>-<token in kebab-case>`.
fn css_var(template: &str, token: &str) -> String {
    let mut out = format!("--{template}-");
    let mut split = false;
    for c in token.chars() {
        // `([a-z0-9])([A-Z])` -> `$1-$2`, matches not overlapping.
        if split && c.is_ascii_uppercase() {
            out.push('-');
        }
        split = c.is_ascii_lowercase() || c.is_ascii_digit();
        out.extend(c.to_lowercase());
    }
    out
}

impl Template {
    /// Reads a template schema: its `id`, `tokens` (by group, in order), `tokenKinds` and `props`.
    pub fn new(schema: &Value) -> Template {
        let id = schema.get("id").and_then(Value::as_str).unwrap_or_default();
        let props = schema.get("props").and_then(Value::as_object);
        let mut tokens = Vec::new();
        for (group, names) in schema.get("tokens").and_then(Value::as_object).into_iter().flatten() {
            // A group is named `from<Prop>`: the variable prop whose mode picks its values.
            let want = group.chars().skip(4).collect::<String>().to_lowercase();
            let dimension = props
                .into_iter()
                .flatten()
                .find(|(name, def)| name.to_lowercase() == want && def.get("source").and_then(Value::as_str) == Some("variable"))
                .map(|(name, _)| name.clone());
            for name in names.as_array().into_iter().flatten().filter_map(Value::as_str) {
                tokens.push(Token {
                    name: name.to_string(),
                    key: variable_key(name),
                    css: css_var(id, name),
                    kind: schema.get("tokenKinds").and_then(|k| k.get(name)).and_then(text),
                    has_prop: dimension.is_some(),
                    dimension: dimension.clone(),
                });
            }
        }
        Template { tokens }
    }
}

/// CSS custom properties in the order first written; a property written again keeps its place.
#[derive(Default, Debug)]
pub struct Vars(Vec<(String, String)>);

impl Vars {
    fn set(&mut self, name: String, value: String) {
        match self.0.iter_mut().find(|(n, _)| *n == name) {
            Some(slot) => slot.1 = value,
            None => self.0.push((name, value)),
        }
    }
}

impl Serialize for Vars {
    fn serialize<S: Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        let mut map = s.serialize_map(Some(self.0.len()))?;
        for (k, v) in &self.0 {
            map.serialize_entry(k, v)?;
        }
        map.end()
    }
}

#[derive(Serialize, Debug, PartialEq)]
pub struct Unresolved {
    pub token: String,
    pub dimension: Option<String>,
    pub reason: String,
}

#[derive(Serialize, Default, Debug)]
pub struct Resolved {
    pub vars: Vars,
    pub unresolved: Vec<Unresolved>,
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    fn template() -> Template {
        Template::new(&json!({
            "id": "button",
            "props": { "size": { "source": "variable" }, "variant": { "source": "variable" } },
            "tokens": { "fromSize": ["paddingX", "labelTypography"], "fromVariant": ["bg", "shadow", "drop"], "fromNothing": ["x"] },
            "tokenKinds": { "paddingX": "length", "labelTypography": "typography", "bg": "color", "shadow": "effect", "drop": "dropShadow", "x": "length" },
        }))
    }

    fn store() -> Store {
        Store::new(&json!({
            "collections": [
                { "id": "s", "modes": [{ "id": "sm" }, { "id": "lg" }] },
                { "id": "v", "modes": [{ "id": "solid" }] },
                { "id": "p", "modes": [{ "id": "base" }, { "id": "dark" }] },
            ],
            "items": [
                { "id": "1", "name": "padding-x", "type": "number", "collectionId": "s", "values": { "sm": 7, "lg": 1.5 } },
                { "id": "2", "name": "labelTypography", "type": "typography", "collectionId": "s", "values": { "sm": { "alias": "6" } } },
                { "id": "3", "name": " BG ", "type": "color", "collectionId": "v", "values": { "solid": { "alias": "4", "opacity": 50 } } },
                { "id": "4", "name": "brand", "type": "color", "collectionId": "p", "values": { "base": "#FF0000", "dark": "#00ff0080" } },
                { "id": "5", "name": "shadow", "type": "effect", "collectionId": "v", "values": { "solid": [{ "type": "drop", "y": 2, "blur": 4, "color": "#000000", "opacity": 0.1 }, { "type": "inner", "visible": false }] } } ,
                { "id": "6", "name": "textSm", "type": "typography", "collectionId": "p", "values": { "base": { "fontFamily": "Inter", "fontSize": { "alias": "7" }, "fontWeight": "Regular", "lineHeight": 16, "letterSpacing": 0 } } },
                { "id": "7", "name": "size12", "type": "number", "collectionId": "p", "values": { "base": 12 } },
                { "id": "8", "name": "drop", "type": "effect", "collectionId": "v", "values": { "solid": [{ "type": "drop", "x": 1, "spread": 3, "color": "rgb(0,0,0)", "opacity": 0.5 }] } },
            ],
        }))
    }

    fn resolve(binding: Value, modes: Value) -> Resolved {
        store().resolve(&template(), binding.as_object().unwrap(), modes.as_object().unwrap())
    }

    fn json_of(r: &Resolved) -> String {
        serde_json::to_string(&r.vars).unwrap()
    }

    #[test]
    fn tokens_resolve_through_aliases_in_token_order() {
        let r = resolve(json!({ "size": "s", "variant": "v" }), json!({ "size": "sm", "variant": "solid" }));
        assert_eq!(
            json_of(&r),
            concat!(
                r##"{"--button-padding-x":"7px","--button-label-typography-font-family":"Inter, -apple-system, BlinkMacSystemFont, \"Segoe UI\", Arial, sans-serif","--button-label-typography-font-size":"12px","##,
                r##""--button-label-typography-font-weight":"400","--button-label-typography-line-height":"16px","--button-label-typography-letter-spacing":"0px","--button-bg":"#ff000080","##,
                r##""--button-shadow":"0px 2px 4px 0px #0000001a","--button-drop":"drop-shadow(1px 0px 0px color-mix(in srgb, rgb(0,0,0) 50%, transparent))"}"##
            )
        );
        assert_eq!(r.unresolved, [Unresolved { token: "x".into(), dimension: None, reason: "no-dimension".into() }]);
    }

    #[test]
    fn a_collection_that_is_no_dimension_is_read_in_the_mode_named_by_its_id() {
        let r = resolve(json!({ "variant": "v" }), json!({ "variant": "solid", "p": "dark" }));
        assert!(json_of(&r).contains(r##""--button-bg":"#00ff0040""##));
        assert_eq!(r.unresolved[0].reason, "dimension-unbound");
        assert_eq!(r.unresolved[0].token, "paddingX");
    }

    #[test]
    fn reasons() {
        let reason = |binding: Value, modes: Value| resolve(binding, modes).unresolved[0].reason.clone();
        assert_eq!(reason(json!({ "size": "gone" }), json!({ "size": "sm" })), "collection-missing");
        assert_eq!(reason(json!({ "size": "s" }), json!({})), "no-mode-selected");
        assert_eq!(reason(json!({ "size": "s" }), json!({ "size": "xl" })), "mode-missing");
        assert_eq!(reason(json!({ "size": "v" }), json!({ "size": "solid" })), "no-variable");
    }

    #[test]
    fn a_fractional_length_is_written_as_javascript_writes_it() {
        assert!(json_of(&resolve(json!({ "size": "s" }), json!({ "size": "lg" }))).contains(r#""--button-padding-x":"1.5px""#));
    }

    #[test]
    fn an_alias_cycle_and_a_missing_target_are_reported() {
        let cycle = Store::new(&json!({
            "collections": [{ "id": "v", "modes": [{ "id": "m" }] }],
            "items": [
                { "id": "a", "name": "bg", "type": "color", "collectionId": "v", "values": { "m": { "alias": "a" } } },
                { "id": "b", "name": "shadow", "type": "effect", "collectionId": "v", "values": { "m": { "alias": "zz" } } },
            ],
        }));
        let binding = json!({ "variant": "v" });
        let r = cycle.resolve(&template(), binding.as_object().unwrap(), json!({ "variant": "m" }).as_object().unwrap());
        let reasons: Vec<&str> = r.unresolved.iter().filter(|u| u.dimension.as_deref() == Some("variant")).map(|u| u.reason.as_str()).collect();
        assert_eq!(reasons, ["alias-cycle", "alias-missing", "no-variable"]);
    }

    #[test]
    fn token_value_reads_the_first_modes() {
        let binding = json!({ "size": "s", "variant": "v" });
        let binding = binding.as_object().unwrap();
        assert_eq!(store().token_value(&template(), binding, "paddingX"), Some(7.0));
        assert_eq!(store().token_value(&template(), binding, "bg"), None);
        assert_eq!(store().token_value(&template(), binding, "gone"), None);
    }

    #[test]
    fn css_var_names_are_kebab_case() {
        assert_eq!(css_var("a", "paddingX"), "--a-padding-x");
        assert_eq!(css_var("a", "bg2Color"), "--a-bg2-color");
        assert_eq!(css_var("a", "aBC"), "--a-a-bc");
    }
}
