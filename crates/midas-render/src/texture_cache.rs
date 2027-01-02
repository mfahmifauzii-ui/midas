//! LRU image texture cache with VRAM byte budgeting for `midas-render` (Tahap 2).
//! The core eviction policy (`LruTextureTracker`) is pure Rust so it runs identically
//! on native tests and WASM. `GpuTextureCache` (behind `wgpu-core`) pairs it with real
//! `wgpu::Texture` allocations and bind groups.

use std::collections::HashMap;

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct TextureCacheStats {
    pub entry_count: usize,
    pub used_bytes: usize,
    pub budget_bytes: usize,
    pub evictions: usize,
    pub hits: usize,
    pub misses: usize,
}

#[derive(Debug, Clone)]
struct EntryMeta {
    bytes: usize,
    width: u32,
    height: u32,
    last_used_frame: u64,
}

/// Pure-Rust LRU tracker keyed by content hash / asset key.
pub struct LruTextureTracker {
    budget_bytes: usize,
    used_bytes: usize,
    frame: u64,
    entries: HashMap<String, EntryMeta>,
    evictions: usize,
    hits: usize,
    misses: usize,
}

impl LruTextureTracker {
    pub fn new(budget_bytes: usize) -> Self {
        Self {
            budget_bytes,
            used_bytes: 0,
            frame: 0,
            entries: HashMap::new(),
            evictions: 0,
            hits: 0,
            misses: 0,
        }
    }

    pub fn next_frame(&mut self) {
        self.frame = self.frame.wrapping_add(1);
    }

    pub fn touch(&mut self, key: &str) -> bool {
        if let Some(meta) = self.entries.get_mut(key) {
            meta.last_used_frame = self.frame;
            self.hits += 1;
            true
        } else {
            self.misses += 1;
            false
        }
    }

    /// Inserts or replaces `key`, returning the list of keys evicted to stay within `budget_bytes`.
    pub fn insert(&mut self, key: String, width: u32, height: u32, bytes: usize) -> Vec<String> {
        if let Some(old) = self.entries.remove(&key) {
            self.used_bytes = self.used_bytes.saturating_sub(old.bytes);
        }
        self.used_bytes = self.used_bytes.saturating_add(bytes);
        self.entries.insert(
            key.clone(),
            EntryMeta { bytes, width, height, last_used_frame: self.frame },
        );
        self.evict_over_budget(Some(&key))
    }

    fn evict_over_budget(&mut self, protect: Option<&str>) -> Vec<String> {
        let mut evicted = Vec::new();
        while self.used_bytes > self.budget_bytes && self.entries.len() > 1 {
            let candidate = self
                .entries
                .iter()
                .filter(|(k, _)| protect != Some(k.as_str()))
                .min_by_key(|(_, meta)| meta.last_used_frame)
                .map(|(k, _)| k.clone());
            let Some(victim) = candidate else {
                break;
            };
            if let Some(meta) = self.entries.remove(&victim) {
                self.used_bytes = self.used_bytes.saturating_sub(meta.bytes);
                self.evictions += 1;
                evicted.push(victim);
            }
        }
        evicted
    }

    pub fn dims(&self, key: &str) -> Option<(u32, u32)> {
        self.entries.get(key).map(|m| (m.width, m.height))
    }

    pub fn contains(&self, key: &str) -> bool {
        self.entries.contains_key(key)
    }

    pub fn stats(&self) -> TextureCacheStats {
        TextureCacheStats {
            entry_count: self.entries.len(),
            used_bytes: self.used_bytes,
            budget_bytes: self.budget_bytes,
            evictions: self.evictions,
            hits: self.hits,
            misses: self.misses,
        }
    }
}

#[cfg(feature = "wgpu-core")]
pub struct CachedGpuTexture {
    pub texture: wgpu::Texture,
    pub view: wgpu::TextureView,
    pub bind_group: wgpu::BindGroup,
    pub width: u32,
    pub height: u32,
}

#[cfg(feature = "wgpu-core")]
pub struct GpuTextureCache {
    tracker: LruTextureTracker,
    textures: HashMap<String, CachedGpuTexture>,
    sampler: wgpu::Sampler,
}

#[cfg(feature = "wgpu-core")]
impl GpuTextureCache {
    pub fn new(device: &wgpu::Device, budget_bytes: usize) -> Self {
        let sampler = device.create_sampler(&wgpu::SamplerDescriptor {
            label: Some("midas-image-sampler"),
            address_mode_u: wgpu::AddressMode::ClampToEdge,
            address_mode_v: wgpu::AddressMode::ClampToEdge,
            mag_filter: wgpu::FilterMode::Linear,
            min_filter: wgpu::FilterMode::Linear,
            mipmap_filter: wgpu::MipmapFilterMode::Nearest,
            ..Default::default()
        });
        Self {
            tracker: LruTextureTracker::new(budget_bytes),
            textures: HashMap::new(),
            sampler,
        }
    }

    pub fn next_frame(&mut self) {
        self.tracker.next_frame();
    }

    pub fn get_mut(&mut self, key: &str) -> Option<&CachedGpuTexture> {
        if self.tracker.touch(key) {
            self.textures.get(key)
        } else {
            None
        }
    }

    pub fn upload_rgba(
        &mut self,
        device: &wgpu::Device,
        queue: &wgpu::Queue,
        image_bgl: &wgpu::BindGroupLayout,
        key: String,
        width: u32,
        height: u32,
        rgba: &[u8],
    ) -> &CachedGpuTexture {
        let expected = (width as usize) * (height as usize) * 4;
        assert_eq!(rgba.len(), expected, "upload_rgba buffer size mismatch");

        let size = wgpu::Extent3d { width, height, depth_or_array_layers: 1 };
        let texture = device.create_texture(&wgpu::TextureDescriptor {
            label: Some("midas-cached-image"),
            size,
            mip_level_count: 1,
            sample_count: 1,
            dimension: wgpu::TextureDimension::D2,
            format: wgpu::TextureFormat::Rgba8Unorm,
            usage: wgpu::TextureUsages::TEXTURE_BINDING | wgpu::TextureUsages::COPY_DST,
            view_formats: &[],
        });

        queue.write_texture(
            wgpu::TexelCopyTextureInfo {
                texture: &texture,
                mip_level: 0,
                origin: wgpu::Origin3d::ZERO,
                aspect: wgpu::TextureAspect::All,
            },
            rgba,
            wgpu::TexelCopyBufferLayout {
                offset: 0,
                bytes_per_row: Some(width * 4),
                rows_per_image: Some(height),
            },
            size,
        );

        let view = texture.create_view(&wgpu::TextureViewDescriptor::default());
        let bind_group = device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: Some("midas-image-bg"),
            layout: image_bgl,
            entries: &[
                wgpu::BindGroupEntry {
                    binding: 0,
                    resource: wgpu::BindingResource::TextureView(&view),
                },
                wgpu::BindGroupEntry {
                    binding: 1,
                    resource: wgpu::BindingResource::Sampler(&self.sampler),
                },
            ],
        });

        let evicted = self.tracker.insert(key.clone(), width, height, expected);
        for old_key in evicted {
            self.textures.remove(&old_key);
        }

        self.textures.insert(
            key.clone(),
            CachedGpuTexture { texture, view, bind_group, width, height },
        );
        self.textures.get(&key).unwrap()
    }

    pub fn stats(&self) -> TextureCacheStats {
        self.tracker.stats()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn evicts_least_recently_used_under_byte_budget() {
        let mut cache = LruTextureTracker::new(200);
        cache.next_frame();
        assert!(cache.insert("a".into(), 5, 5, 100).is_empty());
        cache.next_frame();
        assert!(cache.insert("b".into(), 5, 5, 100).is_empty());
        // Touch "a" so "b" becomes least recently used.
        cache.next_frame();
        assert!(cache.touch("a"));
        let evicted = cache.insert("c".into(), 5, 5, 100);
        assert_eq!(evicted, vec!["b".to_string()]);
        assert!(cache.contains("a"));
        assert!(!cache.contains("b"));
        assert!(cache.contains("c"));
        let stats = cache.stats();
        assert_eq!(stats.used_bytes, 200);
        assert_eq!(stats.evictions, 1);
        assert_eq!(stats.hits, 1);
    }
}
