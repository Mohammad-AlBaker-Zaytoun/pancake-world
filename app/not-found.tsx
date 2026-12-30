import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'No such plate' };

export default function NotFound() {
  return (
    <main className="lone-page">
      <div>
        <h1>No such plate</h1>
        <p>There is nothing on the table at this address.</p>
        <Link className="go" href="/">
          Go to the table
        </Link>
      </div>
    </main>
  );
}
