import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";

let loaded;
let pending;
function loadDialog() {
  if (loaded) return Promise.resolve(loaded);
  if (!pending) pending = import("./OnlineRequestDialog").then(m => {
    loaded = m.OnlineRequestDialog;
    return loaded;
  }).catch(error => { pending = undefined; throw error; });
  return pending;
}
/** Closed dialogs are absent from the first HTML/JS render. Keep the same real
 * form, props, portal, tracking and submission behavior once the chunk arrives. */
export function OnlineRequestDialog(props) {
  const [Form, setForm] = useState(() => loaded);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const {open, onOpenChange} = props;
  useEffect(() => {
    if (!open || Form) return;
    let active = true;
    setError(false);
    loadDialog().then(form => { if (active) setForm(() => form); }).catch(() => { if (active) setError(true); });
    return () => { active = false; };
  }, [open, Form, attempt]);
  if (Form) return <Form {...props} />;
  if (!open) return null;
  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogContent className="max-w-xl border-2 border-ink bg-white">
      <DialogTitle>{props.provider ? `Request service — ${props.provider}` : 'Request internet service'}</DialogTitle>
      <DialogDescription role="status">{error ? 'The order form could not load. Please try again.' : 'Loading your order form…'}</DialogDescription>
      {error && <button type="button" className="fin-btn fin-btn-primary" onClick={() => setAttempt(n => n+1)}>Try again</button>}
    </DialogContent>
  </Dialog>;
}
