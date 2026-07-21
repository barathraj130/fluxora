import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div style={{ padding: 40, textAlign: "center" }}>
      <h1>404</h1>
      <p style={{ marginTop: 8 }}>
        <Link to="/">Back to dashboard</Link>
      </p>
    </div>
  );
}
