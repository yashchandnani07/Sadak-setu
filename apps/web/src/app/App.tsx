import { Suspense, lazy } from 'react';
import { Link, NavLink, Route, Routes } from 'react-router';

const HomePage = lazy(() => import('../features/home/HomePage'));
const RidePage = lazy(() => import('../features/ride/RidePage'));
const MapPage = lazy(() => import('../features/map/MapPage'));
const WorkOrderPage = lazy(() => import('../features/workorder/WorkOrderPage'));

export function App() {
  return (
    <>
      <header className="topbar">
        <Link to="/" className="brand">SadakSetu</Link>
        <nav>
          <NavLink to="/ride">Ride</NavLink>
          <NavLink to="/map">Map</NavLink>
        </nav>
      </header>
      <Suspense fallback={<p className="page muted">Loading…</p>}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/ride" element={<RidePage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/work-order/:segmentId" element={<WorkOrderPage />} />
          <Route path="*" element={<p className="page">This page does not exist. <Link to="/">Go home</Link></p>} />
        </Routes>
      </Suspense>
    </>
  );
}
