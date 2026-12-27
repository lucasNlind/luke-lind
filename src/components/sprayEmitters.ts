// Elements that spray terminal characters on their own, as if the cursor were hovering there
// all the time (see CursorSpray). An element sprays from the middle of its left edge, outward to
// the left, and the characters never draw over the element itself.

type Listener = () => void;

const emitters = new Set<HTMLElement>();
const listeners = new Set<Listener>();

export const addSprayEmitter = (element: HTMLElement) => {
    emitters.add(element);
    listeners.forEach((listener) => listener());
    return () => {
        emitters.delete(element);
    };
};

export const getSprayEmitters = () => emitters;

/** Called whenever an emitter is added, so the spray can start its animation loop. */
export const onSprayEmitterAdded = (listener: Listener) => {
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
};
