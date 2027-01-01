//! GPU backend selection (Fase 3): WebGPU primary, WebGL2 automatic fallback.
//! Canvas 2D CPU fallback is intentionally removed from this pipeline.
use serde::Serialize;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "lowercase")]
pub enum BackendKind {
    WebGpu,
    WebGl2,
}

/// Selects the active GPU backend: prefers WebGPU, falls back to WebGL2, refuses Canvas 2D CPU.
pub fn select_backend(has_webgpu: bool, has_webgl2: bool) -> Result<BackendKind, &'static str> {
    if has_webgpu {
        Ok(BackendKind::WebGpu)
    } else if has_webgl2 {
        Ok(BackendKind::WebGl2)
    } else {
        Err("Neither WebGPU nor WebGL2 is available (CPU Canvas 2D fallback is disabled)")
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn prefers_webgpu_then_webgl2_and_refuses_cpu() {
        assert_eq!(select_backend(true, true), Ok(BackendKind::WebGpu));
        assert_eq!(select_backend(true, false), Ok(BackendKind::WebGpu));
        assert_eq!(select_backend(false, true), Ok(BackendKind::WebGl2));
        assert!(select_backend(false, false).is_err());
    }
}
