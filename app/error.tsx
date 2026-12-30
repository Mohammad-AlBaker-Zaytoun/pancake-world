'use client';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="lone-page">
      <div>
        <h1>Something spilled</h1>
        <p>The table could not be set. Your tray is still saved in this browser.</p>
        <button type="button" className="go" onClick={reset}>
          Try again
        </button>
      </div>
    </main>
  );
}
