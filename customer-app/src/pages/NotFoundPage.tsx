import { Link } from "react-router-dom";

export function NotFoundPage() {
  return <section className="container page-section"><div className="state-panel"><span className="eyebrow">404</span><h1>That page is not on our shelf.</h1><p>The link may be old, or the page may have moved.</p><Link className="button button--primary" to="/">Return to the store</Link></div></section>;
}
