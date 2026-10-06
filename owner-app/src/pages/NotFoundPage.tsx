import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

export function NotFoundPage() {
  return <main className="not-found"><span>404</span><h1>Page not found</h1><p>The requested owner portal page does not exist.</p><Link className="button button--primary" to="/"><ArrowLeft /> Return to dashboard</Link></main>;
}
