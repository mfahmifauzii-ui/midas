//! Real `wgpu` renderer implementation for `midas-render` (Tahap 1).
//! Compiles the WGSL `shadow`, `rect`, and `glyph` pipelines directly and executes
//! `WgpuFramePlan` buffers without copying. Behind `wgpu-core` (and `wgpu-native`
//! for blocking adapter initialization + headless readback).

use std::mem::size_of;

use bytemuck::{Pod, Zeroable};
use wgpu::util::DeviceExt;

use crate::path_tess::{GpuPathVertex, PathMesh};
use crate::scene::{Camera, GpuRectInstance, GpuShadowInstance, SceneBatch};
use crate::shaders::{
    GLYPH_SHADER_WGSL, IMAGE_SHADER_WGSL, OVERLAY_SHADER_WGSL, PATH_SHADER_WGSL, RECT_SHADER_WGSL,
    SHADOW_SHADER_WGSL,
};
use crate::wgpu_backend::{PipelineKind, WgpuFramePlan};

/// 32-byte aligned camera uniform matching the WGSL `Camera` struct in `shaders.rs`.
#[repr(C)]
#[derive(Debug, Clone, Copy, Pod, Zeroable)]
pub struct GpuCameraUniform {
    pub viewport: [f32; 2],
    pub pan: [f32; 2],
    pub zoom: f32,
    pub _pad: f32,
    pub _pad2: [f32; 2],
}

impl From<Camera> for GpuCameraUniform {
    fn from(cam: Camera) -> Self {
        Self {
            viewport: [cam.viewport_w.max(1.0), cam.viewport_h.max(1.0)],
            pan: [cam.x, cam.y],
            zoom: cam.zoom.max(1e-4),
            _pad: 0.0,
            _pad2: [0.0, 0.0],
        }
    }
}

/// Instanced glyph quad layout matching `GLYPH_SHADER_WGSL`.
#[repr(C)]
#[derive(Debug, Clone, Copy, Pod, Zeroable, PartialEq)]
pub struct GpuGlyphInstance {
    pub bounds: [f32; 4],
    pub uv_rect: [f32; 4],
    pub color: [f32; 4],
}

/// Instanced image quad layout matching `IMAGE_SHADER_WGSL`.
#[repr(C)]
#[derive(Debug, Clone, Copy, Pod, Zeroable, PartialEq)]
pub struct GpuImageInstance {
    pub bounds: [f32; 4],
    pub uv_rect: [f32; 4],
    pub tint: [f32; 4],
}

/// Instanced editor overlay layout matching `OVERLAY_SHADER_WGSL`.
#[repr(C)]
#[derive(Debug, Clone, Copy, Pod, Zeroable, PartialEq)]
pub struct GpuOverlayInstance {
    pub bounds: [f32; 4],
    pub color: [f32; 4],
    /// `[stroke_px, radius_px, filled (0.0/1.0), opacity]`.
    pub params: [f32; 4],
}

pub struct WgpuContext {
    pub instance: wgpu::Instance,
    pub adapter: wgpu::Adapter,
    pub device: wgpu::Device,
    pub queue: wgpu::Queue,
}

impl WgpuContext {
    pub fn from_parts(
        instance: wgpu::Instance,
        adapter: wgpu::Adapter,
        device: wgpu::Device,
        queue: wgpu::Queue,
    ) -> Self {
        Self { instance, adapter, device, queue }
    }

    pub async fn request_headless() -> Result<Self, String> {
        let instance = wgpu::Instance::default();
        let adapter = instance
            .request_adapter(&wgpu::RequestAdapterOptions {
                power_preference: wgpu::PowerPreference::HighPerformance,
                force_fallback_adapter: false,
                compatible_surface: None,
                apply_limit_buckets: false,
            })
            .await
            .map_err(|e| format!("wgpu request_adapter failed: {e}"))?;

        let (device, queue) = adapter
            .request_device(&wgpu::DeviceDescriptor {
                label: Some("midas-render-device"),
                ..Default::default()
            })
            .await
            .map_err(|e| format!("wgpu request_device failed: {e}"))?;

        Ok(Self { instance, adapter, device, queue })
    }

    #[cfg(feature = "wgpu-native")]
    pub fn new_headless() -> Result<Self, String> {
        pollster::block_on(Self::request_headless())
    }
}

pub struct WgpuPipelines {
    pub target_format: wgpu::TextureFormat,
    pub camera_bgl: wgpu::BindGroupLayout,
    pub grad_bgl: wgpu::BindGroupLayout,
    pub glyph_bgl: wgpu::BindGroupLayout,
    pub image_bgl: wgpu::BindGroupLayout,
    pub shadow_pipeline: wgpu::RenderPipeline,
    pub rect_pipeline: wgpu::RenderPipeline,
    pub glyph_pipeline: wgpu::RenderPipeline,
    pub path_pipeline: wgpu::RenderPipeline,
    pub image_pipeline: wgpu::RenderPipeline,
    pub overlay_pipeline: wgpu::RenderPipeline,
}

impl WgpuPipelines {
    pub fn new(device: &wgpu::Device, target_format: wgpu::TextureFormat) -> Self {
        let camera_bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
            label: Some("midas-camera-bgl"),
            entries: &[wgpu::BindGroupLayoutEntry {
                binding: 0,
                visibility: wgpu::ShaderStages::VERTEX,
                ty: wgpu::BindingType::Buffer {
                    ty: wgpu::BufferBindingType::Uniform,
                    has_dynamic_offset: false,
                    min_binding_size: None,
                },
                count: None,
            }],
        });

        let glyph_bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
            label: Some("midas-glyph-bgl"),
            entries: &[
                wgpu::BindGroupLayoutEntry {
                    binding: 0,
                    visibility: wgpu::ShaderStages::FRAGMENT,
                    ty: wgpu::BindingType::Texture {
                        multisampled: false,
                        view_dimension: wgpu::TextureViewDimension::D2,
                        sample_type: wgpu::TextureSampleType::Float { filterable: true },
                    },
                    count: None,
                },
                wgpu::BindGroupLayoutEntry {
                    binding: 1,
                    visibility: wgpu::ShaderStages::FRAGMENT,
                    ty: wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Filtering),
                    count: None,
                },
            ],
        });

        let image_bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
            label: Some("midas-image-bgl"),
            entries: &[
                wgpu::BindGroupLayoutEntry {
                    binding: 0,
                    visibility: wgpu::ShaderStages::FRAGMENT,
                    ty: wgpu::BindingType::Texture {
                        multisampled: false,
                        view_dimension: wgpu::TextureViewDimension::D2,
                        sample_type: wgpu::TextureSampleType::Float { filterable: true },
                    },
                    count: None,
                },
                wgpu::BindGroupLayoutEntry {
                    binding: 1,
                    visibility: wgpu::ShaderStages::FRAGMENT,
                    ty: wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Filtering),
                    count: None,
                },
            ],
        });

        let grad_bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
            label: Some("midas-grad-bgl"),
            entries: &[wgpu::BindGroupLayoutEntry {
                binding: 0,
                visibility: wgpu::ShaderStages::FRAGMENT,
                ty: wgpu::BindingType::Buffer {
                    ty: wgpu::BufferBindingType::Uniform,
                    has_dynamic_offset: false,
                    min_binding_size: None,
                },
                count: None,
            }],
        });

        let scene_layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
            label: Some("midas-scene-layout"),
            bind_group_layouts: &[Some(&camera_bgl)],
            immediate_size: 0,
        });

        let rect_layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
            label: Some("midas-rect-layout"),
            bind_group_layouts: &[Some(&camera_bgl), Some(&grad_bgl)],
            immediate_size: 0,
        });

        let glyph_layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
            label: Some("midas-glyph-layout"),
            bind_group_layouts: &[Some(&camera_bgl), Some(&glyph_bgl)],
            immediate_size: 0,
        });

        let image_layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
            label: Some("midas-image-layout"),
            bind_group_layouts: &[Some(&camera_bgl), Some(&image_bgl)],
            immediate_size: 0,
        });

        let shadow_attrs = wgpu::vertex_attr_array![
            0 => Float32x4,
            1 => Float32x4,
            2 => Float32x4,
            3 => Float32x4
        ];
        let shadow_pipeline = build_instanced_pipeline(
            device,
            "midas-shadow-pipeline",
            SHADOW_SHADER_WGSL,
            &scene_layout,
            target_format,
            size_of::<GpuShadowInstance>() as u64,
            &shadow_attrs,
        );

        let rect_attrs = wgpu::vertex_attr_array![
            0 => Float32x4,
            1 => Float32x4,
            2 => Float32x4,
            3 => Float32x4,
            4 => Float32x4,
            5 => Float32x4
        ];
        let rect_pipeline = build_instanced_pipeline(
            device,
            "midas-rect-pipeline",
            RECT_SHADER_WGSL,
            &rect_layout,
            target_format,
            size_of::<GpuRectInstance>() as u64,
            &rect_attrs,
        );

        let glyph_attrs = wgpu::vertex_attr_array![
            0 => Float32x4,
            1 => Float32x4,
            2 => Float32x4
        ];
        let glyph_pipeline = build_instanced_pipeline(
            device,
            "midas-glyph-pipeline",
            GLYPH_SHADER_WGSL,
            &glyph_layout,
            target_format,
            size_of::<GpuGlyphInstance>() as u64,
            &glyph_attrs,
        );

        let path_attrs = wgpu::vertex_attr_array![
            0 => Float32x2,
            1 => Float32x4
        ];
        let path_pipeline = build_vertex_pipeline(
            device,
            "midas-path-pipeline",
            PATH_SHADER_WGSL,
            &scene_layout,
            target_format,
            size_of::<GpuPathVertex>() as u64,
            &path_attrs,
        );

        let image_attrs = wgpu::vertex_attr_array![
            0 => Float32x4,
            1 => Float32x4,
            2 => Float32x4
        ];
        let image_pipeline = build_instanced_pipeline(
            device,
            "midas-image-pipeline",
            IMAGE_SHADER_WGSL,
            &image_layout,
            target_format,
            size_of::<GpuImageInstance>() as u64,
            &image_attrs,
        );

        let overlay_attrs = wgpu::vertex_attr_array![
            0 => Float32x4,
            1 => Float32x4,
            2 => Float32x4
        ];
        let overlay_pipeline = build_instanced_pipeline(
            device,
            "midas-overlay-pipeline",
            OVERLAY_SHADER_WGSL,
            &scene_layout,
            target_format,
            size_of::<GpuOverlayInstance>() as u64,
            &overlay_attrs,
        );

        Self {
            target_format,
            camera_bgl,
            grad_bgl,
            glyph_bgl,
            image_bgl,
            shadow_pipeline,
            rect_pipeline,
            glyph_pipeline,
            path_pipeline,
            image_pipeline,
            overlay_pipeline,
        }
    }
}

pub const MSAA_SAMPLE_COUNT: u32 = 4;

fn build_instanced_pipeline(
    device: &wgpu::Device,
    label: &str,
    wgsl: &str,
    layout: &wgpu::PipelineLayout,
    target_format: wgpu::TextureFormat,
    array_stride: u64,
    attributes: &[wgpu::VertexAttribute],
) -> wgpu::RenderPipeline {
    let shader = device.create_shader_module(wgpu::ShaderModuleDescriptor {
        label: Some(label),
        source: wgpu::ShaderSource::Wgsl(wgsl.into()),
    });

    device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
        label: Some(label),
        layout: Some(layout),
        vertex: wgpu::VertexState {
            module: &shader,
            entry_point: Some("vs_main"),
            buffers: &[Some(wgpu::VertexBufferLayout {
                array_stride,
                step_mode: wgpu::VertexStepMode::Instance,
                attributes,
            })],
            compilation_options: wgpu::PipelineCompilationOptions::default(),
        },
        fragment: Some(wgpu::FragmentState {
            module: &shader,
            entry_point: Some("fs_main"),
            targets: &[Some(wgpu::ColorTargetState {
                format: target_format,
                blend: Some(wgpu::BlendState::PREMULTIPLIED_ALPHA_BLENDING),
                write_mask: wgpu::ColorWrites::ALL,
            })],
            compilation_options: wgpu::PipelineCompilationOptions::default(),
        }),
        primitive: wgpu::PrimitiveState {
            topology: wgpu::PrimitiveTopology::TriangleList,
            ..Default::default()
        },
        depth_stencil: None,
        multisample: wgpu::MultisampleState {
            count: MSAA_SAMPLE_COUNT,
            mask: !0,
            alpha_to_coverage_enabled: false,
        },
        multiview_mask: None,
        cache: None,
    })
}

fn build_vertex_pipeline(
    device: &wgpu::Device,
    label: &str,
    wgsl: &str,
    layout: &wgpu::PipelineLayout,
    target_format: wgpu::TextureFormat,
    array_stride: u64,
    attributes: &[wgpu::VertexAttribute],
) -> wgpu::RenderPipeline {
    let shader = device.create_shader_module(wgpu::ShaderModuleDescriptor {
        label: Some(label),
        source: wgpu::ShaderSource::Wgsl(wgsl.into()),
    });

    device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
        label: Some(label),
        layout: Some(layout),
        vertex: wgpu::VertexState {
            module: &shader,
            entry_point: Some("vs_main"),
            buffers: &[Some(wgpu::VertexBufferLayout {
                array_stride,
                step_mode: wgpu::VertexStepMode::Vertex,
                attributes,
            })],
            compilation_options: wgpu::PipelineCompilationOptions::default(),
        },
        fragment: Some(wgpu::FragmentState {
            module: &shader,
            entry_point: Some("fs_main"),
            targets: &[Some(wgpu::ColorTargetState {
                format: target_format,
                blend: Some(wgpu::BlendState::PREMULTIPLIED_ALPHA_BLENDING),
                write_mask: wgpu::ColorWrites::ALL,
            })],
            compilation_options: wgpu::PipelineCompilationOptions::default(),
        }),
        primitive: wgpu::PrimitiveState {
            topology: wgpu::PrimitiveTopology::TriangleList,
            ..Default::default()
        },
        depth_stencil: None,
        multisample: wgpu::MultisampleState {
            count: MSAA_SAMPLE_COUNT,
            mask: !0,
            alpha_to_coverage_enabled: false,
        },
        multiview_mask: None,
        cache: None,
    })
}

pub struct WgpuRenderer {
    pub ctx: WgpuContext,
    pub pipelines: WgpuPipelines,
    camera_buffer: wgpu::Buffer,
    camera_bg: wgpu::BindGroup,
    grad_buffer: wgpu::Buffer,
    grad_bg: wgpu::BindGroup,
    glyph_atlas: std::cell::RefCell<crate::atlas::GpuGlyphAtlas>,
    image_cache: std::cell::RefCell<crate::texture_cache::GpuTextureCache>,
    font: std::cell::RefCell<Option<crate::ttf_font::TtfFontRasterizer>>,
    glyph_metrics: std::cell::RefCell<std::collections::HashMap<crate::atlas::GlyphKey, (f32, f32, f32)>>,
}

impl WgpuRenderer {
    pub fn new(ctx: WgpuContext, target_format: wgpu::TextureFormat) -> Self {
        let pipelines = WgpuPipelines::new(&ctx.device, target_format);
        let initial = GpuCameraUniform::from(Camera::default());
        let camera_buffer = ctx.device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("midas-camera-uniform"),
            contents: bytemuck::bytes_of(&initial),
            usage: wgpu::BufferUsages::UNIFORM | wgpu::BufferUsages::COPY_DST,
        });
        let camera_bg = ctx.device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("midas-camera-bg"),
            layout: &pipelines.camera_bgl,
            entries: &[wgpu::BindGroupEntry {
                binding: 0,
                resource: camera_buffer.as_entire_binding(),
            }],
        });
        let grad_zeros = vec![0u8; 256 * size_of::<crate::scene::GpuGradientStop>()];
        let grad_buffer = ctx.device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("midas-grad-uniform"),
            contents: &grad_zeros,
            usage: wgpu::BufferUsages::UNIFORM | wgpu::BufferUsages::COPY_DST,
        });
        let grad_bg = ctx.device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("midas-grad-bg"),
            layout: &pipelines.grad_bgl,
            entries: &[wgpu::BindGroupEntry {
                binding: 0,
                resource: grad_buffer.as_entire_binding(),
            }],
        });
        let glyph_atlas = std::cell::RefCell::new(crate::atlas::GpuGlyphAtlas::new(
            &ctx.device,
            &pipelines.glyph_bgl,
            1024,
            1024,
        ));
        let image_cache = std::cell::RefCell::new(crate::texture_cache::GpuTextureCache::new(
            &ctx.device,
            128 * 1024 * 1024,
        ));

        Self {
            ctx,
            pipelines,
            camera_buffer,
            camera_bg,
            grad_buffer,
            grad_bg,
            glyph_atlas,
            image_cache,
            font: std::cell::RefCell::new(None),
            glyph_metrics: std::cell::RefCell::new(std::collections::HashMap::new()),
        }
    }

    pub fn set_font_bytes(&self, bytes: Vec<u8>) -> Result<(), String> {
        let rast = crate::ttf_font::TtfFontRasterizer::from_bytes(bytes)?;
        *self.font.borrow_mut() = Some(rast);
        self.glyph_metrics.borrow_mut().clear();
        Ok(())
    }

    pub fn upload_image_rgba(&self, key: String, width: u32, height: u32, rgba: &[u8]) {
        self.image_cache.borrow_mut().upload_rgba(
            &self.ctx.device,
            &self.ctx.queue,
            &self.pipelines.image_bgl,
            key,
            width,
            height,
            rgba,
        );
    }

    pub fn has_image(&self, key: &str) -> bool {
        self.image_cache.borrow_mut().get_mut(key).is_some()
    }

    pub fn render_plan_to_view(
        &self,
        plan: &WgpuFramePlan,
        batch: &SceneBatch,
        camera: Camera,
        target_view: &wgpu::TextureView,
        clear_color: wgpu::Color,
    ) {
        self.render_plan_to_view_sized(
            plan,
            batch,
            camera,
            target_view,
            clear_color,
            camera.viewport_w.round().max(1.0) as u32,
            camera.viewport_h.round().max(1.0) as u32,
        );
    }

    pub fn render_plan_to_view_sized(
        &self,
        plan: &WgpuFramePlan,
        batch: &SceneBatch,
        camera: Camera,
        target_view: &wgpu::TextureView,
        clear_color: wgpu::Color,
        target_w: u32,
        target_h: u32,
    ) {
        let cam_uniform = GpuCameraUniform::from(camera);
        self.ctx.queue.write_buffer(&self.camera_buffer, 0, bytemuck::bytes_of(&cam_uniform));
        if !batch.gradient_stops.is_empty() {
            let max_stops = batch.gradient_stops.len().min(256);
            let slice = &batch.gradient_stops[..max_stops];
            self.ctx.queue.write_buffer(&self.grad_buffer, 0, bytemuck::cast_slice(slice));
        }

        let msaa_tex = self.ctx.device.create_texture(&wgpu::TextureDescriptor {
            label: Some("midas-scene-msaa"),
            size: wgpu::Extent3d {
                width: target_w.max(1),
                height: target_h.max(1),
                depth_or_array_layers: 1,
            },
            mip_level_count: 1,
            sample_count: MSAA_SAMPLE_COUNT,
            dimension: wgpu::TextureDimension::D2,
            format: self.pipelines.target_format,
            usage: wgpu::TextureUsages::RENDER_ATTACHMENT,
            view_formats: &[],
        });
        let msaa_view = msaa_tex.create_view(&wgpu::TextureViewDescriptor::default());

        let shadow_buf = if !batch.shadows.is_empty() {
            Some(self.ctx.device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
                label: Some("midas-shadow-instances"),
                contents: WgpuFramePlan::shadow_bytes(batch),
                usage: wgpu::BufferUsages::VERTEX,
            }))
        } else {
            None
        };

        let rect_buf = if !batch.rects.is_empty() {
            Some(self.ctx.device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
                label: Some("midas-rect-instances"),
                contents: WgpuFramePlan::rect_bytes(batch),
                usage: wgpu::BufferUsages::VERTEX,
            }))
        } else {
            None
        };

        let mut merged_path = PathMesh::default();
        let mut path_ranges: Vec<(u32, u32)> = Vec::with_capacity(batch.paths.len());
        for p in &batch.paths {
            let start = merged_path.indices.len() as u32;
            merged_path.append(p);
            path_ranges.push((start, p.indices.len() as u32));
        }
        let path_vbuf = if !merged_path.is_empty() {
            Some(self.ctx.device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
                label: Some("midas-scene-path-vertices"),
                contents: bytemuck::cast_slice(&merged_path.vertices),
                usage: wgpu::BufferUsages::VERTEX,
            }))
        } else {
            None
        };
        let path_ibuf = if !merged_path.is_empty() {
            Some(self.ctx.device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
                label: Some("midas-scene-path-indices"),
                contents: bytemuck::cast_slice(&merged_path.indices),
                usage: wgpu::BufferUsages::INDEX,
            }))
        } else {
            None
        };

        let mut glyph_instances: Vec<GpuGlyphInstance> = Vec::new();
        let mut text_ranges: Vec<(u32, u32)> = Vec::with_capacity(batch.text_runs.len());
        if !batch.text_runs.is_empty() {
            let font_ref = self.font.borrow();
            if let Some(rast) = font_ref.as_ref() {
                let mut atlas = self.glyph_atlas.borrow_mut();
                let mut metrics = self.glyph_metrics.borrow_mut();
                for run in &batch.text_runs {
                    let g_start = glyph_instances.len() as u32;
                    let px_size = run.font_size.max(6.0);
                    let size_q = (px_size * 2.0).round() as u16;
                    let ascent = rast.ascent(px_size);
                    let lines = crate::ttf_font::layout_text_lines(
                        &run.text,
                        run.x,
                        run.y,
                        run.w,
                        run.h,
                        ascent,
                        run.line_height,
                        run.letter_spacing,
                        run.text_align,
                        run.vertical_align,
                        run.truncate,
                        |c| rast.advance_width(c, px_size),
                    );
                    for line in lines {
                        let mut cx = line.x;
                        let baseline_y = line.baseline_y;
                        for ch in line.text.chars() {
                            if ch == ' ' {
                                cx += rast.advance_width(' ', px_size) + run.letter_spacing;
                                continue;
                            }
                            let key = crate::atlas::GlyphKey {
                                font_hash: 0x17E8_0001,
                                glyph_id: ch as u32,
                                size_q,
                            };
                            let (region, off_x, off_y, adv) = if let (Some(reg), Some(&(ox, oy, aw))) =
                                (atlas.get(&key), metrics.get(&key))
                            {
                                (reg, ox, oy, aw)
                            } else if let Some(g) = rast.rasterize(ch, px_size) {
                                if let Some(reg) = atlas.upload_mask(&self.ctx.queue, key, g.width, g.height, &g.mask) {
                                    metrics.insert(key, (g.offset_x, g.offset_y, g.advance_w));
                                    (reg, g.offset_x, g.offset_y, g.advance_w)
                                } else {
                                    cx += g.advance_w + run.letter_spacing;
                                    continue;
                                }
                            } else {
                                cx += rast.advance_width(ch, px_size) + run.letter_spacing;
                                continue;
                            };
                            glyph_instances.push(GpuGlyphInstance {
                                bounds: [cx + off_x, baseline_y + off_y, region.w as f32, region.h as f32],
                                uv_rect: [region.u0, region.v0, region.u1, region.v1],
                                color: run.color,
                            });
                            cx += adv + run.letter_spacing;
                        }
                    }
                    text_ranges.push((g_start, glyph_instances.len() as u32 - g_start));
                }
            }
        }
        let glyph_buf = if !glyph_instances.is_empty() {
            Some(self.ctx.device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
                label: Some("midas-scene-glyph-instances"),
                contents: bytemuck::cast_slice(&glyph_instances),
                usage: wgpu::BufferUsages::VERTEX,
            }))
        } else {
            None
        };

        let mut encoder = self.ctx.device.create_command_encoder(&wgpu::CommandEncoderDescriptor {
            label: Some("midas-frame-encoder"),
        });

        {
            let mut pass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("midas-scene-pass"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                    view: &msaa_view,
                    depth_slice: None,
                    resolve_target: Some(target_view),
                    ops: wgpu::Operations {
                        load: wgpu::LoadOp::Clear(clear_color),
                        store: wgpu::StoreOp::Discard,
                    },
                })],
                depth_stencil_attachment: None,
                occlusion_query_set: None,
                timestamp_writes: None,
                multiview_mask: None,
            });

            pass.set_bind_group(0, &self.camera_bg, &[]);

            // 1) Drop shadows first (unclipped base layer).
            if let Some(buf) = &shadow_buf {
                pass.set_pipeline(&self.pipelines.shadow_pipeline);
                pass.set_vertex_buffer(0, buf.slice(..));
                pass.draw(0..6, 0..batch.shadows.len() as u32);
            }

            // 2) Strict painter-order command stream with scissor clipping (`clip: true`).
            let tw = target_w.max(1);
            let th = target_h.max(1);
            let apply_scissor = |pass: &mut wgpu::RenderPass<'_>, clip_idx: Option<usize>| -> bool {
                let Some(idx) = clip_idx else {
                    pass.set_scissor_rect(0, 0, tw, th);
                    return true;
                };
                let Some(c) = batch.clips.get(idx) else {
                    pass.set_scissor_rect(0, 0, tw, th);
                    return true;
                };
                let sx0 = ((c.bounds[0] - camera.x) * camera.zoom).floor().max(0.0) as i32;
                let sy0 = ((c.bounds[1] - camera.y) * camera.zoom).floor().max(0.0) as i32;
                let sx1 = ((c.bounds[0] + c.bounds[2] - camera.x) * camera.zoom).ceil().min(tw as f32) as i32;
                let sy1 = ((c.bounds[1] + c.bounds[3] - camera.y) * camera.zoom).ceil().min(th as f32) as i32;
                if sx1 <= sx0 || sy1 <= sy0 {
                    return false;
                }
                pass.set_scissor_rect(sx0 as u32, sy0 as u32, (sx1 - sx0) as u32, (sy1 - sy0) as u32);
                true
            };

            let mut scissor_visible = true;
            if !batch.commands.is_empty() {
                for cmd in &batch.commands {
                    match *cmd {
                        crate::scene::DrawCmd::SetScissor { clip_idx } => {
                            scissor_visible = apply_scissor(&mut pass, clip_idx);
                        }
                        crate::scene::DrawCmd::Rect { start, count } => {
                            if scissor_visible && count > 0 {
                                if let Some(buf) = &rect_buf {
                                    pass.set_pipeline(&self.pipelines.rect_pipeline);
                                    pass.set_bind_group(1, &self.grad_bg, &[]);
                                    pass.set_vertex_buffer(0, buf.slice(..));
                                    pass.draw(0..6, start as u32..(start + count) as u32);
                                }
                            }
                        }
                        crate::scene::DrawCmd::Path { index } => {
                            if scissor_visible {
                                if let (Some(vbuf), Some(ibuf), Some(&(start, count))) =
                                    (&path_vbuf, &path_ibuf, path_ranges.get(index))
                                {
                                    if count > 0 {
                                        pass.set_pipeline(&self.pipelines.path_pipeline);
                                        pass.set_vertex_buffer(0, vbuf.slice(..));
                                        pass.set_index_buffer(ibuf.slice(..), wgpu::IndexFormat::Uint32);
                                        pass.draw_indexed(start..start + count, 0, 0..1);
                                    }
                                }
                            }
                        }
                        crate::scene::DrawCmd::Text { index } => {
                            if scissor_visible {
                                if let (Some(buf), Some(&(start, count))) =
                                    (&glyph_buf, text_ranges.get(index))
                                {
                                    if count > 0 {
                                        let atlas = self.glyph_atlas.borrow();
                                        pass.set_pipeline(&self.pipelines.glyph_pipeline);
                                        pass.set_bind_group(1, &atlas.bind_group, &[]);
                                        pass.set_vertex_buffer(0, buf.slice(..));
                                        pass.draw(0..6, start..start + count);
                                    }
                                }
                            }
                        }
                        crate::scene::DrawCmd::Image { index } => {
                            if scissor_visible {
                                if let Some(img) = batch.images.get(index) {
                                    let mut cache = self.image_cache.borrow_mut();
                                    if let Some(tex) = cache.get_mut(&img.src) {
                                        let inst = GpuImageInstance {
                                            bounds: img.bounds,
                                            uv_rect: img.uv_rect,
                                            tint: [1.0, 1.0, 1.0, img.opacity],
                                        };
                                        let ibuf = self.ctx.device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
                                            label: Some("midas-scene-img-inst"),
                                            contents: bytemuck::bytes_of(&inst),
                                            usage: wgpu::BufferUsages::VERTEX,
                                        });
                                        pass.set_pipeline(&self.pipelines.image_pipeline);
                                        pass.set_bind_group(1, &tex.bind_group, &[]);
                                        pass.set_vertex_buffer(0, ibuf.slice(..));
                                        pass.draw(0..6, 0..1);
                                    }
                                }
                            }
                        }
                    }
                }
            } else {
                // Fallback for synthetic `WgpuFramePlan` tests without `commands`.
                for draw in &plan.draws {
                    if draw.instance_count == 0 {
                        continue;
                    }
                    if matches!(draw.pipeline, PipelineKind::Rect) {
                        if let Some(buf) = &rect_buf {
                            pass.set_pipeline(&self.pipelines.rect_pipeline);
                            pass.set_bind_group(1, &self.grad_bg, &[]);
                            pass.set_vertex_buffer(0, buf.slice(..));
                            pass.draw(0..draw.vertex_count, 0..draw.instance_count);
                        }
                    }
                }
            }
        }

        self.ctx.queue.submit(Some(encoder.finish()));
    }

    fn make_msaa_tex(&self, w: u32, h: u32) -> wgpu::Texture {
        self.ctx.device.create_texture(&wgpu::TextureDescriptor {
            label: Some("midas-msaa-helper"),
            size: wgpu::Extent3d { width: w.max(1), height: h.max(1), depth_or_array_layers: 1 },
            mip_level_count: 1,
            sample_count: MSAA_SAMPLE_COUNT,
            dimension: wgpu::TextureDimension::D2,
            format: self.pipelines.target_format,
            usage: wgpu::TextureUsages::RENDER_ATTACHMENT,
            view_formats: &[],
        })
    }

    pub fn render_path_mesh_to_view(
        &self,
        mesh: &PathMesh,
        camera: Camera,
        target_view: &wgpu::TextureView,
        clear_color: Option<wgpu::Color>,
    ) {
        if mesh.is_empty() {
            return;
        }
        let cam_uniform = GpuCameraUniform::from(camera);
        self.ctx.queue.write_buffer(&self.camera_buffer, 0, bytemuck::bytes_of(&cam_uniform));
        let msaa_tex = self.make_msaa_tex(camera.viewport_w.round() as u32, camera.viewport_h.round() as u32);
        let msaa_view = msaa_tex.create_view(&wgpu::TextureViewDescriptor::default());

        let vbuf = self.ctx.device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("midas-path-vertices"),
            contents: bytemuck::cast_slice(&mesh.vertices),
            usage: wgpu::BufferUsages::VERTEX,
        });
        let ibuf = self.ctx.device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("midas-path-indices"),
            contents: bytemuck::cast_slice(&mesh.indices),
            usage: wgpu::BufferUsages::INDEX,
        });

        let mut encoder = self.ctx.device.create_command_encoder(&wgpu::CommandEncoderDescriptor {
            label: Some("midas-path-encoder"),
        });
        {
            let load = match clear_color {
                Some(c) => wgpu::LoadOp::Clear(c),
                None => wgpu::LoadOp::Clear(wgpu::Color::TRANSPARENT),
            };
            let mut pass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("midas-path-pass"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                    view: &msaa_view,
                    depth_slice: None,
                    resolve_target: Some(target_view),
                    ops: wgpu::Operations { load, store: wgpu::StoreOp::Discard },
                })],
                depth_stencil_attachment: None,
                occlusion_query_set: None,
                timestamp_writes: None,
                multiview_mask: None,
            });
            pass.set_pipeline(&self.pipelines.path_pipeline);
            pass.set_bind_group(0, &self.camera_bg, &[]);
            pass.set_vertex_buffer(0, vbuf.slice(..));
            pass.set_index_buffer(ibuf.slice(..), wgpu::IndexFormat::Uint32);
            pass.draw_indexed(0..mesh.indices.len() as u32, 0, 0..1);
        }
        self.ctx.queue.submit(Some(encoder.finish()));
    }

    pub fn render_image_quad_to_view(
        &self,
        inst: GpuImageInstance,
        image_bg: &wgpu::BindGroup,
        camera: Camera,
        target_view: &wgpu::TextureView,
        clear_color: Option<wgpu::Color>,
    ) {
        let cam_uniform = GpuCameraUniform::from(camera);
        self.ctx.queue.write_buffer(&self.camera_buffer, 0, bytemuck::bytes_of(&cam_uniform));
        let msaa_tex = self.make_msaa_tex(camera.viewport_w.round() as u32, camera.viewport_h.round() as u32);
        let msaa_view = msaa_tex.create_view(&wgpu::TextureViewDescriptor::default());

        let ibuf = self.ctx.device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("midas-image-instances"),
            contents: bytemuck::bytes_of(&inst),
            usage: wgpu::BufferUsages::VERTEX,
        });

        let mut encoder = self.ctx.device.create_command_encoder(&wgpu::CommandEncoderDescriptor {
            label: Some("midas-image-encoder"),
        });
        {
            let load = match clear_color {
                Some(c) => wgpu::LoadOp::Clear(c),
                None => wgpu::LoadOp::Clear(wgpu::Color::TRANSPARENT),
            };
            let mut pass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("midas-image-pass"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                    view: &msaa_view,
                    depth_slice: None,
                    resolve_target: Some(target_view),
                    ops: wgpu::Operations { load, store: wgpu::StoreOp::Discard },
                })],
                depth_stencil_attachment: None,
                occlusion_query_set: None,
                timestamp_writes: None,
                multiview_mask: None,
            });
            pass.set_pipeline(&self.pipelines.image_pipeline);
            pass.set_bind_group(0, &self.camera_bg, &[]);
            pass.set_bind_group(1, image_bg, &[]);
            pass.set_vertex_buffer(0, ibuf.slice(..));
            pass.draw(0..6, 0..1);
        }
        self.ctx.queue.submit(Some(encoder.finish()));
    }

    pub fn render_glyphs_to_view(
        &self,
        instances: &[GpuGlyphInstance],
        glyph_bg: &wgpu::BindGroup,
        camera: Camera,
        target_view: &wgpu::TextureView,
        clear_color: Option<wgpu::Color>,
    ) {
        if instances.is_empty() {
            return;
        }
        let cam_uniform = GpuCameraUniform::from(camera);
        self.ctx.queue.write_buffer(&self.camera_buffer, 0, bytemuck::bytes_of(&cam_uniform));
        let msaa_tex = self.make_msaa_tex(camera.viewport_w.round() as u32, camera.viewport_h.round() as u32);
        let msaa_view = msaa_tex.create_view(&wgpu::TextureViewDescriptor::default());

        let gbuf = self.ctx.device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("midas-glyph-instances"),
            contents: bytemuck::cast_slice(instances),
            usage: wgpu::BufferUsages::VERTEX,
        });

        let mut encoder = self.ctx.device.create_command_encoder(&wgpu::CommandEncoderDescriptor {
            label: Some("midas-glyph-encoder"),
        });
        {
            let load = match clear_color {
                Some(c) => wgpu::LoadOp::Clear(c),
                None => wgpu::LoadOp::Clear(wgpu::Color::TRANSPARENT),
            };
            let mut pass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("midas-glyph-pass"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                    view: &msaa_view,
                    depth_slice: None,
                    resolve_target: Some(target_view),
                    ops: wgpu::Operations { load, store: wgpu::StoreOp::Discard },
                })],
                depth_stencil_attachment: None,
                occlusion_query_set: None,
                timestamp_writes: None,
                multiview_mask: None,
            });
            pass.set_pipeline(&self.pipelines.glyph_pipeline);
            pass.set_bind_group(0, &self.camera_bg, &[]);
            pass.set_bind_group(1, glyph_bg, &[]);
            pass.set_vertex_buffer(0, gbuf.slice(..));
            pass.draw(0..6, 0..instances.len() as u32);
        }
        self.ctx.queue.submit(Some(encoder.finish()));
    }

    pub fn render_overlays_to_view(
        &self,
        instances: &[GpuOverlayInstance],
        camera: Camera,
        target_view: &wgpu::TextureView,
        clear_color: Option<wgpu::Color>,
    ) {
        if instances.is_empty() {
            return;
        }
        let cam_uniform = GpuCameraUniform::from(camera);
        self.ctx.queue.write_buffer(&self.camera_buffer, 0, bytemuck::bytes_of(&cam_uniform));
        let msaa_tex = self.make_msaa_tex(camera.viewport_w.round() as u32, camera.viewport_h.round() as u32);
        let msaa_view = msaa_tex.create_view(&wgpu::TextureViewDescriptor::default());

        let obuf = self.ctx.device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
            label: Some("midas-overlay-instances"),
            contents: bytemuck::cast_slice(instances),
            usage: wgpu::BufferUsages::VERTEX,
        });

        let mut encoder = self.ctx.device.create_command_encoder(&wgpu::CommandEncoderDescriptor {
            label: Some("midas-overlay-encoder"),
        });
        {
            let load = match clear_color {
                Some(c) => wgpu::LoadOp::Clear(c),
                None => wgpu::LoadOp::Clear(wgpu::Color::TRANSPARENT),
            };
            let mut pass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
                label: Some("midas-overlay-pass"),
                color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                    view: &msaa_view,
                    depth_slice: None,
                    resolve_target: Some(target_view),
                    ops: wgpu::Operations { load, store: wgpu::StoreOp::Discard },
                })],
                depth_stencil_attachment: None,
                occlusion_query_set: None,
                timestamp_writes: None,
                multiview_mask: None,
            });
            pass.set_pipeline(&self.pipelines.overlay_pipeline);
            pass.set_bind_group(0, &self.camera_bg, &[]);
            pass.set_vertex_buffer(0, obuf.slice(..));
            pass.draw(0..6, 0..instances.len() as u32);
        }
        self.ctx.queue.submit(Some(encoder.finish()));
    }

    #[cfg(feature = "wgpu-native")]
    pub fn render_offscreen_rgba(
        &self,
        plan: &WgpuFramePlan,
        batch: &SceneBatch,
        camera: Camera,
        width: u32,
        height: u32,
        clear_color: wgpu::Color,
    ) -> Result<Vec<u8>, String> {
        let texture = self.ctx.device.create_texture(&wgpu::TextureDescriptor {
            label: Some("midas-offscreen-target"),
            size: wgpu::Extent3d { width, height, depth_or_array_layers: 1 },
            mip_level_count: 1,
            sample_count: 1,
            dimension: wgpu::TextureDimension::D2,
            format: self.pipelines.target_format,
            usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_SRC,
            view_formats: &[],
        });
        let view = texture.create_view(&wgpu::TextureViewDescriptor::default());
        self.render_plan_to_view(plan, batch, camera, &view, clear_color);

        let bytes_per_pixel = 4u32;
        let unpadded_row = width * bytes_per_pixel;
        let align = wgpu::COPY_BYTES_PER_ROW_ALIGNMENT;
        let padded_row = unpadded_row.div_ceil(align) * align;

        let readback = self.ctx.device.create_buffer(&wgpu::BufferDescriptor {
            label: Some("midas-offscreen-readback"),
            size: (padded_row * height) as u64,
            usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ,
            mapped_at_creation: false,
        });

        let mut encoder = self.ctx.device.create_command_encoder(&wgpu::CommandEncoderDescriptor {
            label: Some("midas-readback-encoder"),
        });
        encoder.copy_texture_to_buffer(
            wgpu::TexelCopyTextureInfo {
                texture: &texture,
                mip_level: 0,
                origin: wgpu::Origin3d::ZERO,
                aspect: wgpu::TextureAspect::All,
            },
            wgpu::TexelCopyBufferInfo {
                buffer: &readback,
                layout: wgpu::TexelCopyBufferLayout {
                    offset: 0,
                    bytes_per_row: Some(padded_row),
                    rows_per_image: Some(height),
                },
            },
            wgpu::Extent3d { width, height, depth_or_array_layers: 1 },
        );
        self.ctx.queue.submit(Some(encoder.finish()));

        let slice = readback.slice(..);
        let (tx, rx) = std::sync::mpsc::channel();
        slice.map_async(wgpu::MapMode::Read, move |res| {
            let _ = tx.send(res);
        });
        self.ctx
            .device
            .poll(wgpu::PollType::wait_indefinitely())
            .map_err(|e| format!("wgpu device poll failed: {e}"))?;
        rx.recv()
            .map_err(|e| format!("wgpu readback channel failed: {e}"))?
            .map_err(|e| format!("wgpu map_async failed: {e}"))?;

        let data = slice
            .get_mapped_range()
            .map_err(|e| format!("wgpu get_mapped_range failed: {e}"))?;
        let mut out = Vec::with_capacity((unpadded_row * height) as usize);
        for row in 0..height {
            let start = (row * padded_row) as usize;
            let end = start + unpadded_row as usize;
            out.extend_from_slice(&data[start..end]);
        }
        drop(data);
        readback.unmap();
        Ok(out)
    }
}

/// Browser `wgpu::Surface` wrapper bound directly to an HTML `<canvas>` (`wgpu-web` + `wasm32`).
#[cfg(all(feature = "wgpu-web", target_arch = "wasm32"))]
pub struct WgpuSurfaceRenderer {
    pub renderer: WgpuRenderer,
    pub surface: wgpu::Surface<'static>,
    pub config: wgpu::SurfaceConfiguration,
    pub backend_name: &'static str,
}

#[cfg(all(feature = "wgpu-web", target_arch = "wasm32"))]
impl WgpuSurfaceRenderer {
    async fn init_with_backend(
        canvas: web_sys::HtmlCanvasElement,
        width: u32,
        height: u32,
        backends: wgpu::Backends,
        backend_name: &'static str,
    ) -> Result<Self, String> {
        let instance = wgpu::Instance::new(wgpu::InstanceDescriptor {
            backends,
            ..wgpu::InstanceDescriptor::new_without_display_handle()
        });
        let surface = instance
            .create_surface(wgpu::SurfaceTarget::Canvas(canvas))
            .map_err(|e| format!("wgpu({backend_name}) create_surface failed: {e}"))?;

        let adapter = instance
            .request_adapter(&wgpu::RequestAdapterOptions {
                power_preference: wgpu::PowerPreference::HighPerformance,
                force_fallback_adapter: false,
                compatible_surface: Some(&surface),
                apply_limit_buckets: false,
            })
            .await
            .map_err(|e| format!("wgpu({backend_name}) request_adapter failed: {e}"))?;

        let (device, queue) = adapter
            .request_device(&wgpu::DeviceDescriptor {
                label: Some("midas-web-device"),
                required_limits: wgpu::Limits::downlevel_webgl2_defaults()
                    .using_resolution(adapter.limits()),
                ..Default::default()
            })
            .await
            .map_err(|e| format!("wgpu({backend_name}) request_device failed: {e}"))?;

        let caps = surface.get_capabilities(&adapter);
        let format = caps
            .formats
            .iter()
            .copied()
            .find(|f| !f.is_srgb())
            .unwrap_or_else(|| caps.formats[0]);

        let config = wgpu::SurfaceConfiguration {
            usage: wgpu::TextureUsages::RENDER_ATTACHMENT,
            format,
            width: width.max(1),
            height: height.max(1),
            present_mode: wgpu::PresentMode::Fifo,
            alpha_mode: caps.alpha_modes[0],
            color_space: wgpu::SurfaceColorSpace::Auto,
            view_formats: vec![],
            desired_maximum_frame_latency: 2,
        };
        surface.configure(&device, &config);

        let ctx = WgpuContext::from_parts(instance, adapter, device, queue);
        let renderer = WgpuRenderer::new(ctx, format);
        Ok(Self { renderer, surface, config, backend_name })
    }

    pub async fn new_from_canvas(
        canvas: web_sys::HtmlCanvasElement,
        width: u32,
        height: u32,
    ) -> Result<Self, String> {
        match Self::init_with_backend(
            canvas.clone(),
            width,
            height,
            wgpu::Backends::BROWSER_WEBGPU,
            "webgpu",
        )
        .await
        {
            Ok(ok) => Ok(ok),
            Err(webgpu_err) => Self::init_with_backend(
                canvas,
                width,
                height,
                wgpu::Backends::GL,
                "webgl2",
            )
            .await
            .map_err(|gl_err| format!("{webgpu_err}; {gl_err}")),
        }
    }

    pub fn resize(&mut self, width: u32, height: u32) {
        let w = width.max(1);
        let h = height.max(1);
        if self.config.width == w && self.config.height == h {
            return;
        }
        self.config.width = w;
        self.config.height = h;
        self.surface.configure(&self.renderer.ctx.device, &self.config);
    }

    pub fn render_scene(
        &self,
        batch: &SceneBatch,
        camera: Camera,
        clear_color: wgpu::Color,
    ) -> Result<(), String> {
        let plan = crate::wgpu_backend::build_wgpu_frame_plan(batch);
        let frame = match self.surface.get_current_texture() {
            wgpu::CurrentSurfaceTexture::Success(tex)
            | wgpu::CurrentSurfaceTexture::Suboptimal(tex) => tex,
            other => return Err(format!("wgpu get_current_texture unavailable: {other:?}")),
        };
        let view = frame.texture.create_view(&wgpu::TextureViewDescriptor::default());
        self.renderer.render_plan_to_view_sized(
            &plan,
            batch,
            camera,
            &view,
            clear_color,
            self.config.width,
            self.config.height,
        );
        self.renderer.ctx.queue.present(frame);
        Ok(())
    }

    pub fn render_scene_transparent(
        &self,
        batch: &SceneBatch,
        camera: Camera,
    ) -> Result<(), String> {
        self.render_scene(batch, camera, wgpu::Color::TRANSPARENT)
    }
}

#[cfg(all(test, feature = "wgpu-native"))]
mod tests {
    use super::*;
    use crate::scene::{Camera, build_scene};
    use crate::wgpu_backend::build_wgpu_frame_plan;
    use midas_core::document::Document;

    #[test]
    fn compiles_all_pipelines_and_renders_headless() {
        let Ok(ctx) = WgpuContext::new_headless() else {
            eprintln!("skipping wgpu headless test: no GPU adapter available");
            return;
        };

        let renderer = WgpuRenderer::new(ctx, wgpu::TextureFormat::Rgba8Unorm);

        let doc = Document::load(
            r##"{
                "pages": [{
                    "id": "p1",
                    "nodes": [{
                        "id": "r1",
                        "type": "rect",
                        "name": "BlueBox",
                        "x": 16, "y": 16, "w": 32, "h": 32,
                        "fills": [{"type": "solid", "color": "#ff0000"}],
                        "effects": [{"type": "drop", "x": 0, "y": 4, "blur": 8, "color": "#000000", "opacity": 0.4}]
                    }]
                }]
            }"##,
        )
        .unwrap();

        let camera = Camera { x: 0.0, y: 0.0, zoom: 1.0, viewport_w: 64.0, viewport_h: 64.0 };
        let batch = build_scene(&doc, "p1", camera);
        let plan = build_wgpu_frame_plan(&batch);

        let rgba = renderer
            .render_offscreen_rgba(&plan, &batch, camera, 64, 64, wgpu::Color::TRANSPARENT)
            .expect("headless render failed");

        assert_eq!(rgba.len(), 64 * 64 * 4);

        // Center of the red rect (32, 32) should be opaque red.
        let center_idx = ((32 * 64 + 32) * 4) as usize;
        assert!(rgba[center_idx] > 200, "expected red channel > 200, got {}", rgba[center_idx]);
        assert!(rgba[center_idx + 1] < 20, "expected green channel < 20, got {}", rgba[center_idx + 1]);
        assert!(rgba[center_idx + 2] < 20, "expected blue channel < 20, got {}", rgba[center_idx + 2]);
        assert!(rgba[center_idx + 3] > 200, "expected alpha > 200, got {}", rgba[center_idx + 3]);

        // Top-left corner (0, 0) outside shadow+rect should remain transparent.
        assert_eq!(&rgba[0..4], &[0, 0, 0, 0]);
    }

    #[test]
    fn renders_path_mesh_and_cached_image_headless() {
        let Ok(ctx) = WgpuContext::new_headless() else {
            eprintln!("skipping wgpu headless test: no GPU adapter available");
            return;
        };

        let renderer = WgpuRenderer::new(ctx, wgpu::TextureFormat::Rgba8Unorm);
        let camera = Camera { x: 0.0, y: 0.0, zoom: 1.0, viewport_w: 64.0, viewport_h: 64.0 };

        let texture = renderer.ctx.device.create_texture(&wgpu::TextureDescriptor {
            label: Some("midas-path-img-target"),
            size: wgpu::Extent3d { width: 64, height: 64, depth_or_array_layers: 1 },
            mip_level_count: 1,
            sample_count: 1,
            dimension: wgpu::TextureDimension::D2,
            format: renderer.pipelines.target_format,
            usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_SRC,
            view_formats: &[],
        });
        let view = texture.create_view(&wgpu::TextureViewDescriptor::default());

        // 1) Draw a tessellated green square on the left half [4..28, 4..28].
        let mesh = crate::path_tess::tessellate_polygon_fill(
            &[[4.0, 4.0], [28.0, 4.0], [28.0, 28.0], [4.0, 28.0]],
            [0.0, 1.0, 0.0, 1.0],
        );
        renderer.render_path_mesh_to_view(&mesh, camera, &view, Some(wgpu::Color::TRANSPARENT));

        // 2) Upload a 2x2 blue image into GpuTextureCache and draw on the right half [36..60, 4..28].
        let tex_img = renderer.ctx.device.create_texture(&wgpu::TextureDescriptor {
            label: Some("midas-img-target-2"),
            size: wgpu::Extent3d { width: 64, height: 64, depth_or_array_layers: 1 },
            mip_level_count: 1,
            sample_count: 1,
            dimension: wgpu::TextureDimension::D2,
            format: renderer.pipelines.target_format,
            usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_SRC,
            view_formats: &[],
        });
        let img_view = tex_img.create_view(&wgpu::TextureViewDescriptor::default());
        let mut cache = crate::texture_cache::GpuTextureCache::new(&renderer.ctx.device, 1024);
        let blue_px = [0u8, 0, 255, 255].repeat(4);
        let entry = cache.upload_rgba(
            &renderer.ctx.device,
            &renderer.ctx.queue,
            &renderer.pipelines.image_bgl,
            "blue-2x2".into(),
            2,
            2,
            &blue_px,
        );
        renderer.render_image_quad_to_view(
            GpuImageInstance {
                bounds: [36.0, 4.0, 24.0, 24.0],
                uv_rect: [0.0, 0.0, 1.0, 1.0],
                tint: [1.0, 1.0, 1.0, 1.0],
            },
            &entry.bind_group,
            camera,
            &img_view,
            Some(wgpu::Color::TRANSPARENT),
        );

        let align = wgpu::COPY_BYTES_PER_ROW_ALIGNMENT;
        let unpadded_row = 64u32 * 4;
        let padded_row = unpadded_row.div_ceil(align) * align;
        let readback = renderer.ctx.device.create_buffer(&wgpu::BufferDescriptor {
            label: Some("midas-path-img-readback"),
            size: (padded_row * 64) as u64,
            usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ,
            mapped_at_creation: false,
        });
        let mut enc = renderer.ctx.device.create_command_encoder(&wgpu::CommandEncoderDescriptor::default());
        enc.copy_texture_to_buffer(
            wgpu::TexelCopyTextureInfo {
                texture: &texture,
                mip_level: 0,
                origin: wgpu::Origin3d::ZERO,
                aspect: wgpu::TextureAspect::All,
            },
            wgpu::TexelCopyBufferInfo {
                buffer: &readback,
                layout: wgpu::TexelCopyBufferLayout {
                    offset: 0,
                    bytes_per_row: Some(padded_row),
                    rows_per_image: Some(64),
                },
            },
            wgpu::Extent3d { width: 64, height: 64, depth_or_array_layers: 1 },
        );
        renderer.ctx.queue.submit(Some(enc.finish()));

        let slice = readback.slice(..);
        let (tx, rx) = std::sync::mpsc::channel();
        slice.map_async(wgpu::MapMode::Read, move |res| {
            let _ = tx.send(res);
        });
        renderer.ctx.device.poll(wgpu::PollType::wait_indefinitely()).unwrap();
        rx.recv().unwrap().unwrap();
        let data = slice.get_mapped_range().unwrap();

        let px = |x: usize, y: usize| -> [u8; 4] {
            let off = y * padded_row as usize + x * 4;
            [data[off], data[off + 1], data[off + 2], data[off + 3]]
        };
        let readback_img = renderer.ctx.device.create_buffer(&wgpu::BufferDescriptor {
            label: Some("midas-img-readback"),
            size: (padded_row * 64) as u64,
            usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ,
            mapped_at_creation: false,
        });
        let mut enc_img = renderer.ctx.device.create_command_encoder(&wgpu::CommandEncoderDescriptor::default());
        enc_img.copy_texture_to_buffer(
            wgpu::TexelCopyTextureInfo {
                texture: &tex_img,
                mip_level: 0,
                origin: wgpu::Origin3d::ZERO,
                aspect: wgpu::TextureAspect::All,
            },
            wgpu::TexelCopyBufferInfo {
                buffer: &readback_img,
                layout: wgpu::TexelCopyBufferLayout {
                    offset: 0,
                    bytes_per_row: Some(padded_row),
                    rows_per_image: Some(64),
                },
            },
            wgpu::Extent3d { width: 64, height: 64, depth_or_array_layers: 1 },
        );
        renderer.ctx.queue.submit(Some(enc_img.finish()));

        let green = px(16, 16);
        assert!(green[1] > 200 && green[0] < 20 && green[2] < 20 && green[3] > 200, "got {green:?}");
        assert_eq!(px(0, 0), [0, 0, 0, 0]);
        drop(data);
        readback.unmap();

        let slice_i = readback_img.slice(..);
        let (txi, rxi) = std::sync::mpsc::channel();
        slice_i.map_async(wgpu::MapMode::Read, move |res| {
            let _ = txi.send(res);
        });
        renderer.ctx.device.poll(wgpu::PollType::wait_indefinitely()).unwrap();
        rxi.recv().unwrap().unwrap();
        let data_i = slice_i.get_mapped_range().unwrap();
        let off_b = 16 * padded_row as usize + 48 * 4;
        let blue = [data_i[off_b], data_i[off_b + 1], data_i[off_b + 2], data_i[off_b + 3]];
        assert!(blue[2] > 200 && blue[0] < 20 && blue[1] < 20 && blue[3] > 200, "got {blue:?}");
        drop(data_i);
        readback_img.unmap();
    }

    #[test]
    fn renders_glyph_atlas_mask_headless() {
        let Ok(ctx) = WgpuContext::new_headless() else {
            eprintln!("skipping wgpu headless test: no GPU adapter available");
            return;
        };

        let renderer = WgpuRenderer::new(ctx, wgpu::TextureFormat::Rgba8Unorm);
        let camera = Camera { x: 0.0, y: 0.0, zoom: 1.0, viewport_w: 32.0, viewport_h: 32.0 };
        let mut atlas = crate::atlas::GpuGlyphAtlas::new(
            &renderer.ctx.device,
            &renderer.pipelines.glyph_bgl,
            64,
            64,
        );

        let key = crate::atlas::GlyphKey { font_hash: 42, glyph_id: 65, size_q: 64 };
        // Solid 8x8 white glyph coverage mask.
        let mask = vec![255u8; 8 * 8];
        let region = atlas
            .upload_mask(&renderer.ctx.queue, key, 8, 8, &mask)
            .expect("glyph allocation failed");
        // Second lookup hits cache without re-uploading.
        assert_eq!(atlas.get(&key), Some(region));

        let texture = renderer.ctx.device.create_texture(&wgpu::TextureDescriptor {
            label: Some("midas-glyph-target"),
            size: wgpu::Extent3d { width: 32, height: 32, depth_or_array_layers: 1 },
            mip_level_count: 1,
            sample_count: 1,
            dimension: wgpu::TextureDimension::D2,
            format: renderer.pipelines.target_format,
            usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_SRC,
            view_formats: &[],
        });
        let view = texture.create_view(&wgpu::TextureViewDescriptor::default());

        let inst = GpuGlyphInstance {
            bounds: [8.0, 8.0, 16.0, 16.0],
            uv_rect: [region.u0, region.v0, region.u1, region.v1],
            color: [1.0, 1.0, 1.0, 1.0],
        };
        renderer.render_glyphs_to_view(
            &[inst],
            &atlas.bind_group,
            camera,
            &view,
            Some(wgpu::Color::TRANSPARENT),
        );

        let align = wgpu::COPY_BYTES_PER_ROW_ALIGNMENT;
        let unpadded_row = 32u32 * 4;
        let padded_row = unpadded_row.div_ceil(align) * align;
        let readback = renderer.ctx.device.create_buffer(&wgpu::BufferDescriptor {
            label: Some("midas-glyph-readback"),
            size: (padded_row * 32) as u64,
            usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ,
            mapped_at_creation: false,
        });
        let mut enc = renderer.ctx.device.create_command_encoder(&wgpu::CommandEncoderDescriptor::default());
        enc.copy_texture_to_buffer(
            wgpu::TexelCopyTextureInfo {
                texture: &texture,
                mip_level: 0,
                origin: wgpu::Origin3d::ZERO,
                aspect: wgpu::TextureAspect::All,
            },
            wgpu::TexelCopyBufferInfo {
                buffer: &readback,
                layout: wgpu::TexelCopyBufferLayout {
                    offset: 0,
                    bytes_per_row: Some(padded_row),
                    rows_per_image: Some(32),
                },
            },
            wgpu::Extent3d { width: 32, height: 32, depth_or_array_layers: 1 },
        );
        renderer.ctx.queue.submit(Some(enc.finish()));

        let slice = readback.slice(..);
        let (tx, rx) = std::sync::mpsc::channel();
        slice.map_async(wgpu::MapMode::Read, move |res| {
            let _ = tx.send(res);
        });
        renderer.ctx.device.poll(wgpu::PollType::wait_indefinitely()).unwrap();
        rx.recv().unwrap().unwrap();
        let data = slice.get_mapped_range().unwrap();

        let px = |x: usize, y: usize| -> [u8; 4] {
            let off = y * padded_row as usize + x * 4;
            [data[off], data[off + 1], data[off + 2], data[off + 3]]
        };
        assert_eq!(px(16, 16), [255, 255, 255, 255]);
        assert_eq!(px(0, 0), [0, 0, 0, 0]);
        drop(data);
        readback.unmap();
    }

    #[test]
    fn renders_selection_overlay_headless() {
        let Ok(ctx) = WgpuContext::new_headless() else {
            eprintln!("skipping wgpu overlay test: no GPU adapter available");
            return;
        };
        let renderer = WgpuRenderer::new(ctx, wgpu::TextureFormat::Rgba8Unorm);
        let camera = Camera { x: 0.0, y: 0.0, zoom: 1.0, viewport_w: 32.0, viewport_h: 32.0 };
        let tex = renderer.ctx.device.create_texture(&wgpu::TextureDescriptor {
            label: Some("midas-overlay-target"),
            size: wgpu::Extent3d { width: 32, height: 32, depth_or_array_layers: 1 },
            mip_level_count: 1,
            sample_count: 1,
            dimension: wgpu::TextureDimension::D2,
            format: renderer.pipelines.target_format,
            usage: wgpu::TextureUsages::RENDER_ATTACHMENT | wgpu::TextureUsages::COPY_SRC,
            view_formats: &[],
        });
        let view = tex.create_view(&wgpu::TextureViewDescriptor::default());

        // Solid blue selection handle box covering [10..22, 10..22] + outline around [4..28, 4..28].
        let overlays = [
            GpuOverlayInstance {
                bounds: [4.0, 4.0, 24.0, 24.0],
                color: [0.09, 0.47, 1.0, 1.0],
                params: [2.0, 0.0, 0.0, 1.0],
            },
            GpuOverlayInstance {
                bounds: [10.0, 10.0, 12.0, 12.0],
                color: [1.0, 1.0, 1.0, 1.0],
                params: [0.0, 0.0, 1.0, 1.0],
            },
        ];
        renderer.render_overlays_to_view(&overlays, camera, &view, Some(wgpu::Color::TRANSPARENT));

        let padded_row = (32u32 * 4).div_ceil(wgpu::COPY_BYTES_PER_ROW_ALIGNMENT)
            * wgpu::COPY_BYTES_PER_ROW_ALIGNMENT;
        let readback = renderer.ctx.device.create_buffer(&wgpu::BufferDescriptor {
            label: Some("midas-overlay-readback"),
            size: (padded_row * 32) as u64,
            usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ,
            mapped_at_creation: false,
        });
        let mut enc = renderer.ctx.device.create_command_encoder(&wgpu::CommandEncoderDescriptor::default());
        enc.copy_texture_to_buffer(
            wgpu::TexelCopyTextureInfo {
                texture: &tex,
                mip_level: 0,
                origin: wgpu::Origin3d::ZERO,
                aspect: wgpu::TextureAspect::All,
            },
            wgpu::TexelCopyBufferInfo {
                buffer: &readback,
                layout: wgpu::TexelCopyBufferLayout {
                    offset: 0,
                    bytes_per_row: Some(padded_row),
                    rows_per_image: Some(32),
                },
            },
            wgpu::Extent3d { width: 32, height: 32, depth_or_array_layers: 1 },
        );
        renderer.ctx.queue.submit(Some(enc.finish()));

        let slice = readback.slice(..);
        let (tx, rx) = std::sync::mpsc::channel();
        slice.map_async(wgpu::MapMode::Read, move |res| {
            let _ = tx.send(res);
        });
        renderer.ctx.device.poll(wgpu::PollType::wait_indefinitely()).unwrap();
        rx.recv().unwrap().unwrap();
        let data = slice.get_mapped_range().unwrap();

        let px = |x: usize, y: usize| -> [u8; 4] {
            let off = y * padded_row as usize + x * 4;
            [data[off], data[off + 1], data[off + 2], data[off + 3]]
        };
        // Center of filled white handle
        assert_eq!(px(16, 16), [255, 255, 255, 255]);
        // Outside selection stays transparent
        assert_eq!(px(0, 0), [0, 0, 0, 0]);
        drop(data);
        readback.unmap();
    }

    #[test]
    fn clips_child_rect_to_parent_scissor_headless() {
        let Ok(ctx) = WgpuContext::new_headless() else {
            eprintln!("skipping wgpu scissor test: no GPU adapter available");
            return;
        };
        let renderer = WgpuRenderer::new(ctx, wgpu::TextureFormat::Rgba8Unorm);
        let doc = Document::load(
            r##"{
                "pages": [{
                    "id": "p1",
                    "nodes": [
                        {
                            "id": "parent", "type": "frame", "parentId": null,
                            "x": 16, "y": 16, "w": 24, "h": 24, "clip": true,
                            "fills": [{"type":"solid","color":"#0000ff"}]
                        },
                        {
                            "id": "child", "type": "rect", "parentId": "parent",
                            "x": 0, "y": 0, "w": 64, "h": 24,
                            "fills": [{"type":"solid","color":"#ff0000"}]
                        }
                    ]
                }]
            }"##,
        )
        .unwrap();
        let camera = Camera { x: 0.0, y: 0.0, zoom: 1.0, viewport_w: 64.0, viewport_h: 64.0 };
        let batch = build_scene(&doc, "p1", camera);
        let plan = build_wgpu_frame_plan(&batch);
        let rgba = renderer
            .render_offscreen_rgba(&plan, &batch, camera, 64, 64, wgpu::Color::TRANSPARENT)
            .expect("scissor render failed");

        let px = |x: usize, y: usize| -> [u8; 4] {
            let off = (y * 64 + x) * 4;
            [rgba[off], rgba[off + 1], rgba[off + 2], rgba[off + 3]]
        };
        // Inside parent clip [16..40, 16..40]: red child covers blue parent
        let inside = px(28, 28);
        assert!(inside[0] > 200 && inside[2] < 20 && inside[3] > 200, "inside got {inside:?}");
        // Outside parent clip to the right (52, 28): child MUST be clipped away!
        assert_eq!(px(52, 28), [0, 0, 0, 0], "child leaked outside parent clip!");
    }
}
