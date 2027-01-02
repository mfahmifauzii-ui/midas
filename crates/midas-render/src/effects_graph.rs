//! Ping-pong GPU effects render-pass graph for `midas-render` (Tahap 4).
//! Supports separable Gaussian blur (`BlurH` + `BlurV`), color grading
//! (`exposure`, `contrast`, `saturation`, `opacity`), and compiling all 14
//! `BUILTIN_SHADERS` into real `wgpu::RenderPipeline`s.

use bytemuck::{Pod, Zeroable};

/// Fullscreen triangle vertex shader shared by post-process and procedural shader passes.
pub const FULLSCREEN_VS_WGSL: &str = r#"
struct VsOut {
    @builtin(position) pos: vec4<f32>,
    @location(0) uv: vec2<f32>,
};

@vertex
fn vs_main(@builtin(vertex_index) vid: u32) -> VsOut {
    let x = f32((vid << 1u) & 2u);
    let y = f32(vid & 2u);
    var out: VsOut;
    out.pos = vec4<f32>(x * 2.0 - 1.0, 1.0 - y * 2.0, 0.0, 1.0);
    out.uv = vec2<f32>(x, y);
    return out;
}
"#;

/// Separable 9-tap Gaussian blur fragment shader (`dir = (1,0)` or `(0,1)`).
pub const BLUR_PASS_WGSL: &str = r#"
struct BlurParams {
    texel_dir: vec2<f32>,
    radius: f32,
    _pad: f32,
};

@group(0) @binding(0) var src_tex: texture_2d<f32>;
@group(0) @binding(1) var src_samp: sampler;
@group(0) @binding(2) var<uniform> p: BlurParams;

@vertex
fn vs_main(@builtin(vertex_index) vid: u32) -> @builtin(position) vec4<f32> {
    let x = f32((vid << 1u) & 2u);
    let y = f32(vid & 2u);
    return vec4<f32>(x * 2.0 - 1.0, 1.0 - y * 2.0, 0.0, 1.0);
}

@fragment
fn fs_main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let dims = vec2<f32>(textureDimensions(src_tex));
    let uv = pos.xy / dims;
    let step = p.texel_dir * (max(p.radius, 0.5) / 2.0) / dims;

    let w0 = 0.2270270270;
    let w1 = 0.3162162162;
    let w2 = 0.0702702703;

    var acc = textureSample(src_tex, src_samp, uv) * w0;
    acc += textureSample(src_tex, src_samp, uv + step * 1.3846153846) * (w1 * 0.5);
    acc += textureSample(src_tex, src_samp, uv - step * 1.3846153846) * (w1 * 0.5);
    acc += textureSample(src_tex, src_samp, uv + step * 3.2307692308) * (w2 * 0.5);
    acc += textureSample(src_tex, src_samp, uv - step * 3.2307692308) * (w2 * 0.5);
    let norm = w0 + w1 + w2;
    return acc / norm;
}
"#;

/// Fullscreen color-grade pass (exposure EV, contrast, saturation, opacity).
pub const COLOR_GRADE_WGSL: &str = r#"
struct GradeParams {
    exposure: f32,
    contrast: f32,
    saturation: f32,
    opacity: f32,
};

@group(0) @binding(0) var src_tex: texture_2d<f32>;
@group(0) @binding(1) var src_samp: sampler;
@group(0) @binding(2) var<uniform> p: GradeParams;

@vertex
fn vs_main(@builtin(vertex_index) vid: u32) -> @builtin(position) vec4<f32> {
    let x = f32((vid << 1u) & 2u);
    let y = f32(vid & 2u);
    return vec4<f32>(x * 2.0 - 1.0, 1.0 - y * 2.0, 0.0, 1.0);
}

@fragment
fn fs_main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let dims = vec2<f32>(textureDimensions(src_tex));
    let uv = pos.xy / dims;
    let src = textureSample(src_tex, src_samp, uv);
    var rgb = src.rgb * exp2(p.exposure);
    rgb = (rgb - vec3<f32>(0.5)) * p.contrast + vec3<f32>(0.5);
    let luma = dot(rgb, vec3<f32>(0.2126, 0.7152, 0.0722));
    rgb = mix(vec3<f32>(luma), rgb, p.saturation);
    let a = src.a * p.opacity;
    return vec4<f32>(clamp(rgb, vec3<f32>(0.0), vec3<f32>(1.0)), clamp(a, 0.0, 1.0));
}
"#;

#[derive(Debug, Clone, Copy, PartialEq)]
pub enum EffectPass {
    BlurH { radius: f32 },
    BlurV { radius: f32 },
    ColorGrade { exposure: f32, contrast: f32, saturation: f32, opacity: f32 },
}

/// Returns the separable horizontal + vertical pass sequence for a Gaussian blur.
pub fn plan_gaussian_blur(radius: f32) -> Vec<EffectPass> {
    if radius <= 0.01 {
        return Vec::new();
    }
    vec![EffectPass::BlurH { radius }, EffectPass::BlurV { radius }]
}

#[repr(C)]
#[derive(Debug, Clone, Copy, Pod, Zeroable)]
struct BlurUniform {
    texel_dir: [f32; 2],
    radius: f32,
    _pad: f32,
}

#[repr(C)]
#[derive(Debug, Clone, Copy, Pod, Zeroable)]
struct GradeUniform {
    exposure: f32,
    contrast: f32,
    saturation: f32,
    opacity: f32,
}

/// Compiles one of the 14 `BUILTIN_SHADERS` wrapped with the fullscreen triangle vertex shader.
#[cfg(feature = "wgpu-core")]
pub fn compile_builtin_shader_pipeline(
    device: &wgpu::Device,
    target_format: wgpu::TextureFormat,
    shader_id: &str,
) -> Result<wgpu::RenderPipeline, String> {
    let spec = crate::live_shaders::BUILTIN_SHADERS
        .iter()
        .find(|s| s.id == shader_id)
        .ok_or_else(|| format!("unknown builtin shader: {shader_id}"))?;

    let combined_wgsl = format!("{FULLSCREEN_VS_WGSL}\n{}", spec.wgsl);
    let module = device.create_shader_module(wgpu::ShaderModuleDescriptor {
        label: Some(spec.id),
        source: wgpu::ShaderSource::Wgsl(combined_wgsl.into()),
    });

    let bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
        label: Some("midas-builtin-shader-bgl"),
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
    let layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
        label: Some("midas-builtin-shader-layout"),
        bind_group_layouts: &[Some(&bgl)],
        immediate_size: 0,
    });

    Ok(device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
        label: Some(spec.id),
        layout: Some(&layout),
        vertex: wgpu::VertexState {
            module: &module,
            entry_point: Some("vs_main"),
            buffers: &[],
            compilation_options: wgpu::PipelineCompilationOptions::default(),
        },
        fragment: Some(wgpu::FragmentState {
            module: &module,
            entry_point: Some("fs_main"),
            targets: &[Some(wgpu::ColorTargetState {
                format: target_format,
                blend: None,
                write_mask: wgpu::ColorWrites::ALL,
            })],
            compilation_options: wgpu::PipelineCompilationOptions::default(),
        }),
        primitive: wgpu::PrimitiveState::default(),
        depth_stencil: None,
        multisample: wgpu::MultisampleState::default(),
        multiview_mask: None,
        cache: None,
    }))
}

/// GPU ping-pong effects executor (`wgpu-core`).
#[cfg(feature = "wgpu-core")]
pub struct GpuEffectsGraph {
    format: wgpu::TextureFormat,
    bgl: wgpu::BindGroupLayout,
    sampler: wgpu::Sampler,
    blur_pipeline: wgpu::RenderPipeline,
    grade_pipeline: wgpu::RenderPipeline,
}

#[cfg(feature = "wgpu-core")]
impl GpuEffectsGraph {
    pub fn new(device: &wgpu::Device, format: wgpu::TextureFormat) -> Self {
        let bgl = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
            label: Some("midas-fx-bgl"),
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
                wgpu::BindGroupLayoutEntry {
                    binding: 2,
                    visibility: wgpu::ShaderStages::FRAGMENT,
                    ty: wgpu::BindingType::Buffer {
                        ty: wgpu::BufferBindingType::Uniform,
                        has_dynamic_offset: false,
                        min_binding_size: None,
                    },
                    count: None,
                },
            ],
        });
        let layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
            label: Some("midas-fx-layout"),
            bind_group_layouts: &[Some(&bgl)],
            immediate_size: 0,
        });
        let sampler = device.create_sampler(&wgpu::SamplerDescriptor {
            label: Some("midas-fx-sampler"),
            address_mode_u: wgpu::AddressMode::ClampToEdge,
            address_mode_v: wgpu::AddressMode::ClampToEdge,
            mag_filter: wgpu::FilterMode::Linear,
            min_filter: wgpu::FilterMode::Linear,
            ..Default::default()
        });

        let blur_pipeline = build_fx_pipeline(device, "midas-blur-pipeline", BLUR_PASS_WGSL, &layout, format);
        let grade_pipeline = build_fx_pipeline(device, "midas-grade-pipeline", COLOR_GRADE_WGSL, &layout, format);

        Self { format, bgl, sampler, blur_pipeline, grade_pipeline }
    }

    /// Executes a chain of `EffectPass` stages starting from `src_view`, ping-ponging
    /// between two temporary textures and returning the final output texture.
    pub fn execute(
        &self,
        device: &wgpu::Device,
        queue: &wgpu::Queue,
        src_view: &wgpu::TextureView,
        width: u32,
        height: u32,
        passes: &[EffectPass],
    ) -> Option<wgpu::Texture> {
        if passes.is_empty() {
            return None;
        }
        let make_tex = |label: &str| {
            device.create_texture(&wgpu::TextureDescriptor {
                label: Some(label),
                size: wgpu::Extent3d { width, height, depth_or_array_layers: 1 },
                mip_level_count: 1,
                sample_count: 1,
                dimension: wgpu::TextureDimension::D2,
                format: self.format,
                usage: wgpu::TextureUsages::RENDER_ATTACHMENT
                    | wgpu::TextureUsages::TEXTURE_BINDING
                    | wgpu::TextureUsages::COPY_SRC,
                view_formats: &[],
            })
        };

        let ping = make_tex("midas-fx-ping");
        let pong = make_tex("midas-fx-pong");
        let ping_view = ping.create_view(&wgpu::TextureViewDescriptor::default());
        let pong_view = pong.create_view(&wgpu::TextureViewDescriptor::default());

        let mut encoder = device.create_command_encoder(&wgpu::CommandEncoderDescriptor {
            label: Some("midas-fx-encoder"),
        });

        use wgpu::util::DeviceExt;
        let mut last_is_ping = false;

        for (i, pass_spec) in passes.iter().enumerate() {
            let input_view = if i == 0 {
                src_view
            } else if last_is_ping {
                &ping_view
            } else {
                &pong_view
            };
            let output_is_ping = i % 2 == 0;
            let output_view = if output_is_ping { &ping_view } else { &pong_view };

            let (pipeline, uniform_bytes): (&wgpu::RenderPipeline, [u8; 16]) = match *pass_spec {
                EffectPass::BlurH { radius } => (
                    &self.blur_pipeline,
                    bytemuck::cast(BlurUniform { texel_dir: [1.0, 0.0], radius, _pad: 0.0 }),
                ),
                EffectPass::BlurV { radius } => (
                    &self.blur_pipeline,
                    bytemuck::cast(BlurUniform { texel_dir: [0.0, 1.0], radius, _pad: 0.0 }),
                ),
                EffectPass::ColorGrade { exposure, contrast, saturation, opacity } => (
                    &self.grade_pipeline,
                    bytemuck::cast(GradeUniform { exposure, contrast, saturation, opacity }),
                ),
            };

            let ubuf = device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
                label: Some("midas-fx-uniform"),
                contents: &uniform_bytes,
                usage: wgpu::BufferUsages::UNIFORM,
            });
            let bg = device.create_bind_group(&wgpu::BindGroupDescriptor {
                label: Some("midas-fx-bg"),
                layout: &self.bgl,
                entries: &[
                    wgpu::BindGroupEntry {
                        binding: 0,
                        resource: wgpu::BindingResource::TextureView(input_view),
                    },
                    wgpu::BindGroupEntry {
                        binding: 1,
                        resource: wgpu::BindingResource::Sampler(&self.sampler),
                    },
                    wgpu::BindGroupEntry {
                        binding: 2,
                        resource: ubuf.as_entire_binding(),
                    },
                ],
            });

            {
                let mut rpass = encoder.begin_render_pass(&wgpu::RenderPassDescriptor {
                    label: Some("midas-fx-pass"),
                    color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                        view: output_view,
                        depth_slice: None,
                        resolve_target: None,
                        ops: wgpu::Operations {
                            load: wgpu::LoadOp::Clear(wgpu::Color::TRANSPARENT),
                            store: wgpu::StoreOp::Store,
                        },
                    })],
                    depth_stencil_attachment: None,
                    occlusion_query_set: None,
                    timestamp_writes: None,
                    multiview_mask: None,
                });
                rpass.set_pipeline(pipeline);
                rpass.set_bind_group(0, &bg, &[]);
                rpass.draw(0..3, 0..1);
            }
            last_is_ping = output_is_ping;
        }

        queue.submit(Some(encoder.finish()));
        Some(if last_is_ping { ping } else { pong })
    }
}

#[cfg(feature = "wgpu-core")]
fn build_fx_pipeline(
    device: &wgpu::Device,
    label: &str,
    wgsl: &str,
    layout: &wgpu::PipelineLayout,
    format: wgpu::TextureFormat,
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
            buffers: &[],
            compilation_options: wgpu::PipelineCompilationOptions::default(),
        },
        fragment: Some(wgpu::FragmentState {
            module: &shader,
            entry_point: Some("fs_main"),
            targets: &[Some(wgpu::ColorTargetState {
                format,
                blend: None,
                write_mask: wgpu::ColorWrites::ALL,
            })],
            compilation_options: wgpu::PipelineCompilationOptions::default(),
        }),
        primitive: wgpu::PrimitiveState::default(),
        depth_stencil: None,
        multisample: wgpu::MultisampleState::default(),
        multiview_mask: None,
        cache: None,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plans_separable_blur_passes() {
        assert!(plan_gaussian_blur(0.0).is_empty());
        assert_eq!(
            plan_gaussian_blur(8.0),
            vec![EffectPass::BlurH { radius: 8.0 }, EffectPass::BlurV { radius: 8.0 }]
        );
    }

    #[cfg(feature = "wgpu-native")]
    #[test]
    fn compiles_all_14_builtin_shaders_in_wgpu() {
        let Ok(ctx) = crate::wgpu_renderer::WgpuContext::new_headless() else {
            eprintln!("skipping wgpu shader compile test: no GPU adapter available");
            return;
        };
        for spec in &crate::live_shaders::BUILTIN_SHADERS {
            compile_builtin_shader_pipeline(&ctx.device, wgpu::TextureFormat::Rgba8Unorm, spec.id)
                .unwrap_or_else(|e| panic!("shader {} failed to compile: {e}", spec.id));
        }
    }

    #[cfg(feature = "wgpu-native")]
    #[test]
    fn executes_ping_pong_blur_and_grade_headless() {
        let Ok(ctx) = crate::wgpu_renderer::WgpuContext::new_headless() else {
            eprintln!("skipping wgpu ping-pong test: no GPU adapter available");
            return;
        };

        let w = 16u32;
        let h = 16u32;
        let mut src_rgba = vec![0u8; (w * h * 4) as usize];
        // Bright white pixel at center (8, 8).
        let c = ((8 * w + 8) * 4) as usize;
        src_rgba[c..c + 4].copy_from_slice(&[255, 255, 255, 255]);

        let src_tex = ctx.device.create_texture(&wgpu::TextureDescriptor {
            label: Some("midas-fx-src"),
            size: wgpu::Extent3d { width: w, height: h, depth_or_array_layers: 1 },
            mip_level_count: 1,
            sample_count: 1,
            dimension: wgpu::TextureDimension::D2,
            format: wgpu::TextureFormat::Rgba8Unorm,
            usage: wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_DST,
            view_formats: &[],
        });
        ctx.queue.write_texture(
            wgpu::TexelCopyTextureInfo {
                texture: &src_tex,
                mip_level: 0,
                origin: wgpu::Origin3d::ZERO,
                aspect: wgpu::TextureAspect::All,
            },
            &src_rgba,
            wgpu::TexelCopyBufferLayout {
                offset: 0,
                bytes_per_row: Some(w * 4),
                rows_per_image: Some(h),
            },
            wgpu::Extent3d { width: w, height: h, depth_or_array_layers: 1 },
        );
        let src_view = src_tex.create_view(&wgpu::TextureViewDescriptor::default());

        let fx = GpuEffectsGraph::new(&ctx.device, wgpu::TextureFormat::Rgba8Unorm);
        let mut passes = plan_gaussian_blur(2.0);
        passes.push(EffectPass::ColorGrade {
            exposure: 0.0,
            contrast: 1.0,
            saturation: 1.0,
            opacity: 1.0,
        });

        let out_tex = fx
            .execute(&ctx.device, &ctx.queue, &src_view, w, h, &passes)
            .expect("expected output texture");

        let align = wgpu::COPY_BYTES_PER_ROW_ALIGNMENT;
        let padded_row = (w * 4).div_ceil(align) * align;
        let readback = ctx.device.create_buffer(&wgpu::BufferDescriptor {
            label: Some("midas-fx-readback"),
            size: (padded_row * h) as u64,
            usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ,
            mapped_at_creation: false,
        });
        let mut enc = ctx.device.create_command_encoder(&wgpu::CommandEncoderDescriptor::default());
        enc.copy_texture_to_buffer(
            wgpu::TexelCopyTextureInfo {
                texture: &out_tex,
                mip_level: 0,
                origin: wgpu::Origin3d::ZERO,
                aspect: wgpu::TextureAspect::All,
            },
            wgpu::TexelCopyBufferInfo {
                buffer: &readback,
                layout: wgpu::TexelCopyBufferLayout {
                    offset: 0,
                    bytes_per_row: Some(padded_row),
                    rows_per_image: Some(h),
                },
            },
            wgpu::Extent3d { width: w, height: h, depth_or_array_layers: 1 },
        );
        ctx.queue.submit(Some(enc.finish()));

        let slice = readback.slice(..);
        let (tx, rx) = std::sync::mpsc::channel();
        slice.map_async(wgpu::MapMode::Read, move |res| {
            let _ = tx.send(res);
        });
        ctx.device.poll(wgpu::PollType::wait_indefinitely()).unwrap();
        rx.recv().unwrap().unwrap();
        let data = slice.get_mapped_range().unwrap();

        let alpha_at = |x: usize, y: usize| data[y * padded_row as usize + x * 4 + 3];
        let center_a = alpha_at(8, 8);
        let neighbor_a = alpha_at(9, 8);
        assert!(center_a > 0 && center_a < 255, "expected blurred center alpha, got {center_a}");
        assert!(neighbor_a > 0, "expected energy spread to neighbor, got {neighbor_a}");
        drop(data);
        readback.unmap();
    }
}
