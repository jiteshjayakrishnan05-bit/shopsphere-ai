"use client";

/** Last-resort screen if the root layout itself fails. It brings its own <html>, so it avoids app styles. */
export default function GlobalError({ reset }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#faf8f4", color: "#1b2430", margin: 0 }}>
        <main style={{ maxWidth: 480, margin: "0 auto", padding: "6rem 1rem", textAlign: "center" }}>
          <h1 style={{ fontSize: "1.5rem" }}>Something went wrong</h1>
          <p style={{ color: "#4b5563" }}>Please try again. Your saved cart is stored in this browser and is safe.</p>
          <button type="button" onClick={reset} style={{ marginTop: "1rem", padding: "0.6rem 1.2rem", background: "#0f766e", color: "#fff", border: 0, borderRadius: 6, fontSize: "1rem", cursor: "pointer" }}>
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
