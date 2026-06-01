import { Component } from "react";

/**
 * Global error boundary — catches unhandled React render errors.
 * Without this, a runtime error in any component produces a blank white screen.
 * Wrap the <Routes> tree in both apps/web and apps/portal with this component.
 */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    // Vite chunk loading error due to a new deployment
    if (
      error.message &&
      (error.message.includes("Failed to fetch dynamically imported module") ||
       error.message.includes("Importing a module script failed"))
    ) {
      if (!sessionStorage.getItem("chunk_reload")) {
        sessionStorage.setItem("chunk_reload", "true");
        window.location.reload();
      }
    } else {
      sessionStorage.removeItem("chunk_reload");
    }

    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    // Log to console in development; send to Sentry/monitoring in production.
    console.error("[ErrorBoundary] Caught error:", error, info.componentStack);
  }

  handleReset() {
    this.setState({ hasError: false, error: null });
    window.location.href = "/";
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          style={{
            minHeight: "100vh",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "#09090b",
            color: "#fff",
            fontFamily: "system-ui, sans-serif",
            padding: "2rem",
            textAlign: "center",
          }}
        >
          <div
            style={{
              maxWidth: "480px",
              padding: "2.5rem",
              borderRadius: "1rem",
              border: "1px solid rgba(255,255,255,0.08)",
              background: "rgba(255,255,255,0.02)",
            }}
          >
            <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>⚠️</div>
            <h1 style={{ fontSize: "1.4rem", fontWeight: 700, marginBottom: "0.5rem" }}>
              Something went wrong
            </h1>
            <p style={{ color: "rgba(255,255,255,0.5)", fontSize: "0.9rem", marginBottom: "1.5rem" }}>
              An unexpected error occurred. Please refresh the page or go back to the home screen.
            </p>
            {this.state.error && (
              <pre
                style={{
                  background: "rgba(255,0,0,0.05)",
                  border: "1px solid rgba(255,0,0,0.15)",
                  borderRadius: "0.5rem",
                  padding: "0.75rem",
                  fontSize: "0.75rem",
                  color: "rgba(255,100,100,0.8)",
                  textAlign: "left",
                  overflowX: "auto",
                  marginBottom: "1.5rem",
                  maxHeight: "120px",
                }}
              >
                {this.state.error.message}
              </pre>
            )}
            <button
              onClick={() => this.handleReset()}
              style={{
                padding: "0.6rem 1.5rem",
                background: "#fff",
                color: "#09090b",
                border: "none",
                borderRadius: "0.5rem",
                fontSize: "0.9rem",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Go to Home
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
