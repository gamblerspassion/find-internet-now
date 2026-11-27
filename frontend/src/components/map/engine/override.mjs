// Shared hook with no imports of interactive engines. Safe for the main browser entry.
let override = null;
export const getMapEngineOverride = () => override;
export function setMapEngine(engine){ override = engine || null; }
