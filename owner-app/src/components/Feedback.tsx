import { AlertCircle, Inbox } from "lucide-react";

export function LoadingState({ label = "Loading…" }: { label?: string }) {
  return <div className="state-panel" role="status"><span className="spinner" /><p>{label}</p></div>;
}

export function ErrorState({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="state-panel state-panel--error" role="alert">
      <AlertCircle />
      <h2>Something went wrong</h2>
      <p>{message}</p>
      {retry && <button className="button button--secondary" type="button" onClick={retry}>Try again</button>}
    </div>
  );
}

export function EmptyState({ title, message }: { title: string; message: string }) {
  return <div className="state-panel"><Inbox /><h2>{title}</h2><p>{message}</p></div>;
}
