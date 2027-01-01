//! Layer States / Comps & 1/2/3-point Perspective Grid helpers (Fase 2).
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct LayerPose {
    pub visible: bool,
    pub x: f64,
    pub y: f64,
    pub opacity: f64,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
pub struct LayerState {
    pub id: String,
    pub name: String,
    pub poses: BTreeMap<String, LayerPose>,
}

impl LayerState {
    pub fn capture(id: impl Into<String>, name: impl Into<String>, nodes: &[(&str, LayerPose)]) -> Self {
        let mut poses = BTreeMap::new();
        for &(nid, ref p) in nodes {
            poses.insert(nid.to_string(), p.clone());
        }
        Self { id: id.into(), name: name.into(), poses }
    }

    pub fn get_pose(&self, node_id: &str) -> Option<&LayerPose> {
        self.poses.get(node_id)
    }
}

/// Projects a point `(u, v)` in plane space `[0, 1]^2` toward a vanishing point `(vx, vy)`.
pub fn perspective_project(origin: (f64, f64), vp: (f64, f64), depth_t: f64) -> (f64, f64) {
    let t = depth_t.clamp(0.0, 0.99);
    (origin.0 + (vp.0 - origin.0) * t, origin.1 + (vp.1 - origin.1) * t)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn captures_layer_state_poses_and_projects_perspective() {
        let st = LayerState::capture("ls1", "Default", &[("n1", LayerPose { visible: true, x: 10.0, y: 20.0, opacity: 1.0 })]);
        assert_eq!(st.get_pose("n1").unwrap().x, 10.0);
        assert!(st.get_pose("missing").is_none());
        let p = perspective_project((0.0, 100.0), (100.0, 0.0), 0.5);
        assert_eq!(p, (50.0, 50.0));
    }
}
