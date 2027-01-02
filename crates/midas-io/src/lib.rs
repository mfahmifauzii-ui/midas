//! Midas Interoperability, Multi-Target Code Export, Local-First Offline & CRDT Core (Fase 7).

pub mod cad_pdf_import;
pub mod codegen;
pub mod collab;
pub mod dtcg_import;
pub mod exporters;
pub mod formats;
pub mod importers;
pub mod local_first;
pub mod pdfx;
pub mod prepress;
pub mod raster;
pub mod sniffer;
pub mod unpack;

pub use codegen::{
    export_css, export_dtcg_tokens, export_html, export_react_tsx, export_swiftui, export_tailwind,
};
pub use exporters::{export_midas, export_pdf, export_psd_bytes, export_svg};
pub use importers::{import_fig_bytes, import_html_tailwind, import_midas, import_psd_bytes, import_svg};
pub use local_first::{fnv1a_hex, CrdtOp, CrdtState, OfflineSnapshot};
pub use raster::{encode_jpg_stub, encode_png, encode_webp_stub};

#[cfg(test)]
mod tests {
    use super::*;
    use midas_core::document::Document;
    use serde_json::json;

    fn demo_doc() -> Document {
        let raw = json!({
            "pages": [{
                "id": "p1",
                "name": "Hero Card",
                "nodes": [
                    {
                        "id": "card",
                        "name": "Card",
                        "type": "frame",
                        "x": 10, "y": 20, "w": 320, "h": 180,
                        "radius": 12,
                        "layout": "vertical",
                        "gap": 8,
                        "fill": "#1677ff",
                        "fills": [{ "type": "solid", "color": "#1677ff", "opacity": 1.0 }]
                    },
                    {
                        "id": "title",
                        "name": "Title",
                        "type": "text",
                        "text": "Hello Midas",
                        "x": 24, "y": 32, "w": 180, "h": 28,
                        "fontSize": 20,
                        "fill": "#ffffff"
                    }
                ]
            }],
            "variables": {
                "collections": [{ "id": "c1", "name": "Brand" }],
                "items": [{
                    "id": "v1",
                    "name": "primary",
                    "collectionId": "c1",
                    "type": "color",
                    "valuesByMode": { "light": "#1677ff" }
                }]
            }
        });
        Document::load(&raw.to_string()).expect("load demo")
    }

    #[test]
    fn round_trips_svg_psd_and_pdf() {
        let doc = demo_doc();

        let svg = export_svg(&doc, None).expect("export svg");
        assert!(svg.contains("<svg") && svg.contains("Hello Midas"));
        let re_svg = import_svg(&svg, "ReSVG").expect("import svg");
        assert_eq!(re_svg.pages.as_ref().unwrap()[0].nodes.as_ref().unwrap().len(), 2);

        let psd = export_psd_bytes(&doc, None).expect("export psd");
        assert_eq!(&psd[..4], b"8BPS");
        let re_psd = import_psd_bytes(&psd, "RePSD").expect("import psd");
        assert_eq!(re_psd.pages.as_ref().unwrap()[0].nodes.as_ref().unwrap().len(), 2);

        let pdf = export_pdf(&doc, None).expect("export pdf");
        assert!(pdf.starts_with(b"%PDF-1.4"));
        assert!(pdf.windows(5).any(|w| w == b"%%EOF"));
    }

    #[test]
    fn imports_fig_and_reverse_parses_html_tailwind() {
        let fig = br#"{"name":"App","document":{"children":[{"id":"1:2","name":"Screen","absoluteBoundingBox":{"x":0,"y":0,"width":390,"height":844}}]}}"#;
        let fig_doc = import_fig_bytes(fig).expect("import fig json");
        assert_eq!(fig_doc.pages.as_ref().unwrap()[0].name.as_deref(), Some("App"));

        let html = r#"<div class="flex flex-col gap-4 p-6 bg-[#1677ff] rounded-lg"><h1 class="text-white">Welcome</h1></div>"#;
        let tw_doc = import_html_tailwind(html, "TW").expect("import html/tailwind");
        let nodes = tw_doc.pages.as_ref().unwrap()[0].nodes.as_ref().unwrap();
        assert_eq!(nodes.len(), 2);
        assert_eq!(nodes[0].gap, Some(16.0));
        assert_eq!(nodes[0].radius, Some(8.0));
    }

    #[test]
    fn exports_all_code_targets_and_dtcg_tokens() {
        let doc = demo_doc();
        assert!(export_html(&doc, None).unwrap().contains("<!doctype html>"));
        assert!(export_css(&doc, None).unwrap().contains("background: #1677ff"));
        assert!(export_tailwind(&doc, None).unwrap().contains("flex-col"));
        assert!(export_react_tsx(&doc, None, Some("HeroCard")).unwrap().contains("React.forwardRef"));
        assert!(export_swiftui(&doc, None, Some("HeroCard")).unwrap().contains("public struct HeroCard: View"));
        let dtcg: serde_json::Value = serde_json::from_str(&export_dtcg_tokens(&doc)).unwrap();
        assert_eq!(dtcg["Brand"]["primary"]["$type"], "color");
        assert_eq!(dtcg["Brand"]["primary"]["$value"], "#1677ff");
    }

    #[test]
    fn raster_containers_and_offline_crdt_merge() {
        let rgba = vec![22u8, 119, 255, 255].repeat(4);
        assert_eq!(&encode_png(2, 2, &rgba).unwrap()[..8], &[137, 80, 78, 71, 13, 10, 26, 10]);
        assert_eq!(&encode_jpg_stub(2, 2, &rgba).unwrap()[..2], &[0xFF, 0xD8]);
        assert_eq!(&encode_webp_stub(2, 2, &rgba).unwrap()[..4], b"RIFF");

        let snap = OfflineSnapshot::create("doc-1", 3, r#"{"pages":[]}"#, "local-a", 1000);
        assert!(snap.verify());

        let mut a = CrdtState::new("a");
        let mut b = CrdtState::new("b");
        a.set("n1", "x", json!(10));
        b.set("n1", "x", json!(20)); // same timestamp 1; replica "b" > "a" wins deterministically
        b.set("n1", "y", json!(42));

        let mut ab = a.clone();
        ab.merge(&b);
        let mut ba = b.clone();
        ba.merge(&a);
        assert_eq!(ab.materialize(), ba.materialize());
        assert_eq!(ab.materialize()["n1"]["x"], json!(20));
        assert_eq!(ab.materialize()["n1"]["y"], json!(42));
    }
}
