import { RefObject, useEffect, useRef } from "react";
import { getSprayEmitters, onSprayEmitterAdded } from "./sprayEmitters";
import { useTheme } from "@mui/material/styles";

// Mostly symbols, with some letters and digits mixed in.
const GLYPHS = '#$%&*+=-~^:;!?/\\|<>[]{}()@#%*+=/\\<>~:;ABCDEFGHJKLMNPRSTUVWXYZ0123456789';

// Tuning, in pixels and seconds. The physics are modeled on the particle trail at nooks.ai:
// particles spawn along the path the cursor travels (more movement = more particles), get
// pushed backwards along the direction of travel, then slow down, drift and fade out.
// Every few particles, a small burst of "sparks" sprays out in all directions.
const SETTINGS = {
    spawnPerPixel: 0.18,  // particles per pixel the cursor moves
    maxSpawnPerFrame: 40,
    maxParticles: 900,
    wake: 0.25,           // share of the cursor's speed that pushes particles backwards
    maxCursorSpeed: 3000, // px/s; caps the wake on very fast flicks
    jitter: 100,          // px/s of random sideways velocity
    spread: 16,           // px of random offset from the cursor's path
    lift: -30,            // px/s of upward drift
    gravity: 120,         // px/s² pulling particles down
    drag: 0.96,           // velocity kept per 60fps frame (±dragSpread)
    dragSpread: 0.02,
    lifeMin: 0.5,         // seconds
    lifeMax: 1.25,
    sparkEvery: 5,        // a spark burst after every N trail particles
    sparkBurst: 12,
    sparkSpeed: 270,      // px/s
    sparkLifeMin: 0.35,
    sparkLifeMax: 0.75,
    fontSizeMin: 11,      // px
    fontSizeMax: 17,
    gridSize: 12,         // px; particles snap to a grid like characters on a terminal
    glyphChangeRate: 6,   // times per second a particle swaps to a new character
    accentChance: 1,    // share of characters drawn in the accent color (0 to 1)
    excludePadding: 24,   // px of clear space kept around the excluded content
};

// Always-on sprays from emitter elements, like the left border of each quote (see
// sprayEmitters.ts). They spray out to the left as if the cursor were hovering just left of the
// element's edge and moving a little.
const EMITTER_SETTINGS = {
    perSecond: 28,        // particles per second from each emitter
    speedMin: 70,         // px/s, outward to the left
    speedMax: 240,
    spreadAngle: 1.1,     // radians either side of straight left
    heightShare: 0.5,     // share of the element's height the spray comes from, centered
    sparkEvery: 9,        // a spark burst after every N particles
    // px of clear space between the element's edge and the spray: the same space the cursor
    // spray keeps from the content
    gap: SETTINGS.excludePadding,
    glyphs: '"',          // the characters the quote spray uses
    // the quote spray is fainter than the cursor's (0 to 1), by color mode
    opacity: { light: 0.9, dark: 0.35 },
};

const FONT_FAMILY = "'VT323', 'IBM Plex Mono', ui-monospace, Menlo, monospace";

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    drag: number;
    size: number;
    glyph: string;
    /** The characters this particle picks from as it flickers. */
    glyphs: string;
    isAccent: boolean;
    /** Emitter particles only draw to the left of this x (their element's left edge). */
    clipRight?: number;
}

const randomGlyph = (glyphs = GLYPHS) => glyphs[Math.floor(Math.random() * glyphs.length)];
const randomBetween = (min: number, max: number) => min + Math.random() * (max - min);

interface Rect {
    left: number;
    top: number;
    right: number;
    bottom: number;
}

// The area covered by an element and its direct children (children can overflow a fixed-height
// parent), grown by the padding.
const measureExcludedArea = (element: HTMLElement | null, padding: number): Rect | null => {
    if (!element) return null;
    const rects = [element, ...Array.from(element.children)].map((el) => el.getBoundingClientRect());
    return {
        left: Math.min(...rects.map((r) => r.left)) - padding,
        top: Math.min(...rects.map((r) => r.top)) - padding,
        right: Math.max(...rects.map((r) => r.right)) + padding,
        bottom: Math.max(...rects.map((r) => r.bottom)) + padding,
    };
};

const isInside = (rect: Rect | null, x: number, y: number) =>
    !!rect && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;

// The part of an element that's actually on screen: inside the viewport and inside every
// ancestor that clips its content (like the scrolling content area).
const visibleRect = (element: HTMLElement): Rect | null => {
    const r = element.getBoundingClientRect();
    let rect: Rect = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
        const style = getComputedStyle(parent);
        if (style.overflowX === 'visible' && style.overflowY === 'visible') continue;
        const p = parent.getBoundingClientRect();
        rect = { left: Math.max(rect.left, p.left), top: Math.max(rect.top, p.top), right: Math.min(rect.right, p.right), bottom: Math.min(rect.bottom, p.bottom) };
    }
    rect = { left: rect.left, top: Math.max(rect.top, 0), right: rect.right, bottom: Math.min(rect.bottom, window.innerHeight) };
    return rect.bottom > rect.top ? rect : null;
};

interface CursorSprayProps {
    color: string;
    /** Randomly used for some of the characters; see SETTINGS.accentChance. */
    accentColor: string;
    /** Content the characters must never appear over. They only show in the space around it. */
    excludeRef?: RefObject<HTMLElement | null>;
}

/**
 * A full-screen layer that sprays terminal characters out from the mouse as it moves.
 * It only runs for mouse pointers and is turned off for people who prefer reduced motion.
 */
const CursorSpray = ({ color, accentColor, excludeRef }: CursorSprayProps) => {
    
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const mode = useTheme().palette.mode;
    const colorsRef = useRef({ color, accentColor, mode });
    colorsRef.current = { color, accentColor, mode };

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!canvas || !ctx) return;

        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
        const particles: Particle[] = [];
        let pointer: { x: number; y: number } | null = null;
        let anchor: { x: number; y: number } | null = null;
        let pending = 0;
        let emitted = 0;
        let frame = 0;
        let lastTime = 0;
        let excluded: Rect | null = null;
        let emitterPending = 0;
        let emitterEmitted = 0;
        // Touch screens have no hovering cursor to imitate, and little margin to spray into
        const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');

        const resize = () => {
            const dpr = window.devicePixelRatio || 1;
            canvas.width = window.innerWidth * dpr;
            canvas.height = window.innerHeight * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };

        const addParticle = (p: Omit<Particle, 'drag' | 'size' | 'glyph' | 'glyphs' | 'isAccent' | 'maxLife' | 'clipRight'>, clipRight?: number) => {
            // Particles from an emitter (the quote spray) use its own characters
            const glyphs = clipRight === undefined ? GLYPHS : EMITTER_SETTINGS.glyphs;
            if (particles.length >= SETTINGS.maxParticles) particles.shift();
            particles.push({
                ...p,
                maxLife: p.life,
                drag: SETTINGS.drag + (Math.random() - 0.5) * 2 * SETTINGS.dragSpread,
                size: randomBetween(SETTINGS.fontSizeMin, SETTINGS.fontSizeMax),
                glyph: randomGlyph(glyphs),
                glyphs,
                isAccent: Math.random() < SETTINGS.accentChance,
                clipRight,
            });
        };

        const sparks = (x: number, y: number, clipRight?: number) => {
            for (let i = 0; i < SETTINGS.sparkBurst; i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = SETTINGS.sparkSpeed * (0.4 + Math.random());
                addParticle({
                    x, y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed + SETTINGS.lift,
                    life: randomBetween(SETTINGS.sparkLifeMin, SETTINGS.sparkLifeMax),
                }, clipRight);
            }
        };

        // Each visible emitter sprays from the middle of its left edge, out to the left.
        const emitFromEmitters = (dt: number) => {
            const emitters = getSprayEmitters();
            if (!emitters.size || reducedMotion.matches || !canHover.matches) return false;
            let anyVisible = false;
            emitterPending += EMITTER_SETTINGS.perSecond * dt;
            const count = Math.floor(emitterPending);
            emitterPending -= count;
            emitters.forEach((element) => {
                const visible = visibleRect(element);
                const box = element.getBoundingClientRect();
                // The spray starts, and stays, a small gap away from the element
                const edge = box.left - EMITTER_SETTINGS.gap;
                const middle = box.top + box.height / 2;
                const half = (box.height * EMITTER_SETTINGS.heightShare) / 2;
                // Only spray while the middle of the edge is on screen
                if (!visible || middle < visible.top || middle > visible.bottom) return;
                anyVisible = true;
                for (let i = 0; i < count; i++) {
                    const angle = Math.PI + (Math.random() * 2 - 1) * EMITTER_SETTINGS.spreadAngle;
                    const speed = randomBetween(EMITTER_SETTINGS.speedMin, EMITTER_SETTINGS.speedMax);
                    const x = edge - 2;
                    const y = middle + (Math.random() * 2 - 1) * half;
                    addParticle({
                        x, y,
                        vx: Math.cos(angle) * speed,
                        vy: Math.sin(angle) * speed + SETTINGS.lift,
                        life: randomBetween(SETTINGS.lifeMin, SETTINGS.lifeMax),
                    }, edge);
                    if (++emitterEmitted % EMITTER_SETTINGS.sparkEvery === 0) sparks(x, y, edge);
                }
            });
            return anyVisible;
        };

        // Spawn particles along the path from the last cursor position to the current one.
        const emit = (dt: number) => {
            if (!pointer || !anchor) return;
            const dx = pointer.x - anchor.x;
            const dy = pointer.y - anchor.y;
            const distance = Math.hypot(dx, dy);
            if (!distance) return;

            pending += distance * SETTINGS.spawnPerPixel;
            const count = Math.min(Math.floor(pending), SETTINGS.maxSpawnPerFrame);
            if (count < 1) return;
            pending = Math.min(pending - count, 1);

            const speed = Math.min(distance / dt, SETTINGS.maxCursorSpeed);
            const dirX = dx / distance;
            const dirY = dy / distance;

            for (let i = 0; i < count; i++) {
                const t = (i + 1) / count;
                const x = anchor.x + dx * t + (Math.random() - 0.5) * SETTINGS.spread;
                const y = anchor.y + dy * t + (Math.random() - 0.5) * SETTINGS.spread;
                // Nothing spawns over the content, only in the margins around it.
                if (isInside(excluded, x, y)) continue;
                addParticle({
                    x, y,
                    vx: -dirX * speed * SETTINGS.wake + (Math.random() - 0.5) * SETTINGS.jitter,
                    vy: -dirY * speed * SETTINGS.wake + (Math.random() - 0.5) * SETTINGS.jitter + SETTINGS.lift,
                    life: randomBetween(SETTINGS.lifeMin, SETTINGS.lifeMax),
                });
                if (++emitted % SETTINGS.sparkEvery === 0) sparks(x, y);
            }
            anchor = { ...pointer };
        };

        const tick = (time: number) => {
            const dt = Math.min(lastTime ? (time - lastTime) / 1000 : 1 / 60, 1 / 30);
            lastTime = time;

            // Measured every frame, so it follows layout changes like switching pages or scrolling.
            excluded = measureExcludedArea(excludeRef?.current ?? null, SETTINGS.excludePadding);

            emit(dt);
            const emittersActive = emitFromEmitters(dt);

            ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

            // Cut the content area out of the canvas, so characters that drift toward it vanish
            // at its edge instead of drawing over it.
            ctx.save();
            if (excluded) {
                ctx.beginPath();
                ctx.rect(0, 0, window.innerWidth, window.innerHeight);
                ctx.rect(excluded.left, excluded.top, excluded.right - excluded.left, excluded.bottom - excluded.top);
                ctx.clip('evenodd');
            }
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            const grid = SETTINGS.gridSize;
            const emitterParticles: Particle[] = [];
            for (let i = particles.length - 1; i >= 0; i--) {
                const p = particles[i];
                p.life -= dt;
                if (p.life <= 0) {
                    particles.splice(i, 1);
                    continue;
                }
                const keep = Math.pow(p.drag, dt * 60);
                p.vy += SETTINGS.gravity * dt;
                p.vx *= keep;
                p.vy *= keep;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                if (Math.random() < SETTINGS.glyphChangeRate * dt) p.glyph = randomGlyph(p.glyphs);
                // Emitter particles are drawn in their own pass below, with their own clipping
                if (p.clipRight !== undefined) {
                    emitterParticles.push(p);
                    continue;
                }

                ctx.fillStyle = p.isAccent ? colorsRef.current.accentColor : colorsRef.current.color;
                ctx.globalAlpha = p.life / p.maxLife;
                ctx.font = `${Math.round(p.size)}px ${FONT_FAMILY}`;
                ctx.fillText(p.glyph, Math.round(p.x / grid) * grid, Math.round(p.y / grid) * grid);
            }
            ctx.globalAlpha = 1;
            ctx.restore();

            // Emitter particles show anywhere left of their element's edge (even right next to
            // the content), but never over the element.
            for (const p of emitterParticles) {
                ctx.save();
                ctx.beginPath();
                ctx.rect(0, 0, p.clipRight!, window.innerHeight);
                ctx.clip();
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = p.isAccent ? colorsRef.current.accentColor : colorsRef.current.color;
                ctx.globalAlpha = (p.life / p.maxLife) * EMITTER_SETTINGS.opacity[colorsRef.current.mode];
                ctx.font = `${Math.round(p.size)}px ${FONT_FAMILY}`;
                // Snap to a grid that starts at the edge, so whole characters line up beside it
                const firstColumn = p.clipRight! - grid / 2;
                const x = firstColumn - Math.max(0, Math.round((firstColumn - p.x) / grid)) * grid;
                ctx.fillText(p.glyph, x, Math.round(p.y / grid) * grid);
                ctx.restore();
            }

            // Stop the loop once everything has faded and the cursor is still.
            const cursorMoving = pointer && anchor && (pointer.x !== anchor.x || pointer.y !== anchor.y);
            if (particles.length || cursorMoving || emittersActive) {
                frame = requestAnimationFrame(tick);
            } else {
                frame = 0;
                lastTime = 0;
            }
        };

        const handlePointerMove = (event: PointerEvent) => {
            if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
            pointer = { x: event.clientX, y: event.clientY };
            if (!anchor) anchor = { ...pointer };
            if (!frame) frame = requestAnimationFrame(tick);
        };

        // Don't draw a streak from wherever the cursor left to wherever it comes back.
        const handlePointerLeave = () => {
            pointer = null;
            anchor = null;
            pending = 0;
        };

        const start = () => {
            if (!frame) frame = requestAnimationFrame(tick);
        };
        // Start (or restart) the loop when a quote appears, and check back now and then in case
        // one scrolls into view while nothing else is animating
        const stopListening = onSprayEmitterAdded(start);
        const recheck = window.setInterval(() => {
            if (getSprayEmitters().size) start();
        }, 500);

        resize();
        if (getSprayEmitters().size) start();
        window.addEventListener('resize', resize);
        window.addEventListener('pointermove', handlePointerMove, { passive: true });
        document.documentElement.addEventListener('pointerleave', handlePointerLeave);

        return () => {
            cancelAnimationFrame(frame);
            stopListening();
            window.clearInterval(recheck);
            window.removeEventListener('resize', resize);
            window.removeEventListener('pointermove', handlePointerMove);
            document.documentElement.removeEventListener('pointerleave', handlePointerLeave);
        };
    }, [excludeRef]);

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            style={{
                position: 'fixed',
                inset: 0,
                width: '100vw',
                height: '100vh',
                pointerEvents: 'none',
                zIndex: 9999,
            }}
        />
    );
};

export default CursorSpray;
