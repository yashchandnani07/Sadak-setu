import { Link } from 'react-router';
import { LOGOS } from './logos';
import { MiniBus } from './MiniBus';

const REPO = 'https://github.com/yashchandnani07/Sadak-setu';

export function Footer() {
  return (
    <footer className="foot">
      <div className="foot-road" aria-hidden="true"><MiniBus className="foot-bus" /></div>
      <div className="foot-main">
        <div>
          <p className="foot-name">SadakSetu</p>
          <p>Made in Pune for Incursion 2027 by Yash, Tanmay, Abhishek and Siddhesh.</p>
        </div>
        <a className="foot-repo" href={REPO}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={LOGOS.github} /></svg>
          See the code on GitHub
        </a>
        <nav aria-label="Footer">
          <Link to="/ride">Start riding</Link>
          <Link to="/map">Open the map</Link>
          <a href={`${REPO}/blob/main/docs/ARCHITECTURE.md`}>How it works</a>
          <a href={`${REPO}/issues`}>What we are building next</a>
        </nav>
      </div>
      <p className="foot-small">
        Roads, schools and hospitals from <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>. The road damage on the map is demo data.
      </p>
    </footer>
  );
}
