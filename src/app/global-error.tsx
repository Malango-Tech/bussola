"use client";

/** The root layout itself failed, so nothing of the app can be relied on: own html, own styles. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body>
        <style>{`
          body { margin: 0; min-height: 100vh; display: grid; place-items: center; font: 16px/1.5 system-ui, sans-serif; color-scheme: light dark;
            background: light-dark(#f8f3ec, #020302); color: light-dark(#070907, #fafafa); }
          main { max-width: 24rem; padding: 1.5rem; text-align: center; }
          h1 { font-size: 1.5rem; font-weight: 500; margin: 0; }
          button { font: inherit; padding: .5rem 1.25rem; border: 0; border-radius: 99px; background: #db9a58; color: #070907; cursor: pointer; }
        `}</style>
        <main>
          <h1>Bussola could not start</h1>
          <p>Something failed before the app finished loading. Reloading usually clears it.</p>
          <button type="button" onClick={reset}>Reload</button>
          {error.digest ? <p><code>{error.digest}</code></p> : null}
        </main>
      </body>
    </html>
  );
}
