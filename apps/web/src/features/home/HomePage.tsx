import { Link } from 'react-router';

/** STUB, issue #7 (Abhishek). */
export default function HomePage() {
  return (
    <main className="page">
      <h1>Every ride becomes a road check</h1>
      <Link className="button button-main" to="/ride">Start a ride</Link>
    </main>
  );
}
