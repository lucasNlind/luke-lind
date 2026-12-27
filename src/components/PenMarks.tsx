import { ReactNode, useEffect, useRef, useState } from "react";
import { Box, SxProps, Theme } from "@mui/material";
import signatureSvg from "../assets/signature.svg?raw";

// Hand-drawn orange pen marks that annotate the page, as if someone marked it up while you read.
// Each mark draws itself once, shortly after the page appears (in order, using its own delay),
// and then stays.

// STROKE_WIDTH: line thickness, in px, for every mark.
// DRAW_DURATION_S: how long one mark takes to draw, in seconds.
const STROKE_WIDTH = 1.5;
const DRAW_DURATION_S = 0.9;
// A short pause between strokes, like lifting the pen
const PEN_LIFT_S = 0.25;


// SIGNATURE_START_S: seconds after the page appears before the signature starts writing.
// If it's below the fold, it waits until you scroll to it, then starts SIGNATURE_DELAY_S later
// (but never before SIGNATURE_START_S). SIGNATURE_DURATION_S is how long it takes to write.
const SIGNATURE_START_S = 1;
const SIGNATURE_DELAY_S = 1;
const SIGNATURE_DURATION_S = 2;

// Handwriting slows down into each sharp turn and speeds up along the sweeps between them.
// TURN_DEGREES: how sharp a bend must be to count as a turn.
// SEGMENT_EASING: the pen's speed along each stretch between turns (slow, fast, slow).
const TURN_DEGREES = 60;
const SEGMENT_EASING = 'cubic-bezier(0.2, 0, 0.4, 1)';

/** Where a stroke bends sharply, as fractions of its length (0 = start, 1 = end). */
const findTurns = (path: SVGPathElement) => {
    const length = path.getTotalLength();
    const samples = 600;
    const span = 6; // samples either side used to measure a bend
    const points = Array.from({ length: samples + 1 }, (_, i) => path.getPointAtLength((length * i) / samples));
    const bends = points.map((point, i) => {
        if (i < span || i > samples - span) return 0;
        const before = Math.atan2(point.y - points[i - span].y, point.x - points[i - span].x);
        const after = Math.atan2(points[i + span].y - point.y, points[i + span].x - point.x);
        const turn = Math.abs(after - before);
        return ((turn > Math.PI ? 2 * Math.PI - turn : turn) * 180) / Math.PI;
    });
    // The sharpest point of each bend that passes the threshold
    return bends
        .map((bend, i) => ({ bend, i }))
        .filter(({ bend, i }) => bend > TURN_DEGREES && bends.slice(Math.max(0, i - 10), i + 11).every((other) => other <= bend))
        .map(({ i }) => i / samples);
};

// The marks keep a fixed on-screen thickness (non-scaling stroke), and Chrome then measures
// dashes in screen pixels. So each line is revealed by a dash as long as the line is on screen.
const screenLength = (path: SVGPathElement) => {
    const length = path.getTotalLength();
    const matrix = path.getScreenCTM();
    if (!matrix) return length;
    let total = 0;
    let previous: DOMPoint | null = null;
    for (let i = 0; i <= 200; i++) {
        const point = path.getPointAtLength((length * i) / 200);
        const onScreen = new DOMPoint(point.x, point.y).matrixTransform(matrix);
        if (previous) total += Math.hypot(onScreen.x - previous.x, onScreen.y - previous.y);
        previous = onScreen;
    }
    return total + 2; // a little extra so the rounded line end is fully covered
};

/**
 * Draw each stroke in turn, with a pen lift between them. Quick marks give every stroke the same
 * time and one easing; handwriting splits the time by stroke length and slows into each turn.
 */
const drawStrokes = (paths: SVGPathElement[], delay: number, duration: number, easing: string, naturalPace: boolean) => {
    const userLengths = paths.map((path) => path.getTotalLength());
    const totalLength = userLengths.reduce((sum, length) => sum + length, 0);
    const drawingTime = duration - PEN_LIFT_S * (paths.length - 1);
    let start = delay;
    return paths.map((path, i) => {
        const strokeTime = naturalPace ? (drawingTime * userLengths[i]) / totalLength : drawingTime / paths.length;
        const length = screenLength(path);
        path.style.strokeDasharray = `${length} ${length}`;
        path.style.strokeDashoffset = `${length}`;
        path.style.visibility = 'visible';
        const stops = naturalPace ? [0, ...findTurns(path), 1] : [0, 1];
        const keyframes = stops.map((at) => ({
            strokeDashoffset: `${length * (1 - at)}`,
            offset: at,
            easing: naturalPace ? SEGMENT_EASING : easing,
        }));
        const animation = path.animate(keyframes, { duration: strokeTime * 1000, delay: start * 1000, fill: 'forwards' });
        // Once drawn, drop the dash so the line stays whole if the page is resized
        animation.onfinish = () => {
            path.style.strokeDasharray = 'none';
            animation.cancel();
        };
        start += strokeTime + PEN_LIFT_S;
        return animation;
    });
};

// Marks that have already been drawn during this visit. It lives in memory, so it resets only
// when the page is reloaded; switching pages and coming back doesn't redraw them.
const drawnThisVisit = new Set<string>();

interface PenMarkProps {
    /** The text being marked up. */
    children?: ReactNode;
    /** Strokes in drawing order, in the viewBox's coordinates. */
    strokes: string[];
    viewBox: string;
    /** Seconds after the page appears before the first draw. */
    delay: number;
    /** Stretch the drawing to the box (underlines) instead of keeping its shape. */
    stretch?: boolean;
    /** How long the whole mark takes to draw, in seconds. */
    duration?: number;
    /** Hold the draw until the mark scrolls into view, then wait at least this many seconds. */
    delayAfterVisible?: number;
    /** Pen speed: steady for handwriting, eased for quick marks. */
    easing?: string;
    /** Handwriting pace: slow into each sharp turn and speed up along the sweeps between them. */
    naturalPace?: boolean;
    /** Draw only once per visit: after that, the mark appears already drawn. */
    oncePerVisit?: string;
    /** Size and position of the drawing. */
    sx: SxProps<Theme>;
}

const PenMark = ({
    children, strokes, viewBox, delay, stretch = false, duration = DRAW_DURATION_S, delayAfterVisible,
    easing = 'cubic-bezier(0.45, 0, 0.25, 1)', naturalPace = false, oncePerVisit, sx,
}: PenMarkProps) => {
    // Already drawn earlier in this visit: show it finished, right away
    const [alreadyDrawn] = useState(() => oncePerVisit !== undefined && drawnThisVisit.has(oncePerVisit));

    // A mark that waits for the screen stays undrawn until it's visible. Its delay still counts
    // from when the page appeared, so it keeps its place in the drawing order.
    const ref = useRef<HTMLSpanElement>(null);
    const [mountedAt] = useState(() => performance.now());
    const [startDelay, setStartDelay] = useState<number | null>(alreadyDrawn ? 0 : delayAfterVisible === undefined ? delay : null);
    useEffect(() => {
        if (startDelay !== null || delayAfterVisible === undefined || !ref.current) return;
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            const elapsed = (performance.now() - mountedAt) / 1000;
            setStartDelay(Math.max(delay - elapsed, delayAfterVisible));
        }, { threshold: 0.6 });
        observer.observe(ref.current);
        return () => observer.disconnect();
    }, [startDelay, delay, delayAfterVisible, mountedAt]);

    // The drawing is measured on screen, so it runs in script rather than CSS
    const svgRef = useRef<SVGSVGElement>(null);
    useEffect(() => {
        if (startDelay === null || !svgRef.current) return;
        const paths = Array.from(svgRef.current.querySelectorAll('path'));
        if (alreadyDrawn || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            paths.forEach((path) => { path.style.visibility = 'visible'; });
            return;
        }
        // Counts as drawn once it starts, so leaving mid-signature doesn't replay it later
        if (oncePerVisit !== undefined) drawnThisVisit.add(oncePerVisit);
        const animations = drawStrokes(paths, startDelay, duration, easing, naturalPace);
        return () => animations.forEach((animation) => animation.cancel());
    }, [startDelay, duration, easing, naturalPace, alreadyDrawn, oncePerVisit]);

    return (
        <Box
            ref={ref}
            component='span'
            sx={{ position: 'relative', display: 'inline-block', whiteSpace: 'nowrap' }}
        >
            {children}
            <Box
                ref={svgRef}
                component='svg'
                viewBox={viewBox}
                preserveAspectRatio={stretch ? 'none' : 'xMidYMid meet'}
                aria-hidden='true'
                sx={[
                    {
                        overflow: 'visible',
                        pointerEvents: 'none',
                        '& path': {
                            fill: 'none',
                            stroke: (theme) => theme.palette.primary.main,
                            strokeWidth: STROKE_WIDTH,
                            strokeLinecap: 'round',
                            strokeLinejoin: 'round',
                            // The line keeps its thickness however the drawing is sized
                            vectorEffect: 'non-scaling-stroke',
                            // Hidden until its turn to be drawn
                            visibility: 'hidden',
                        },
                        '@media (prefers-reduced-motion: reduce)': {
                            '& path': { visibility: 'visible' },
                        },
                    },
                    ...(Array.isArray(sx) ? sx : [sx]),
                ]}
            >
                {strokes.map((d) => <path key={d} d={d} />)}
            </Box>
        </Box>
    );
};

// The signature comes straight from src/assets/signature.svg: every <path> in it is one pen
// stroke, written in the order it appears in the file.
const SIGNATURE_VIEWBOX = signatureSvg.match(/viewBox="([^"]+)"/)?.[1] ?? '0 0 100 100';
const SIGNATURE_STROKES = Array.from(signatureSvg.matchAll(/<path[^>]*\sd="([^"]+)"/g), (match) => match[1]);
const [, , SIGNATURE_WIDTH, SIGNATURE_HEIGHT] = SIGNATURE_VIEWBOX.split(/\s+/).map(Number);

/** Luke's signature, written out in the pen (from src/assets/signature.svg). */
export const PenSignature = () => (
    <PenMark
        strokes={SIGNATURE_STROKES}
        viewBox={SIGNATURE_VIEWBOX}
        delay={SIGNATURE_START_S}
        delayAfterVisible={SIGNATURE_DELAY_S}
        duration={SIGNATURE_DURATION_S}
        naturalPace
        oncePerVisit='signature'
        sx={{ display: 'block', width: '9rem', height: 'auto', aspectRatio: `${SIGNATURE_WIDTH} / ${SIGNATURE_HEIGHT}` }}
    />
);
