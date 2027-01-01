//! Midas core: the document model and its commands, the token resolver, the paint model and the stroke geometry. Pure Rust, no bindings (see `midas-wasm` for the WASM ones).
pub mod css_grid;
pub mod design_system;
pub mod document;
pub mod edit;
pub mod history;
pub mod geom;
pub mod json;
pub mod layer_states;
pub mod layout;
pub mod limits;
pub mod paint;
pub mod paint_oklab;
pub mod paint_stack;
pub mod stroke;
pub mod sync;
pub mod tokens;
pub mod typography;
pub mod wire;

/// The version of the core.
pub const VERSION: &str = env!("CARGO_PKG_VERSION");

#[cfg(test)]
mod tests {
    #[test]
    fn version_is_the_crate_version() {
        assert_eq!(super::VERSION, "0.1.0");
    }
}
