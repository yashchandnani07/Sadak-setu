import type { Defect, ScoredSegment } from '@sadaksetu/core';
import * as maplibre from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { scoreBand } from '../../app/ScoreStone';

// MapLibre looks for its worker next to its own file, which does not exist after bundling.
maplibre.setWorkerUrl(workerUrl);

const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron';
const STYLE_TIMEOUT_MS = 5000;
const PIN_SECONDS = 8;

/** Used when the tiles cannot load: our roads on a plain background. */
const PLAIN_STYLE: maplibre.StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#eceae3' } }],
};

export interface RoadMapView {
  segments: ScoredSegment[];
  defects: Defect[];
  selectedId: string | null;
  plannedIds: Set<string>;
}

export interface RoadMap {
  show(view: RoadMapView): void;
  flyTo(segment: ScoredSegment): void;
  /** Shows a pin on a new sighting. */
  dropPin(defect: Defect): void;
  destroy(): void;
}

/** Everything that talks to MapLibre. React only calls these four functions. */
export async function createRoadMap(
  container: HTMLElement,
  first: RoadMapView,
  onSelect: (segmentId: string) => void,
): Promise<RoadMap> {
  const map = new maplibre.Map({
    container,
    style: await loadStyle(),
    bounds: boundsOf(first.segments.flatMap((s) => s.path)),
    fitBoundsOptions: { padding: 40 },
    attributionControl: { compact: true },
    dragRotate: false,
    pitchWithRotate: false,
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');

  let view = first;
  let ready = false;
  map.once('style.load', () => {
    addLayers(map);
    ready = true;
    draw(map, view);
  });
  map.on('click', 'segments-touch', (event) => {
    const id = event.features?.[0]?.properties.id;
    if (typeof id === 'string') onSelect(id);
  });
  map.on('mouseenter', 'segments-touch', () => (map.getCanvas().style.cursor = 'pointer'));
  map.on('mouseleave', 'segments-touch', () => (map.getCanvas().style.cursor = ''));

  const timers = new Set<ReturnType<typeof setTimeout>>();
  return {
    show(next) {
      view = next;
      if (ready) draw(map, view);
    },
    flyTo(segment) {
      map.fitBounds(boundsOf(segment.path), { padding: 120, maxZoom: 16.5, duration: 900 });
    },
    dropPin(defect) {
      const element = document.createElement('div');
      element.className = 'live-pin';
      const marker = new maplibre.Marker({ element }).setLngLat([defect.lng, defect.lat]).addTo(map);
      const timer = setTimeout(() => {
        marker.remove();
        timers.delete(timer);
      }, PIN_SECONDS * 1000);
      timers.add(timer);
    },
    destroy() {
      timers.forEach(clearTimeout);
      map.remove();
    },
  };
}

async function loadStyle(): Promise<maplibre.StyleSpecification> {
  try {
    const response = await fetch(STYLE_URL, { signal: AbortSignal.timeout(STYLE_TIMEOUT_MS) });
    if (!response.ok) throw new Error(`Map tiles answered ${response.status}`);
    return (await response.json()) as maplibre.StyleSpecification;
  } catch (error) {
    console.warn('Showing roads without a background map:', error);
    return PLAIN_STYLE;
  }
}

function boundsOf(path: [number, number][]): maplibre.LngLatBounds {
  return path.reduce((bounds, point) => bounds.extend(point), new maplibre.LngLatBounds());
}

const empty = { type: 'FeatureCollection' as const, features: [] };

function addLayers(map: maplibre.Map): void {
  const css = getComputedStyle(document.documentElement);
  const colour = (name: string) => css.getPropertyValue(name).trim();
  const byBand: maplibre.ExpressionSpecification = [
    'match', ['get', 'band'], 'good', colour('--good'), 'fair', colour('--stone'), colour('--poor'),
  ];
  const byZoom = (far: number, near: number): maplibre.ExpressionSpecification =>
    ['interpolate', ['linear'], ['zoom'], 12, far, 17, near];
  const round = { 'line-cap': 'round', 'line-join': 'round' } as const;

  map.addSource('segments', { type: 'geojson', data: empty });
  map.addSource('defects', { type: 'geojson', data: empty });
  map.addLayer({
    id: 'segments-selected', type: 'line', source: 'segments', layout: round,
    filter: ['get', 'selected'],
    paint: { 'line-color': '#1f6feb', 'line-width': byZoom(20, 38), 'line-opacity': 0.45 },
  });
  map.addLayer({
    id: 'segments-planned', type: 'line', source: 'segments', layout: round,
    filter: ['get', 'planned'],
    paint: { 'line-color': colour('--ink'), 'line-width': byZoom(12, 24) },
  });
  map.addLayer({
    id: 'segments', type: 'line', source: 'segments', layout: round,
    paint: { 'line-color': byBand, 'line-width': byZoom(5, 13) },
  });
  map.addLayer({
    id: 'defects', type: 'circle', source: 'defects',
    paint: {
      'circle-radius': byZoom(3, 8),
      'circle-color': ['case', ['get', 'confirmed'], colour('--ink'), '#ffffff'],
      'circle-stroke-color': ['case', ['get', 'confirmed'], '#ffffff', colour('--ink')],
      'circle-stroke-width': byZoom(1, 2.5),
    },
  });
  // Wide and invisible, so a thin road is easy to tap with a finger.
  map.addLayer({
    id: 'segments-touch', type: 'line', source: 'segments',
    paint: { 'line-width': 28, 'line-opacity': 0 },
  });
}

function draw(map: maplibre.Map, { segments, defects, selectedId, plannedIds }: RoadMapView): void {
  map.getSource<maplibre.GeoJSONSource>('segments')?.setData({
    type: 'FeatureCollection',
    features: segments.map((s) => ({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: s.path },
      properties: { id: s.id, band: scoreBand(s.score), selected: s.id === selectedId, planned: plannedIds.has(s.id) },
    })),
  });
  map.getSource<maplibre.GeoJSONSource>('defects')?.setData({
    type: 'FeatureCollection',
    features: defects
      .filter((d) => d.status !== 'repaired')
      .map((d) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [d.lng, d.lat] },
        properties: { confirmed: d.status === 'confirmed' },
      })),
  });
}
