//! Incremental layout engine in Rust (Fase 1e): Auto Layout (horizontal/vertical),
//! 24-column Grid, hug/fill/fixed sizing, and min/max clamping on dirty subtrees only.
use crate::document::{Document, Node};
use crate::edit::{Command, Key, Target};
use crate::json::Value;
use std::collections::{HashMap, HashSet};

pub const GRID_COLUMNS: f64 = 24.0;

fn other_num(n: &Node, key: &str) -> Option<f64> {
    match n.other(key) {
        Some(Value::Num(v)) if v.is_finite() => Some(*v),
        _ => None,
    }
}

fn is_auto_layout(n: &Node) -> bool {
    n.kind.as_deref() == Some("frame")
        && matches!(n.layout.as_deref(), Some("horizontal" | "vertical" | "grid"))
}

fn sizing(n: &Node, axis: char) -> &str {
    let v = if axis == 'h' { n.layout_sizing_h.as_deref() } else { n.layout_sizing_v.as_deref() };
    v.unwrap_or("fixed")
}

fn pads(n: &Node) -> (f64, f64, f64, f64) {
    let base = n.padding.or_else(|| other_num(n, "pad")).unwrap_or(0.0);
    (
        n.pad_t.unwrap_or(base),
        n.pad_r.unwrap_or(base),
        n.pad_b.unwrap_or(base),
        n.pad_l.unwrap_or(base),
    )
}

fn clamp_mm(n: &Node, axis: char, v: f64) -> f64 {
    let (min_k, max_k) = if axis == 'h' { ("minW", "maxW") } else { ("minH", "maxH") };
    let mut out = v;
    if let Some(mn) = other_num(n, min_k) { out = out.max(mn); }
    if let Some(mx) = other_num(n, max_k) { out = out.min(mx); }
    out
}

#[derive(Clone)]
struct BoxState {
    id: String,
    parent_id: Option<String>,
    kind: String,
    x: f64,
    y: f64,
    w: f64,
    h: f64,
    ox: f64,
    oy: f64,
    ow: f64,
    oh: f64,
    visible: bool,
    absolute: bool,
    layout: String,
    gap: f64,
    gap_cross: f64,
    pt: f64,
    pr: f64,
    pb: f64,
    pl: f64,
    primary_align: String,
    counter_align: String,
    sizing_h: String,
    sizing_v: String,
    min_w: Option<f64>,
    max_w: Option<f64>,
    min_h: Option<f64>,
    max_h: Option<f64>,
    col_span: f64,
}

impl BoxState {
    fn from_node(n: &Node, text_sizes: &HashMap<String, (f64, f64)>) -> Option<BoxState> {
        let id = n.id.clone()?;
        let (pt, pr, pb, pl) = pads(n);
        let gap = n.gap.unwrap_or(0.0);
        let gap_cross = other_num(n, "gapCross").unwrap_or(gap);
        let mut w = n.w.unwrap_or(0.0);
        let mut h = n.h.unwrap_or(0.0);
        if n.kind.as_deref() == Some("text") {
            if let Some(&(tw, th)) = text_sizes.get(&id) {
                if sizing(n, 'h') == "hug" { w = tw; }
                if sizing(n, 'v') == "hug" { h = th; }
            }
        }
        Some(BoxState {
            id,
            parent_id: n.parent_id.as_ref().and_then(|p| p.clone()),
            kind: n.kind.clone().unwrap_or_default(),
            x: n.x.unwrap_or(0.0),
            y: n.y.unwrap_or(0.0),
            w,
            h,
            ox: n.x.unwrap_or(0.0),
            oy: n.y.unwrap_or(0.0),
            ow: n.w.unwrap_or(0.0),
            oh: n.h.unwrap_or(0.0),
            visible: n.visible.unwrap_or(true),
            absolute: n.layout_positioning.as_deref() == Some("absolute"),
            layout: if is_auto_layout(n) { n.layout.clone().unwrap_or_default() } else { String::new() },
            gap,
            gap_cross,
            pt,
            pr,
            pb,
            pl,
            primary_align: n.primary_align.clone().unwrap_or_else(|| "start".to_string()),
            counter_align: n.counter_align.clone().unwrap_or_else(|| "start".to_string()),
            sizing_h: sizing(n, 'h').to_string(),
            sizing_v: sizing(n, 'v').to_string(),
            min_w: other_num(n, "minW"),
            max_w: other_num(n, "maxW"),
            min_h: other_num(n, "minH"),
            max_h: other_num(n, "maxH"),
            col_span: other_num(n, "colSpan").unwrap_or(1.0).clamp(1.0, GRID_COLUMNS),
        })
    }

    fn clamp(&self, axis: char, v: f64) -> f64 {
        let mut out = v;
        let (mn, mx) = if axis == 'h' { (self.min_w, self.max_w) } else { (self.min_h, self.max_h) };
        if let Some(a) = mn { out = out.max(a); }
        if let Some(b) = mx { out = out.min(b); }
        out
    }

    fn in_flow(&self) -> bool {
        self.visible && !self.absolute
    }

    fn is_auto(&self) -> bool {
        self.kind == "frame" && !self.layout.is_empty()
    }
}

/// Lay out only the subtrees containing `dirty_ids` (plus their ancestors up to root).
/// Returns `Command::Set` commands only for coordinates/sizes that actually changed.
pub fn plan_dirty_layout(
    doc: &Document,
    dirty_ids: &[String],
    text_sizes: &HashMap<String, (f64, f64)>,
) -> Vec<Command> {
    if dirty_ids.is_empty() {
        return Vec::new();
    }
    let Some(pages) = &doc.pages else { return Vec::new() };
    let dirty_set: HashSet<&str> = dirty_ids.iter().map(String::as_str).collect();
    let mut cmds = Vec::new();

    for page in pages {
        let Some(nodes) = &page.nodes else { continue };
        if !nodes.iter().any(|n| n.id.as_deref().is_some_and(|id| dirty_set.contains(id))) {
            continue;
        }
        let mut boxes: HashMap<String, BoxState> = HashMap::with_capacity(nodes.len());
        let mut children: HashMap<Option<String>, Vec<String>> = HashMap::new();
        for n in nodes {
            if let Some(b) = BoxState::from_node(n, text_sizes) {
                children.entry(b.parent_id.clone()).or_default().push(b.id.clone());
                boxes.insert(b.id.clone(), b);
            }
        }

        let mut affected: HashSet<String> = HashSet::new();
        let mut roots: Vec<String> = Vec::new();
        for id in dirty_ids {
            if !boxes.contains_key(id) { continue; }
            let mut cur = Some(id.clone());
            let mut last = id.clone();
            let mut guard = 0usize;
            while let Some(cid) = cur {
                if guard > 500 { break; }
                guard += 1;
                if !affected.insert(cid.clone()) { break; }
                last = cid.clone();
                cur = boxes.get(&cid).and_then(|b| b.parent_id.clone()).filter(|pid| boxes.contains_key(pid));
            }
            if boxes.get(&last).and_then(|b| b.parent_id.as_deref()).is_none_or(|p| !boxes.contains_key(p))
                && !roots.contains(&last)
            {
                roots.push(last);
            }
        }

        fn hug_up(id: &str, boxes: &mut HashMap<String, BoxState>, children: &HashMap<Option<String>, Vec<String>>, affected: &HashSet<String>) {
            let kids = children.get(&Some(id.to_string())).cloned().unwrap_or_default();
            for kid in &kids {
                if affected.contains(kid) {
                    hug_up(kid, boxes, children, affected);
                }
            }
            let Some(b) = boxes.get(id).cloned() else { return };
            if !b.is_auto() { return; }
            let fl: Vec<BoxState> = kids.iter().filter_map(|k| boxes.get(k)).filter(|k| k.in_flow()).cloned().collect();
            if b.layout == "grid" {
                if b.sizing_v == "hug" {
                    let mut col = 0.0;
                    let mut row_h = 0.0;
                    let mut total_h = 0.0;
                    for c in &fl {
                        if col > 0.0 && col + c.col_span > GRID_COLUMNS {
                            total_h += row_h + b.gap_cross;
                            col = 0.0;
                            row_h = 0.0;
                        }
                        col += c.col_span;
                        row_h = row_h.max(c.h);
                    }
                    if !fl.is_empty() {
                        total_h += row_h;
                    }
                    let nh = b.clamp('v', (total_h + b.pt + b.pb).max(1.0));
                    if let Some(m) = boxes.get_mut(id) { m.h = nh; }
                }
                return;
            }
            let horiz = b.layout == "horizontal";
            let gap_sum = b.gap * (fl.len().saturating_sub(1) as f64);
            if b.sizing_h == "hug" {
                let inner = if horiz {
                    fl.iter().map(|c| c.w).sum::<f64>() + gap_sum
                } else {
                    fl.iter().map(|c| c.w).fold(0.0_f64, f64::max)
                };
                let nw = b.clamp('h', inner + b.pl + b.pr);
                if let Some(m) = boxes.get_mut(id) { m.w = nw; }
            }
            if b.sizing_v == "hug" {
                let inner = if horiz {
                    fl.iter().map(|c| c.h).fold(0.0_f64, f64::max)
                } else {
                    fl.iter().map(|c| c.h).sum::<f64>() + gap_sum
                };
                let nh = b.clamp('v', inner + b.pt + b.pb);
                if let Some(m) = boxes.get_mut(id) { m.h = nh; }
            }
        }

        fn place_down(id: &str, boxes: &mut HashMap<String, BoxState>, children: &HashMap<Option<String>, Vec<String>>) {
            let Some(b) = boxes.get(id).cloned() else { return };
            let kids = children.get(&Some(id.to_string())).cloned().unwrap_or_default();
            if b.is_auto() {
                let fl_ids: Vec<String> = kids.iter().filter(|k| boxes.get(*k).is_some_and(|c| c.in_flow())).cloned().collect();
                let inner_w = (b.w - b.pl - b.pr).max(0.0);
                let inner_h = (b.h - b.pt - b.pb).max(0.0);

                if b.layout == "grid" {
                    let col_w = ((inner_w - (GRID_COLUMNS - 1.0) * b.gap) / GRID_COLUMNS).max(0.0);
                    let mut col = 0.0;
                    let mut y = b.pt;
                    let mut row_h = 0.0;
                    for kid in &fl_ids {
                        let c = boxes.get(kid).unwrap().clone();
                        if col > 0.0 && col + c.col_span > GRID_COLUMNS {
                            y += row_h + b.gap_cross;
                            col = 0.0;
                            row_h = 0.0;
                        }
                        let cw = c.clamp('h', c.col_span * col_w + (c.col_span - 1.0) * b.gap);
                        let cx = b.pl + col * (col_w + b.gap);
                        if let Some(m) = boxes.get_mut(kid) {
                            m.x = cx;
                            m.y = y;
                            m.w = cw;
                        }
                        col += c.col_span;
                        row_h = row_h.max(c.h);
                    }
                } else {
                    let horiz = b.layout == "horizontal";
                    let inner_p = if horiz { inner_w } else { inner_h };
                    let inner_c = if horiz { inner_h } else { inner_w };
                    let gap_sum = b.gap * (fl_ids.len().saturating_sub(1) as f64);

                    let fill_count = fl_ids.iter().filter(|k| {
                        let c = &boxes[*k];
                        (if horiz { &c.sizing_h } else { &c.sizing_v }) == "fill"
                    }).count();
                    let fixed_sum: f64 = fl_ids.iter().map(|k| {
                        let c = &boxes[k];
                        let s = if horiz { &c.sizing_h } else { &c.sizing_v };
                        if s == "fill" { 0.0 } else if horiz { c.w } else { c.h }
                    }).sum();
                    let share = if fill_count > 0 { ((inner_p - fixed_sum - gap_sum) / (fill_count as f64)).max(0.0) } else { 0.0 };

                    for kid in &fl_ids {
                        let c = boxes.get(kid).unwrap().clone();
                        let mut nw = c.w;
                        let mut nh = c.h;
                        if horiz {
                            if c.sizing_h == "fill" { nw = c.clamp('h', share); }
                            if c.sizing_v == "fill" { nh = c.clamp('v', inner_c); }
                        } else {
                            if c.sizing_v == "fill" { nh = c.clamp('v', share); }
                            if c.sizing_h == "fill" { nw = c.clamp('h', inner_c); }
                        }
                        if let Some(m) = boxes.get_mut(kid) { m.w = nw; m.h = nh; }
                    }

                    let used: f64 = fl_ids.iter().map(|k| if horiz { boxes[k].w } else { boxes[k].h }).sum::<f64>() + gap_sum;
                    let mut at = match b.primary_align.as_str() {
                        "center" => (inner_p - used) / 2.0,
                        "end" => inner_p - used,
                        _ => 0.0,
                    };
                    for kid in &fl_ids {
                        let c = boxes.get(kid).unwrap().clone();
                        let cs = if horiz { c.h } else { c.w };
                        let co = match b.counter_align.as_str() {
                            "center" => (inner_c - cs) / 2.0,
                            "end" => inner_c - cs,
                            _ => 0.0,
                        };
                        if let Some(m) = boxes.get_mut(kid) {
                            if horiz {
                                m.x = b.pl + at;
                                m.y = b.pt + co;
                                at += m.w + b.gap;
                            } else {
                                m.x = b.pl + co;
                                m.y = b.pt + at;
                                at += m.h + b.gap;
                            }
                        }
                    }
                }
            }
            for kid in &kids {
                if boxes.get(kid).is_some_and(|c| c.is_auto()) {
                    place_down(kid, boxes, children);
                }
            }
        }

        for root in &roots {
            hug_up(root, &mut boxes, &children, &affected);
            place_down(root, &mut boxes, &children);
        }

        for n in nodes {
            let Some(id) = n.id.as_deref() else { continue };
            let Some(b) = boxes.get(id) else { continue };
            let eps = 1e-7;
            if (b.x - b.ox).abs() > eps { cmds.push(Command::Set { on: Target::Node(b.id.clone()), path: vec![Key::Name("x".into())], value: Value::Num(b.x) }); }
            if (b.y - b.oy).abs() > eps { cmds.push(Command::Set { on: Target::Node(b.id.clone()), path: vec![Key::Name("y".into())], value: Value::Num(b.y) }); }
            if (b.w - b.ow).abs() > eps { cmds.push(Command::Set { on: Target::Node(b.id.clone()), path: vec![Key::Name("w".into())], value: Value::Num(clamp_mm(n, 'h', b.w)) }); }
            if (b.h - b.oh).abs() > eps { cmds.push(Command::Set { on: Target::Node(b.id.clone()), path: vec![Key::Name("h".into())], value: Value::Num(clamp_mm(n, 'v', b.h)) }); }
        }
    }
    cmds
}
