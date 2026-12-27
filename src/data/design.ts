import propertyShieldMark from '../assets/design/property-shield-mark.png';
import propertyShieldLogoLong from '../assets/design/ps-logo-long.png';
import propertyShieldLogoVideo from '../assets/videos/ps-logo-white.mp4';
import afrLogo from '../assets/design/afr-logo.svg';

// Each design system is one case study: a card on the Design index and its own detail page.
// A detail page is a list of sections; each section is one of the block types below, so a new
// case study can mix and match them without new page code.

export interface Swatch {
    name: string;
    /** One color, or a light/dark pair for tokens that change with the color mode. */
    value: string | { light: string; dark: string };
}

export interface TypeStyle {
    name: string;
    size: number;
    weight?: number;
    italic?: boolean;
}

/** A small composed sample of a brand, drawn with the brand's own colors and fonts. */
export interface Specimen {
    eyebrow: string;
    /** The headline in three parts; the middle part is the emphasized phrase. */
    headline: [string, string, string];
    lede: string;
    pills: string[];
    button: string;
    colors: { background: string; surface: string; text: string; textSoft: string; label: string; accent: string; onAccent: string; line: string };
    fonts: { display: string; body: string };
}

export interface ScaleStep {
    name: string;
    px: number;
}

export type DesignBlock =
    | { type: 'text'; paragraphs: string[] }
    | { type: 'swatches'; swatches: Swatch[]; note?: string }
    | { type: 'typeScale'; fontFamily: string; sample: string; styles: TypeStyle[]; note?: string }
    | { type: 'spacing'; steps: ScaleStep[]; note?: string }
    | { type: 'radius'; steps: ScaleStep[]; note?: string }
    | { type: 'gradient'; label: string; swatches: Swatch[]; note?: string }
    | { type: 'list'; items: { title: string; description: string }[] }
    | { type: 'tags'; tags: string[]; note?: string }
    | { type: 'specimen'; specimen: Specimen; note?: string }
    | { type: 'logos'; logos: LogoVariant[]; note?: string }
    | { type: 'video'; src: string; label: string; background?: string; note?: string };

/** One version of a logo, shown on its own tile. */
export interface LogoVariant {
    image: string;
    alt: string;
    label: string;
    /** Tile background. Defaults to white. */
    background?: string;
    /** Logo size on the tile: 'tall' marks are sized by height, 'wide' wordmarks by width. */
    shape: 'tall' | 'wide';
}

export interface DesignSection {
    heading: string;
    blocks: DesignBlock[];
}

export interface DesignCaseStudy {
    slug: string;
    title: string;
    /** Short line under the title: company, year, role. */
    meta: string;
    summary: string;
    tags: string[];
    /** The system's own accent color, used for specimen visuals like the spacing bars. */
    accent: string;
    cover: {
        image: string;
        alt: string;
        /** Tile background behind the logo. */
        background: string;
        /** Logo size relative to the default (1). Lower it for logos that read better small. */
        logoScale?: number;
        /** A different, wider logo for the banner at the top of the case study page. */
        banner?: { image: string; alt: string };
    };
    sections: DesignSection[];
}

// Draft copy, written from the ps-dashboard-client-v3 repo (packages/theme, apps/storybook).
// Edit freely — especially the overview and anything about your role.
export const DESIGN_CASE_STUDIES: DesignCaseStudy[] = [
    {
        slug: 'property-shield',
        title: 'Property Shield',
        meta: 'Design system · Storybook · Brand',
        summary:
            'A comprehensive brand language, design system, and component library for driving rapid, agentic frontend development at scale.',
        tags: [],
        accent: '#2878d2',
        cover: {
            image: propertyShieldMark,
            alt: 'Property Shield shield-and-tree logo',
            background: '#ffffff',
            banner: { image: propertyShieldLogoLong, alt: 'Property Shield logo' },
        },
        sections: [
            {
                heading: 'Overview',
                blocks: [
                    {
                        type: 'text',
                        paragraphs: [
                            'The design system initially emerged out of necessity; a growing wave of agentic code needs strong guardrails to properly enforce taste and consistency. The main priority was to build a comprehensive component library that could be used to build consistent, high-quality interfaces.',
                            'Our primary branding assets had been defined well before the component library, so we had a strong foundation to build upon. We branched MUI for all of our components and utilities, and chose Lucide over the native MUI icons.',
                        ],
                    },
                ],
            },
            {
                heading: 'Brand',
                blocks: [
                    {
                        type: 'logos',
                        logos: [
                            { image: propertyShieldMark, alt: 'Property Shield shield-and-tree mark', label: 'Mark', shape: 'tall' },
                            { image: propertyShieldLogoLong, alt: 'Property Shield logo with wordmark', label: 'Full logo', shape: 'wide' },
                        ],
                    },
                    {
                        type: 'video',
                        src: propertyShieldLogoVideo,
                        label: 'Logo animation',
                        background: '#ffffff',
                    },
                    {
                        type: 'swatches',
                        swatches: [
                            { name: 'Gold', value: '#eabd23' },
                            { name: 'Blue', value: '#2878d2' },
                        ],
                    },
                ],
            },
            {
                heading: 'Color',
                blocks: [
                    {
                        type: 'swatches',
                        note: 'Primary flips by mode — blue in light, gold in dark. Each swatch shows light | dark.',
                        swatches: [
                            { name: 'primary.main', value: { light: '#2878d2', dark: '#eabd23' } },
                            { name: 'primary.light', value: { light: '#CFE3FA', dark: '#fbf2d3' } },
                            { name: 'primary.dark', value: { light: '#2060a8', dark: '#bb971c' } },
                            { name: 'background.paper', value: { light: '#ffffff', dark: '#272B2F' } },
                            { name: 'text.secondary', value: { light: '#666666', dark: '#a3a3a3' } },
                        ],
                    },
                    {
                        type: 'swatches',
                        note: 'Status colors are the same in both modes.',
                        swatches: [
                            { name: 'success', value: '#22c55e' },
                            { name: 'warning', value: '#ffa726' },
                            { name: 'error', value: '#ff2100' },
                        ],
                    },
                ],
            },
            {
                heading: 'Typography',
                blocks: [
                    {
                        type: 'typeScale',
                        fontFamily: "'Titillium Web', sans-serif",
                        sample: 'Fight fraud with confidence',
                        note: 'Titillium Web throughout. Headings at 500, body copy at a light 300.',
                        styles: [
                            { name: 'h1', size: 40, weight: 500 },
                            { name: 'h2', size: 32, weight: 500 },
                            { name: 'h3', size: 24, weight: 500 },
                            { name: 'h4', size: 20, weight: 500 },
                            { name: 'body1', size: 16, weight: 300 },
                            { name: 'body2', size: 14, weight: 300 },
                            { name: 'subtitle1', size: 12 },
                        ],
                    },
                ],
            },
        ],
    },
    {
        slug: 'atlanta-founder-residency',
        title: 'Atlanta Founder Residency',
        meta: 'Brand · Community',
        summary:
            'The visual identity for the Atlanta Founder Residency brand.',
        tags: ['Brand identity', 'Editorial', 'Dark only', 'Typography'],
        accent: '#d7c3a0',
        cover: {
            image: afrLogo,
            alt: 'Atlanta Founder Residency logo',
            background: '#000000',
            logoScale: 0.55,
        },
        sections: [
            {
                heading: 'Overview',
                blocks: [
                    {
                        type: 'text',
                        paragraphs: [
                            'I wanted to create a brand that communicated exclusivity, purpose, and impact. It was built on an editorial look with a near-black canvas, an elegant high-contrast serif, a geometric sans, and a single champagne gold accent.',
                        ],
                    },
                ],
            },
            {
                heading: 'Color',
                blocks: [
                    {
                        type: 'swatches',
                        note: 'Surfaces step up from pure black in small, warm increments.',
                        swatches: [
                            { name: 'bg', value: '#000000' },
                            { name: 'surface', value: '#0f0f0f' },
                            { name: 'surface-2', value: '#212121' },
                            { name: 'surface-3', value: '#292826' },
                            { name: 'surface-4', value: '#393834' },
                        ],
                    },
                    {
                        type: 'swatches',
                        note: 'Text is warm and never pure white. Every step passes contrast on black.',
                        swatches: [
                            { name: 'text', value: '#f2f1ec' },
                            { name: 'text-soft', value: '#dad7d2' },
                            { name: 'text-2', value: '#c9c5bd' },
                            { name: 'text-3', value: '#aaa6a0' },
                            { name: 'text-4', value: '#8f8a84' },
                        ],
                    },
                    {
                        type: 'swatches',
                        note: 'One flat champagne gold, with no gradients or metallic effects, and warm hairlines.',
                        swatches: [
                            { name: 'gold', value: '#d7c3a0' },
                            { name: 'on-gold', value: '#0f0f0f' },
                            { name: 'line', value: '#6b6766' },
                            { name: 'line-table', value: '#424242' },
                            { name: 'line-soft', value: '#31312f' },
                        ],
                    },
                ],
            },
            {
                heading: 'Typography',
                blocks: [
                    {
                        type: 'typeScale',
                        fontFamily: "'Cormorant Garamond', Garamond, Georgia, serif",
                        sample: 'Build boldly',
                        note: 'Cormorant Garamond at 500 for headlines, numerals and quotes, with its old-style figures. Display sizes are shown at half their full-width size.',
                        styles: [
                            { name: 'hero', size: 64, weight: 500 },
                            { name: 'h2', size: 38, weight: 500 },
                            { name: 'quote', size: 24, weight: 500, italic: true },
                            { name: 'roman', size: 20, weight: 500, italic: true },
                        ],
                    },
                    {
                        type: 'typeScale',
                        fontFamily: "'Jost', 'Futura', system-ui, sans-serif",
                        sample: 'Everything functional',
                        note: 'Jost for ledes, body copy, labels and UI.',
                        styles: [
                            { name: 'lede', size: 28, weight: 300 },
                            { name: 'strong', size: 24, weight: 500 },
                            { name: 'body', size: 18 },
                            { name: 'small', size: 16 },
                            { name: 'caption', size: 14 },
                            { name: 'label', size: 13, weight: 500 },
                        ],
                    },
                ],
            },
        ],
    },
];
