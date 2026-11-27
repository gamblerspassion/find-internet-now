import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from "react";

const SelectionContext = createContext(null);

const initial = (zip, providerId, explicitSelection = false) => ({
  zip,
  providerId: providerId || null,
  providerEngaged: Boolean(providerId && explicitSelection),
  technologies: [],
  selectedFeatureId: null,
  compare: { enabled: false, a: null, b: null, view: "both" },
  speedMetric: "down",
});

function reducer(s, a) {
  switch (a.type) {
    case "provider":
      return { ...s, providerId: s.providerId === a.id && !a.force ? null : a.id, providerEngaged: Boolean(s.providerId !== a.id || a.force), selectedFeatureId: null };
    case "tech": {
      const has = s.technologies.includes(a.tech);
      return { ...s, technologies: has ? s.technologies.filter((t) => t !== a.tech) : [...s.technologies, a.tech] };
    }
    case "clearTech":
      return { ...s, technologies: [] };
    case "compare":
      return { ...s, compare: { ...s.compare, ...a.patch } };
    case "feature":
      return { ...s, selectedFeatureId: a.id, providerId: a.providerId ?? s.providerId, providerEngaged: Boolean(a.providerId ?? s.providerId) };
    case "metric":
      return { ...s, speedMetric: a.metric };
    case "reset":
      return initial(a.zip, null);
    case "route":
      return initial(a.zip, a.providerId, a.explicitSelection);
    default:
      return s;
  }
}

/** Single shared map/panel selection state for a market view. */
export function SelectionProvider({ zip, initialProviderId, routeKey = "", explicitSelection = false, children }) {
  const [state, dispatch] = useReducer(reducer, initial(zip, initialProviderId, explicitSelection));
  // React Router may keep this component mounted when only ?provider= changes.
  // Reconcile route context changes, not normal card/map selections.
  useEffect(() => { dispatch({ type: "route", zip, providerId: initialProviderId, explicitSelection }); }, [zip, routeKey, initialProviderId, explicitSelection]);
  const selectProvider = useCallback((id, force = false) => dispatch({ type: "provider", id, force }), []);
  const toggleTech = useCallback((tech) => dispatch({ type: "tech", tech }), []);
  const clearTech = useCallback(() => dispatch({ type: "clearTech" }), []);
  const setCompare = useCallback((patch) => dispatch({ type: "compare", patch }), []);
  const selectFeature = useCallback((id, providerId) => dispatch({ type: "feature", id, providerId }), []);
  const setSpeedMetric = useCallback((metric) => dispatch({ type: "metric", metric }), []);
  const value = useMemo(
    () => ({ selection: state, selectProvider, toggleTech, clearTech, setCompare, selectFeature, setSpeedMetric }),
    [state, selectProvider, toggleTech, clearTech, setCompare, selectFeature, setSpeedMetric],
  );
  return <SelectionContext.Provider value={value}>{children}</SelectionContext.Provider>;
}

export function useSelection() {
  const ctx = useContext(SelectionContext);
  if (!ctx) throw new Error("useSelection must be used inside <SelectionProvider>");
  return ctx;
}
