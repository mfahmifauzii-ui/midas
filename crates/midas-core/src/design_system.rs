//! Pure Design System planner, dependency ordering, anatomy summary, and diagnostics (Fase 2).
//! Consumes the pure JSON template registry (`packages/builder-core/src/templates/registry.json`)
//! and the typed `Document`, enforcing **NO Local Styles** (variables are the sole value source).
use crate::document::Document;
use crate::json::Value as RawValue;
use serde::Serialize;
use serde_json::Value;
use std::collections::{HashMap, HashSet};

fn raw_get<'a>(v: &'a RawValue, key: &str) -> Option<&'a RawValue> {
    match v {
        RawValue::Obj(obj) => obj.get(key),
        _ => None,
    }
}

fn raw_str(v: &RawValue) -> Option<&str> {
    match v {
        RawValue::Str(s) => Some(s.as_str()),
        _ => None,
    }
}

/// The templates a template depends on via its slots (`accepts`, `seed[].template`, `separator.template`).
pub fn template_dependencies(template: &Value, known_ids: &HashSet<&str>, hard_only: bool) -> Vec<String> {
    let self_id = template.get("id").and_then(Value::as_str).unwrap_or_default();
    let mut out = Vec::new();
    let Some(slots) = template.get("slots").and_then(Value::as_array) else {
        return out;
    };
    let mut push_id = |id: &str| {
        if id != self_id && known_ids.contains(id) && !out.iter().any(|x| x == id) {
            out.push(id.to_string());
        }
    };
    for slot in slots {
        if !hard_only {
            if let Some(accepts) = slot.get("accepts").and_then(Value::as_array) {
                for a in accepts.iter().filter_map(Value::as_str) {
                    push_id(a);
                }
            }
        }
        if let Some(seeds) = slot.get("seed").and_then(Value::as_array) {
            for s in seeds {
                if let Some(t) = s.get("template").and_then(Value::as_str) {
                    push_id(t);
                }
            }
        }
        if let Some(sep) = slot.get("separator").and_then(|s| s.get("template")).and_then(Value::as_str) {
            push_id(sep);
        }
    }
    out
}

#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct OrderedTemplates {
    pub order: Vec<String>,
    pub cycles: Vec<Vec<String>>,
}

/// Orders template ids in dependency order (exact parity with `design-system.js` `orderTemplates`).
pub fn order_templates(templates: &[Value]) -> OrderedTemplates {
    let ids: Vec<&str> = templates.iter().filter_map(|t| t.get("id").and_then(Value::as_str)).collect();
    let known: HashSet<&str> = ids.iter().copied().collect();
    let deps: HashMap<&str, Vec<String>> = templates
        .iter()
        .filter_map(|t| Some((t.get("id")?.as_str()?, template_dependencies(t, &known, false))))
        .collect();
    let hard: HashMap<&str, Vec<String>> = templates
        .iter()
        .filter_map(|t| Some((t.get("id")?.as_str()?, template_dependencies(t, &known, true))))
        .collect();

    let mut order: Vec<String> = Vec::with_capacity(ids.len());
    let mut done: HashSet<&str> = HashSet::with_capacity(ids.len());

    let pick = |need: &HashMap<&str, Vec<String>>, done: &HashSet<&str>| -> Option<&str> {
        ids.iter().copied().find(|&id| {
            !done.contains(id) && need.get(id).is_some_and(|list| list.iter().all(|d| done.contains(d.as_str())))
        })
    };

    while let Some(id) = pick(&deps, &done).or_else(|| pick(&hard, &done)) {
        done.insert(id);
        order.push(id.to_string());
    }

    let rest: Vec<&str> = ids.iter().copied().filter(|id| !done.contains(id)).collect();
    let reach = |start: &str| -> HashSet<String> {
        let mut seen = HashSet::new();
        let mut stack: Vec<String> = hard.get(start).cloned().unwrap_or_default();
        while let Some(n) = stack.pop() {
            if !seen.insert(n.clone()) {
                continue;
            }
            if let Some(nexts) = hard.get(n.as_str()) {
                stack.extend(nexts.iter().cloned());
            }
        }
        seen
    };
    let reached: HashMap<&str, HashSet<String>> = rest.iter().map(|&id| (id, reach(id))).collect();
    let mut cycles: Vec<Vec<String>> = Vec::new();
    let mut grouped: HashSet<&str> = HashSet::new();
    for &t in &rest {
        if grouped.contains(t) || !reached[t].contains(t) {
            continue;
        }
        let group: Vec<String> = rest
            .iter()
            .copied()
            .filter(|&u| u == t || (reached[t].contains(u) && reached[u].contains(t)))
            .map(str::to_string)
            .collect();
        for g in &group {
            if let Some(&id) = rest.iter().find(|&&r| r == g.as_str()) {
                grouped.insert(id);
            }
        }
        cycles.push(group);
    }

    order.extend(rest.into_iter().map(str::to_string));
    OrderedTemplates { order, cycles }
}

/// Maps `templateId -> nodeId` for component masters present on a page and its child pages (first in document order wins).
pub fn masters_by_template(doc: &Document, page_id: &str) -> HashMap<String, String> {
    let mut out = HashMap::new();
    for page in doc.pages.iter().flatten() {
        let on_page = page.id.as_deref() == Some(page_id);
        let is_child = page.parent_id.as_ref().and_then(|p| p.as_deref()) == Some(page_id);
        if !on_page && !is_child {
            continue;
        }
        for node in page.nodes.iter().flatten() {
            if node.component != Some(true) {
                continue;
            }
            let tpl_id = node.behavior.as_ref().and_then(|b| b.template_id.as_deref());
            if let (Some(tid), Some(nid)) = (tpl_id, node.id.as_deref()) {
                out.entry(tid.to_string()).or_insert_with(|| nid.to_string());
            }
        }
    }
    out
}

#[derive(Debug, Clone, Serialize)]
pub struct DesignSystemPlan {
    pub order: Vec<String>,
    pub cycles: Vec<Vec<String>>,
    pub create: Vec<String>,
    pub present: Vec<String>,
    pub masters: HashMap<String, String>,
}

/// Full Design System plan for a page: dependency order, which masters to create, which already exist.
pub fn plan_design_system(templates: &[Value], doc: &Document, page_id: &str) -> DesignSystemPlan {
    let ordered = order_templates(templates);
    let masters = masters_by_template(doc, page_id);
    let create = ordered.order.iter().filter(|id| !masters.contains_key(*id)).cloned().collect();
    let present = ordered.order.iter().filter(|id| masters.contains_key(*id)).cloned().collect();
    DesignSystemPlan { order: ordered.order, cycles: ordered.cycles, create, present, masters }
}

#[derive(Debug, Clone, Serialize, PartialEq)]
pub struct Diagnostic {
    pub severity: &'static str,
    pub code: &'static str,
    pub node_id: String,
    pub template_id: String,
    pub message: String,
}

/// Diagnoses component masters on a document against the template registry (missing variable bindings, unknown templates).
pub fn diagnose_document(templates: &[Value], doc: &Document) -> Vec<Diagnostic> {
    let by_id: HashMap<&str, &Value> = templates
        .iter()
        .filter_map(|t| Some((t.get("id")?.as_str()?, t)))
        .collect();
    let mut out = Vec::new();
    for page in doc.pages.iter().flatten() {
        for node in page.nodes.iter().flatten() {
            if node.component != Some(true) {
                continue;
            }
            let Some(nid) = node.id.as_deref() else { continue };
            let Some(behavior) = node.behavior.as_ref() else { continue };
            let Some(tid) = behavior.template_id.as_deref() else { continue };
            let Some(tpl) = by_id.get(tid) else {
                out.push(Diagnostic {
                    severity: "error",
                    code: "unknown-template",
                    node_id: nid.to_string(),
                    template_id: tid.to_string(),
                    message: format!("Template \"{tid}\" not found in registry"),
                });
                continue;
            };
            let bindings = behavior.variables.as_ref();
            if let Some(props) = tpl.get("props").and_then(Value::as_object) {
                for (prop, def) in props {
                    if def.get("source").and_then(Value::as_str) != Some("variable") {
                        continue;
                    }
                    let bound = bindings
                        .and_then(|b| raw_get(b, prop))
                        .and_then(raw_str)
                        .is_some_and(|s| !s.is_empty());
                    if !bound {
                        out.push(Diagnostic {
                            severity: "warning",
                            code: "dimension-unbound",
                            node_id: nid.to_string(),
                            template_id: tid.to_string(),
                            message: format!("Variable dimension \"{prop}\" is unbound"),
                        });
                    }
                }
            }
        }
    }
    out
}

/// Returns the ordered list of anatomy part/slot ids declared by a template.
pub fn template_anatomy_ids(template: &Value) -> Vec<String> {
    let mut out = Vec::new();
    if let Some(parts) = template.get("parts").and_then(Value::as_array) {
        for p in parts {
            if let Some(id) = p.get("id").and_then(Value::as_str) {
                out.push(id.to_string());
            }
        }
    }
    if let Some(slots) = template.get("slots").and_then(Value::as_array) {
        for s in slots {
            if let Some(id) = s.get("id").and_then(Value::as_str) {
                if !out.iter().any(|x| x == id) {
                    out.push(id.to_string());
                }
            }
        }
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    #[test]
    fn orders_dependencies_and_reports_hard_cycles() {
        let templates = vec![
            json!({ "id": "form", "slots": [{ "id": "items", "accepts": ["form-item"] }] }),
            json!({ "id": "form-item", "slots": [{ "id": "control", "seed": [{ "template": "input" }] }] }),
            json!({ "id": "input", "slots": [] }),
            json!({ "id": "a", "slots": [{ "id": "s", "seed": [{ "template": "b" }] }] }),
            json!({ "id": "b", "slots": [{ "id": "s", "seed": [{ "template": "a" }] }] }),
        ];
        let res = order_templates(&templates);
        let pos = |id: &str| res.order.iter().position(|x| x == id).unwrap();
        assert!(pos("input") < pos("form-item"));
        assert!(pos("form-item") < pos("form"));
        assert_eq!(res.cycles, vec![vec!["a".to_string(), "b".to_string()]]);
    }

    #[test]
    fn plans_and_diagnoses_against_document() {
        let templates = vec![json!({
            "id": "button",
            "props": { "size": { "source": "variable" }, "variant": { "source": "variable" } },
            "slots": []
        })];
        let doc = Document::load(r#"{"pages":[{"id":"ds","nodes":[{"id":"btn1","component":true,"behavior":{"version":2,"templateId":"button","variables":{"size":"c1"}}}]}]}"#).unwrap();
        let plan = plan_design_system(&templates, &doc, "ds");
        assert!(plan.create.is_empty());
        assert_eq!(plan.present, vec!["button".to_string()]);
        assert_eq!(plan.masters.get("button").map(String::as_str), Some("btn1"));
        let diags = diagnose_document(&templates, &doc);
        assert_eq!(diags.len(), 1);
        assert_eq!(diags[0].code, "dimension-unbound");
        assert!(diags[0].message.contains("variant"));
    }

    #[test]
    fn loads_full_json_registry_and_orders_all_templates() {
        let raw = include_str!("../../../packages/builder-core/src/templates/registry.json");
        let templates: Vec<Value> = serde_json::from_str(raw).unwrap();
        assert!(templates.len() >= 100);
        let ordered = order_templates(&templates);
        assert_eq!(ordered.order.len(), templates.len());
    }
}
