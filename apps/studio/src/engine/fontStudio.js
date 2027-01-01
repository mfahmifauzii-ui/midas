// Font Studio vibe search & pairing helpers (mirrors Bleed's `pkg/fonts/vibe.blood`).
// Searches catalog fonts by "feeling" keywords and detects pairing clashes.

export const FONT_CATALOG_SEED = [
    { family: 'Inter', category: 'sans', vibes: ['clean', 'neutral', 'ui', 'modern', 'minimal', 'product'], overused: true },
    { family: 'Plus Jakarta Sans', category: 'sans', vibes: ['warm', 'friendly', 'modern', 'saas', 'clean'], overused: false },
    { family: 'Space Grotesk', category: 'sans', vibes: ['tech', 'geometric', 'editorial', 'sharp', 'futuristic'], overused: false },
    { family: 'Instrument Serif', category: 'serif', vibes: ['editorial', 'elegant', 'warm', 'classic', 'luxury', 'story'], overused: false },
    { family: 'Fraunces', category: 'serif', vibes: ['playful', 'warm', 'expressive', 'retro', 'soft'], overused: false },
    { family: 'Playfair Display', category: 'serif', vibes: ['luxury', 'fashion', 'classic', 'high-contrast', 'elegant'], overused: true },
    { family: 'JetBrains Mono', category: 'mono', vibes: ['code', 'technical', 'crisp', 'dev', 'terminal'], overused: false },
    { family: 'IBM Plex Mono', category: 'mono', vibes: ['editorial', 'technical', 'calm', 'precise', 'dev'], overused: false },
    { family: 'Syne', category: 'display', vibes: ['bold', 'experimental', 'poster', 'art', 'loud'], overused: false },
    { family: 'DM Sans', category: 'sans', vibes: ['clean', 'calm', 'friendly', 'modern', 'minimal'], overused: false },
];

/**
 * Searches fonts by natural-language vibe query (e.g. "warm editorial").
 * @param {string} query
 * @param {{ hideOverused?: boolean, catalog?: typeof FONT_CATALOG_SEED }} [opts]
 */
export function searchFontsByVibe(query, { hideOverused = false, catalog = FONT_CATALOG_SEED } = {}) {
    const terms = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
    return catalog
        .filter(f => !(hideOverused && f.overused))
        .map(f => {
            if (!terms.length) return { ...f, score: 1 };
            let score = 0;
            for (const t of terms) {
                if (f.family.toLowerCase().includes(t)) score += 3;
                if (f.category.includes(t)) score += 2;
                if (f.vibes.some(v => v.includes(t))) score += 2;
            }
            return { ...f, score };
        })
        .filter(f => f.score > 0)
        .sort((a, b) => b.score - a.score || a.family.localeCompare(b.family));
}

/** Suggests contrastive pairings for a heading font (avoids two competing display/serif fonts). */
export function suggestPairings(headingFamily, catalog = FONT_CATALOG_SEED) {
    const head = catalog.find(f => f.family.toLowerCase() === String(headingFamily || '').toLowerCase());
    if (!head) return catalog.filter(f => f.category === 'sans').slice(0, 3);
    const wanted = head.category === 'serif' || head.category === 'display' ? ['sans', 'mono'] : ['serif', 'mono'];
    return catalog
        .filter(f => f.family !== head.family && wanted.includes(f.category))
        .sort((a, b) => {
            const ov = b.vibes.filter(v => head.vibes.includes(v)).length - a.vibes.filter(v => head.vibes.includes(v)).length;
            return ov || a.family.localeCompare(b.family);
        })
        .slice(0, 4);
}
