import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  HelpCircle,
  Map as MapIcon,
  MapPin,
  Navigation,
  RotateCw,
} from 'lucide-react';
import {
  Button,
  Card,
  Eyebrow,
  FilterChips,
  Modal,
  StatusBanner,
  cn,
} from '../components/ui';
import { CITIES_SEED } from '../data/cities';
import { KAABA_COORDS, calculateQibla } from '../engines/prayerEngine';
import { useI18n } from '../i18n/useI18n';
import { useAppStore } from '../store/appStore';

type QiblaMode = 'compass' | 'map';

interface IOSDeviceOrientationEvent extends DeviceOrientationEvent {
  webkitCompassHeading?: number;
}

interface IOSDeviceOrientationConstructor {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

function normalizeDeg(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

function shortestAngleDiff(target: number, current: number): number {
  let diff = normalizeDeg(target) - normalizeDeg(current);
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return diff;
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function radToDeg(rad: number): number {
  return (rad * 180) / Math.PI;
}

/** Generate great-circle points between (lat1, lon1) and (lat2, lon2) using slerp. */
function computeGreatCircleSegments(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  steps = 64,
): { lat: number; lon: number }[][] {
  const phi1 = degToRad(lat1);
  const lam1 = degToRad(lon1);
  const phi2 = degToRad(lat2);
  const lam2 = degToRad(lon2);

  const v1 = [
    Math.cos(phi1) * Math.cos(lam1),
    Math.cos(phi1) * Math.sin(lam1),
    Math.sin(phi1),
  ];
  const v2 = [
    Math.cos(phi2) * Math.cos(lam2),
    Math.cos(phi2) * Math.sin(lam2),
    Math.sin(phi2),
  ];

  const dot = Math.max(-1, Math.min(1, v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2]));
  const omega = Math.acos(dot);
  const sinOmega = Math.sin(omega);

  const segments: { lat: number; lon: number }[][] = [[]];
  let prevLon: number | null = null;

  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    let x: number;
    let y: number;
    let z: number;
    if (sinOmega < 1e-6) {
      x = v1[0] * (1 - t) + v2[0] * t;
      y = v1[1] * (1 - t) + v2[1] * t;
      z = v1[2] * (1 - t) + v2[2] * t;
    } else {
      const a = Math.sin((1 - t) * omega) / sinOmega;
      const b = Math.sin(t * omega) / sinOmega;
      x = a * v1[0] + b * v2[0];
      y = a * v1[1] + b * v2[1];
      z = a * v1[2] + b * v2[2];
    }
    const lat = radToDeg(Math.atan2(z, Math.sqrt(x * x + y * y)));
    const lon = radToDeg(Math.atan2(y, x));

    if (prevLon !== null && Math.abs(lon - prevLon) > 180) {
      segments.push([]);
    }
    segments[segments.length - 1].push({ lat, lon });
    prevLon = lon;
  }

  return segments.filter((seg) => seg.length > 0);
}

function projectEquirectangular(lat: number, lon: number, width: number, height: number) {
  const x = ((lon + 180) / 360) * width;
  const y = ((90 - lat) / 180) * height;
  return { x, y };
}

export function QiblaPage() {
  const { language, t } = useI18n();
  const isId = language === 'id';

  const locations = useAppStore((s) => s.locations);
  const activeLocationId = useAppStore((s) => s.preferences.activeLocationId);
  const upsertLocation = useAppStore((s) => s.upsertLocation);

  const activeLocation = useMemo(
    () =>
      locations.find((l) => l.id === activeLocationId) ??
      locations.find((l) => l.isActive) ??
      locations[0],
    [locations, activeLocationId],
  );

  // Default to Map fallback until a real magnetometer stream emits headings
  const [mode, setMode] = useState<QiblaMode>('map');
  const [sensorSupported, setSensorSupported] = useState(false);
  const [sensorPermissionNeeded, setSensorPermissionNeeded] = useState(false);
  const [sensorDenied, setSensorDenied] = useState(false);
  const [liveHeading, setLiveHeading] = useState<number | null>(null);
  const [manualHeading, setManualHeading] = useState(0);
  const [calibrationOpen, setCalibrationOpen] = useState(false);
  const lastAlignedRef = useRef(false);
  const detachListenerRef = useRef<(() => void) | null>(null);

  const attachOrientationListener = () => {
    detachListenerRef.current?.();
    const handler = (ev: Event) => {
      const e = ev as IOSDeviceOrientationEvent;
      let heading: number | null = null;
      if (typeof e.webkitCompassHeading === 'number' && Number.isFinite(e.webkitCompassHeading)) {
        heading = normalizeDeg(e.webkitCompassHeading);
      } else if (typeof e.alpha === 'number' && Number.isFinite(e.alpha)) {
        heading = normalizeDeg(360 - e.alpha);
      }
      if (heading !== null) {
        setLiveHeading(heading);
        setSensorSupported(true);
      }
    };

    window.addEventListener('deviceorientationabsolute', handler, true);
    window.addEventListener('deviceorientation', handler, true);
    const detach = () => {
      window.removeEventListener('deviceorientationabsolute', handler, true);
      window.removeEventListener('deviceorientation', handler, true);
    };
    detachListenerRef.current = detach;
    return detach;
  };

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!('DeviceOrientationEvent' in window)) {
      setSensorSupported(false);
      setMode('map');
      return;
    }

    const ctor = window.DeviceOrientationEvent as unknown as IOSDeviceOrientationConstructor;
    if (typeof ctor.requestPermission === 'function') {
      setSensorPermissionNeeded(true);
      return () => {
        detachListenerRef.current?.();
        detachListenerRef.current = null;
      };
    }

    const detach = attachOrientationListener();
    return () => {
      detach();
      detachListenerRef.current = null;
    };
  }, []);

  // Automatically switch to live compass only when a real reading arrives
  useEffect(() => {
    if (liveHeading !== null) {
      setMode('compass');
    }
  }, [liveHeading]);

  const handleRequestSensorPermission = async () => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) return;
    const ctor = window.DeviceOrientationEvent as unknown as IOSDeviceOrientationConstructor;
    if (typeof ctor.requestPermission !== 'function') return;
    try {
      const result = await ctor.requestPermission();
      if (result === 'granted') {
        setSensorPermissionNeeded(false);
        setSensorDenied(false);
        attachOrientationListener();
      } else {
        setSensorDenied(true);
      }
    } catch {
      setSensorDenied(true);
    }
  };

  const qibla = useMemo(() => {
    if (!activeLocation) return calculateQibla(-6.2088, 106.8456);
    return calculateQibla(activeLocation.latitude, activeLocation.longitude);
  }, [activeLocation]);

  const activeLat = activeLocation?.latitude ?? -6.2088;
  const activeLng = activeLocation?.longitude ?? 106.8456;

  const hasLiveSensor = liveHeading !== null;
  const effectiveHeading = hasLiveSensor ? liveHeading : manualHeading;
  const deltaDeg = shortestAngleDiff(qibla.bearingDegrees, effectiveHeading);
  const isAligned = Math.abs(deltaDeg) <= 3;

  // Subtle haptic tick when entering Qibla alignment lock
  useEffect(() => {
    if (mode === 'compass' && hasLiveSensor && isAligned && !lastAlignedRef.current) {
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(35);
      }
    }
    lastAlignedRef.current = isAligned;
  }, [mode, hasLiveSensor, isAligned]);

  const mapWidth = 640;
  const mapHeight = 320;
  const userPt = projectEquirectangular(activeLat, activeLng, mapWidth, mapHeight);
  const kaabaPt = projectEquirectangular(KAABA_COORDS.latitude, KAABA_COORDS.longitude, mapWidth, mapHeight);
  const arcSegments = useMemo(
    () => computeGreatCircleSegments(activeLat, activeLng, KAABA_COORDS.latitude, KAABA_COORDS.longitude, 72),
    [activeLat, activeLng],
  );

  const osmUrl = `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${activeLat}%2C${activeLng}%3B${KAABA_COORDS.latitude}%2C${KAABA_COORDS.longitude}`;

  const handleCitySelect = (val: string) => {
    const saved = locations.find((l) => l.id === val);
    if (saved) {
      upsertLocation(saved, true);
      return;
    }
    const city = CITIES_SEED.find((c) => `city-${c.geonameId}` === val);
    if (city) {
      upsertLocation(
        {
          id: `city-${city.geonameId}`,
          label: city.name,
          countryCode: city.countryCode,
          latitude: city.latitude,
          longitude: city.longitude,
          elevationM: 0,
          timezoneIana: city.timezoneIana,
          source: 'offline_city',
          isActive: true,
        },
        true,
      );
    }
  };

  // Precompute compass ticks
  const ticks = useMemo(() => {
    return Array.from({ length: 36 }, (_, i) => {
      const deg = i * 10;
      const major = deg % 30 === 0;
      return { deg, major };
    });
  }, []);

  const bearingAngleRad = degToRad(qibla.bearingDegrees - 90);
  const roseCx = 60;
  const roseCy = 60;
  const roseR = 38;
  const roseEndX = roseCx + roseR * Math.cos(bearingAngleRad);
  const roseEndY = roseCy + roseR * Math.sin(bearingAngleRad);

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-text">
            {t('screen.S06.title')}
          </h1>
          <p className="text-sm text-text-muted">{t('screen.S06.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <FilterChips
            variant="segmented"
            ariaLabel={isId ? 'Mode tampilan kiblat' : 'Qibla view mode'}
            selected={[mode]}
            onChange={(next) => setMode(next[0] === 'compass' ? 'compass' : 'map')}
            options={[
              { value: 'compass', label: isId ? 'Kompas' : 'Compass' },
              { value: 'map', label: isId ? 'Peta & Bearing' : 'Map & Bearing' },
            ]}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() => setCalibrationOpen(true)}
            leftIcon={<HelpCircle className="h-4 w-4" />}
          >
            {isId ? 'Kalibrasi' : 'Calibrate'}
          </Button>
        </div>
      </header>

      {/* Honest sensor fallback banner when no live magnetometer is active */}
      {!hasLiveSensor && (
        <StatusBanner
          variant="info"
          title={
            sensorDenied
              ? isId
                ? 'Izin sensor kompas ditolak'
                : 'Compass sensor permission denied'
              : isId
                ? 'Mode Peta & Bearing Utara Sejati Aktif'
                : 'True-North Map & Bearing Fallback Active'
          }
          description={
            sensorPermissionNeeded
              ? isId
                ? 'Perangkat iOS membutuhkan izin untuk mengakses magnetometer. Ketuk "Aktifkan Kompas" atau gunakan Peta Bearing.'
                : 'iOS requires permission to access the magnetometer. Tap "Enable Compass" or use the Bearing Map.'
              : isId
                ? 'Sensor magnetometer langsung tidak terdeteksi di perangkat ini (umum pada desktop). Gunakan diagram bearing utara sejati & jarak di bawah, atau coba pratinjau manual di tab Kompas.'
                : 'No live magnetometer stream was detected on this device (common on desktop). Use the true-north bearing diagram & distance below, or preview manually in the Compass tab.'
          }
          action={
            sensorPermissionNeeded ? (
              <Button variant="primary" size="sm" onClick={handleRequestSensorPermission}>
                {isId ? 'Aktifkan Kompas' : 'Enable Compass'}
              </Button>
            ) : undefined
          }
        />
      )}

      {/* Metrics & city selector bar */}
      <Card variant="surface" radius="lg" className="p-4 sm:p-5">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:items-center">
          <div className="space-y-1">
            <label htmlFor="qibla-city-select" className="flex items-center gap-1.5 text-xs font-semibold text-text-muted">
              <MapPin className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
              <span>{isId ? 'Lokasi Asal' : 'Origin City'}</span>
            </label>
            <select
              id="qibla-city-select"
              value={activeLocation?.id ?? ''}
              onChange={(e) => handleCitySelect(e.target.value)}
              className="h-10 w-full rounded-md border border-border-input bg-surface-low px-2.5 text-sm font-semibold text-text"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.label}
                </option>
              ))}
              {CITIES_SEED.filter((c) => !locations.some((l) => l.id === `city-${c.geonameId}`)).map(
                (city) => (
                  <option key={city.geonameId} value={`city-${city.geonameId}`}>
                    {city.name} ({city.countryCode})
                  </option>
                ),
              )}
            </select>
          </div>

          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-text-muted">
              {isId ? 'Bearing Utara Sejati' : 'True-North Bearing'}
            </p>
            <p className="font-mono text-2xl font-bold text-accent mp-tabular">
              {qibla.bearingDegrees.toFixed(1)}°{' '}
              <span className="text-sm font-semibold text-text-muted">{qibla.cardinal}</span>
            </p>
          </div>

          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-text-muted">
              {isId ? "Jarak ke Ka'bah" : "Distance to Ka'bah"}
            </p>
            <p className="font-mono text-2xl font-bold text-text mp-tabular">
              {Math.round(qibla.distanceKm).toLocaleString(isId ? 'id-ID' : 'en-US')}{' '}
              <span className="text-sm font-semibold text-text-muted">km</span>
            </p>
          </div>

          <div className="space-y-0.5">
            <p className="text-xs font-semibold text-text-muted">
              {isId ? 'Koordinat Aktif' : 'Coordinates'}
            </p>
            <p className="font-mono text-sm font-semibold text-text mp-tabular">
              {activeLat.toFixed(4)}°, {activeLng.toFixed(4)}°
            </p>
            <p className="text-xs text-text-muted">
              {hasLiveSensor
                ? isId
                  ? 'Sensor magnetometer aktif'
                  : 'Live magnetometer active'
                : sensorSupported
                  ? isId
                    ? 'Menunggu data sensor'
                    : 'Waiting for sensor'
                  : isId
                    ? 'Mode bearing manual / peta'
                    : 'Manual / map bearing mode'}
            </p>
          </div>
        </div>
      </Card>

      {/* Mode 1: Compass View */}
      {mode === 'compass' && (
        <Card variant="night" radius="xl" className="p-6 sm:p-8">
          <div className="mx-auto flex max-w-lg flex-col items-center gap-6">
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <Eyebrow>{isId ? 'KOMPAS KIBLAT' : 'QIBLA COMPASS'}</Eyebrow>
              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-xs font-semibold',
                  isAligned
                    ? 'bg-success/20 text-success border border-success'
                    : 'bg-surface/60 text-text-muted border border-border',
                )}
              >
                {isAligned ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isId ? 'Terkunci Tepat (±3°)' : 'Aligned (±3°)'}</span>
                  </>
                ) : (
                  <>
                    <Navigation className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {deltaDeg > 0
                        ? isId
                          ? `Putar kanan ${Math.abs(Math.round(deltaDeg))}°`
                          : `Turn right ${Math.abs(Math.round(deltaDeg))}°`
                        : isId
                          ? `Putar kiri ${Math.abs(Math.round(deltaDeg))}°`
                          : `Turn left ${Math.abs(Math.round(deltaDeg))}°`}
                    </span>
                  </>
                )}
              </span>
            </div>

            {/* Crisp semantic-token SVG Compass Dial */}
            <div
              className={cn(
                'relative flex items-center justify-center rounded-full p-2 transition-shadow duration-300',
                isAligned && 'shadow-glow',
              )}
            >
              <svg
                viewBox="0 0 360 360"
                className="h-72 w-72 sm:h-80 sm:w-80"
                role="img"
                aria-label={`${isId ? 'Kompas kiblat menunjukkan sudut' : 'Qibla compass pointing to'} ${qibla.bearingDegrees.toFixed(1)}° ${qibla.cardinal}`}
              >
                {/* Outer housing circle */}
                <circle
                  cx="180"
                  cy="180"
                  r="168"
                  className={cn(
                    'fill-surface/40 transition-colors duration-300',
                    isAligned ? 'stroke-success' : 'stroke-border',
                  )}
                  strokeWidth={isAligned ? '3' : '2'}
                />
                <circle
                  cx="180"
                  cy="180"
                  r="142"
                  className="fill-surface/30 stroke-border/60"
                  strokeWidth="1"
                />

                {/* Fixed top reference notch (phone front) */}
                <polygon points="180,6 172,22 188,22" className={isAligned ? 'fill-success' : 'fill-accent'} />

                {/* Rotating compass card (-effectiveHeading) */}
                <g
                  style={{
                    transform: `rotate(${-effectiveHeading}deg)`,
                    transformOrigin: '180px 180px',
                  }}
                  className="transition-transform duration-150 ease-out motion-reduce:transition-none"
                >
                  {ticks.map(({ deg, major }) => (
                    <line
                      key={deg}
                      x1="180"
                      y1={major ? '32' : '38'}
                      x2="180"
                      y2="48"
                      transform={`rotate(${deg} 180 180)`}
                      className={major ? 'stroke-text' : 'stroke-text-muted/60'}
                      strokeWidth={major ? '2.5' : '1.2'}
                    />
                  ))}

                  {/* Cardinals */}
                  <text
                    x="180"
                    y="68"
                    textAnchor="middle"
                    className="fill-danger font-sans text-sm font-bold"
                  >
                    N
                  </text>
                  <text
                    x="296"
                    y="185"
                    textAnchor="middle"
                    className="fill-text-muted font-sans text-sm font-bold"
                  >
                    E
                  </text>
                  <text
                    x="180"
                    y="302"
                    textAnchor="middle"
                    className="fill-text-muted font-sans text-sm font-bold"
                  >
                    S
                  </text>
                  <text
                    x="64"
                    y="185"
                    textAnchor="middle"
                    className="fill-text-muted font-sans text-sm font-bold"
                  >
                    W
                  </text>

                  {/* Qibla Bearing Needle & Ka'bah Icon */}
                  <g transform={`rotate(${qibla.bearingDegrees} 180 180)`}>
                    <line
                      x1="180"
                      y1="180"
                      x2="180"
                      y2="52"
                      className={isAligned ? 'stroke-success' : 'stroke-gold'}
                      strokeWidth="4"
                      strokeLinecap="round"
                    />
                    <polygon
                      points="180,38 168,62 192,62"
                      className={isAligned ? 'fill-success' : 'fill-gold'}
                    />
                    {/* Stylized geometric Ka'bah badge */}
                    <rect
                      x="167"
                      y="76"
                      width="26"
                      height="26"
                      rx="4"
                      className="fill-bg stroke-gold"
                      strokeWidth="2"
                    />
                    <line
                      x1="167"
                      y1="84"
                      x2="193"
                      y2="84"
                      className="stroke-gold"
                      strokeWidth="2.5"
                    />
                  </g>
                </g>

                {/* Center pivot */}
                <circle cx="180" cy="180" r="10" className="fill-surface stroke-accent" strokeWidth="3" />
                <circle cx="180" cy="180" r="3.5" className="fill-gold" />
              </svg>
            </div>

            {/* Heading readout */}
            <div className="flex items-center gap-6 font-mono text-sm mp-tabular">
              <div className="text-center">
                <p className="text-xs text-text-muted">{isId ? 'Arah Hadap' : 'Heading'}</p>
                <p className="text-lg font-bold text-text">{Math.round(effectiveHeading)}°</p>
              </div>
              <div className="h-8 w-px bg-border" aria-hidden="true" />
              <div className="text-center">
                <p className="text-xs text-text-muted">{isId ? 'Sudut Kiblat' : 'Qibla'}</p>
                <p className="text-lg font-bold text-gold">{qibla.bearingDegrees.toFixed(1)}°</p>
              </div>
            </div>

            {/* Manual preview heading slider when no live sensor is streaming */}
            {!hasLiveSensor && (
              <div className="w-full space-y-2 rounded-lg border border-border bg-surface/55 p-4">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="manual-heading-slider" className="text-xs font-semibold text-text">
                    {isId ? 'Pratinjau Arah Hadap Manual' : 'Manual Heading Preview'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setManualHeading(Math.round(qibla.bearingDegrees))}
                    className="inline-flex items-center gap-1 rounded-pill bg-surface-container px-2.5 py-1 text-xs font-semibold text-accent hover:bg-surface-low cursor-pointer"
                  >
                    <RotateCw className="h-3 w-3" aria-hidden="true" />
                    <span>{isId ? 'Paskan ke Kiblat' : 'Snap to Qibla'}</span>
                  </button>
                </div>
                <input
                  id="manual-heading-slider"
                  type="range"
                  min={0}
                  max={359}
                  value={manualHeading}
                  onChange={(e) => setManualHeading(Number(e.target.value))}
                  className="h-2 w-full cursor-pointer appearance-none rounded-pill bg-surface-container accent-accent"
                />
                <p className="text-xs text-text-muted">
                  {isId
                    ? 'Geser untuk mensimulasikan putaran ponsel saat tidak ada magnetometer aktif.'
                    : 'Drag to simulate rotating your device when no live magnetometer is present.'}
                </p>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Mode 2: Map & Great-Circle Azimuth Fallback */}
      {mode === 'map' && (
        <Card variant="surface" radius="xl" elevated className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <Eyebrow>{isId ? 'DIAGRAM AZIMUTH & BUSUR BOLA' : 'GREAT-CIRCLE AZIMUTH DIAGRAM'}</Eyebrow>
              <h2 className="flex items-center gap-2 text-base font-bold text-text">
                <MapIcon className="h-4 w-4 text-accent" aria-hidden="true" />
                <span>
                  {activeLocation?.label ?? 'Origin'} → {isId ? "Ka'bah, Makkah" : "Ka'bah, Makkah"}
                </span>
              </h2>
            </div>
            <a
              href={osmUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-pill border border-border-input bg-surface-low px-3.5 text-xs font-semibold text-accent transition-colors hover:bg-surface-container"
            >
              <span>{isId ? 'Buka di OpenStreetMap' : 'Open in OpenStreetMap'}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          {/* Crisp equirectangular SVG great-circle diagram */}
          <div className="overflow-hidden rounded-lg border border-border mp-night">
            <svg
              viewBox={`0 0 ${mapWidth} ${mapHeight}`}
              className="h-auto w-full"
              role="img"
              aria-label={`${isId ? 'Jalur lingkaran besar dari' : 'Great-circle path from'} ${activeLocation?.label ?? 'origin'} ${isId ? 'ke Ka\'bah' : 'to Ka\'bah'}, ${qibla.bearingDegrees.toFixed(1)}°, ${Math.round(qibla.distanceKm)} km`}
            >
              {/* Graticule lines */}
              {[-60, -30, 0, 30, 60].map((lat) => {
                const { y } = projectEquirectangular(lat, 0, mapWidth, mapHeight);
                return (
                  <line
                    key={`lat-${lat}`}
                    x1="0"
                    y1={y}
                    x2={mapWidth}
                    y2={y}
                    className={lat === 0 ? 'stroke-border' : 'stroke-border/45'}
                    strokeDasharray={lat === 0 ? '4 4' : undefined}
                    strokeWidth="1"
                  />
                );
              })}
              {[-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150].map((lon) => {
                const { x } = projectEquirectangular(0, lon, mapWidth, mapHeight);
                return (
                  <line
                    key={`lon-${lon}`}
                    x1={x}
                    y1="0"
                    x2={x}
                    y2={mapHeight}
                    className={lon === 0 ? 'stroke-border' : 'stroke-border/40'}
                    strokeDasharray={lon === 0 ? '4 4' : undefined}
                    strokeWidth="1"
                  />
                );
              })}

              {/* Great-circle geodesic path segments */}
              {arcSegments.map((seg, idx) => {
                const d = seg
                  .map((pt, i) => {
                    const p = projectEquirectangular(pt.lat, pt.lon, mapWidth, mapHeight);
                    return `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
                  })
                  .join(' ');
                return (
                  <path
                    key={`seg-${idx}`}
                    d={d}
                    fill="none"
                    className="stroke-gold"
                    strokeWidth="2.5"
                    strokeDasharray="6 4"
                    strokeLinecap="round"
                  />
                );
              })}

              {/* True North arrow at user origin */}
              <line
                x1={userPt.x}
                y1={userPt.y}
                x2={userPt.x}
                y2={Math.max(18, userPt.y - 42)}
                className="stroke-accent"
                strokeWidth="2"
              />
              <polygon
                points={`${userPt.x},${Math.max(10, userPt.y - 48)} ${userPt.x - 4},${Math.max(18, userPt.y - 38)} ${userPt.x + 4},${Math.max(18, userPt.y - 38)}`}
                className="fill-accent"
              />
              <text
                x={userPt.x}
                y={Math.max(8, userPt.y - 52)}
                textAnchor="middle"
                className="fill-accent font-mono text-[10px] font-bold"
              >
                N
              </text>

              {/* Ka'bah destination marker */}
              <g transform={`translate(${kaabaPt.x}, ${kaabaPt.y})`}>
                <circle r="11" className="fill-gold/25 stroke-gold" strokeWidth="1.5" />
                <rect x="-5" y="-5" width="10" height="10" rx="1.5" className="fill-bg stroke-gold" strokeWidth="1.5" />
                <line x1="-5" y1="-2" x2="5" y2="-2" className="stroke-gold" strokeWidth="1.5" />
                <text
                  x="0"
                  y="24"
                  textAnchor="middle"
                  className="fill-gold font-sans text-[11px] font-bold"
                >
                  Ka&apos;bah
                </text>
              </g>

              {/* User origin marker */}
              <g transform={`translate(${userPt.x}, ${userPt.y})`}>
                <circle r="9" className="fill-accent/25 stroke-accent" strokeWidth="1.5" />
                <circle r="4" className="fill-accent" />
                <text
                  x="0"
                  y="22"
                  textAnchor="middle"
                  className="fill-text font-sans text-[11px] font-semibold"
                >
                  {activeLocation?.label ?? 'You'}
                </text>
              </g>

              {/* Inset True-North Bearing Rose (bottom-left) */}
              <g transform="translate(14, 186)">
                <rect
                  width="120"
                  height="120"
                  rx="14"
                  className="fill-surface/85 stroke-border"
                  strokeWidth="1"
                />
                <circle cx={roseCx} cy={roseCy} r={roseR} className="fill-none stroke-border" strokeWidth="1.5" />
                <text x={roseCx} y="16" textAnchor="middle" className="fill-text-muted font-mono text-[10px] font-bold">
                  N 0°
                </text>
                <line
                  x1={roseCx}
                  y1={roseCy}
                  x2={roseCx}
                  y2={roseCy - roseR}
                  className="stroke-text-muted/50"
                  strokeWidth="1"
                  strokeDasharray="3 2"
                />
                <line
                  x1={roseCx}
                  y1={roseCy}
                  x2={roseEndX}
                  y2={roseEndY}
                  className="stroke-gold"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx={roseEndX} cy={roseEndY} r="4" className="fill-gold" />
                <circle cx={roseCx} cy={roseCy} r="3" className="fill-accent" />
                <text
                  x={roseCx}
                  y="112"
                  textAnchor="middle"
                  className="fill-gold font-mono text-[11px] font-bold"
                >
                  {qibla.bearingDegrees.toFixed(1)}° {qibla.cardinal}
                </text>
              </g>
            </svg>
          </div>

          <p className="text-xs text-text-muted">
            {isId
              ? "Tip desktop: Arahkan diri menghadap Utara sejati (0°), lalu putar searah jarum jam sebesar "
              : 'Desktop tip: Face true North (0°), then rotate clockwise by '}
            <strong className="font-mono text-text mp-tabular">
              {qibla.bearingDegrees.toFixed(1)}° ({qibla.cardinal})
            </strong>
            {isId ? " menuju Ka'bah (21.4225° N, 39.8262° E)." : " toward the Ka'bah (21.4225° N, 39.8262° E)."}
          </p>
        </Card>
      )}

      {/* Calibration Modal */}
      <Modal
        open={calibrationOpen}
        onClose={() => setCalibrationOpen(false)}
        title={isId ? 'Kalibrasi Kompas (Angka 8)' : 'Compass Calibration (Figure-8)'}
        description={
          isId
            ? 'Jaga akurasi magnetometer dari gangguan medan magnet sekitar.'
            : 'Keep your magnetometer accurate by reducing local magnetic interference.'
        }
        closeLabel={t('common.close')}
      >
        <div className="space-y-4 text-sm text-text">
          <div className="flex items-center justify-center rounded-lg border border-border bg-surface-low p-6">
            <svg viewBox="0 0 220 100" className="h-24 w-48" aria-hidden="true">
              <path
                d="M 110 50 C 110 15, 30 15, 30 50 C 30 85, 110 85, 110 50 C 110 15, 190 15, 190 50 C 190 85, 110 85, 110 50"
                fill="none"
                className="stroke-accent"
                strokeWidth="4"
                strokeDasharray="8 6"
                strokeLinecap="round"
              />
              <circle cx="110" cy="50" r="7" className="fill-gold" />
            </svg>
          </div>
          <ol className="list-decimal space-y-2 pl-5 text-text-muted">
            <li>
              {isId
                ? 'Jauhkan ponsel dari benda logam, laptop, speaker, atau casing bermagnet.'
                : 'Move your device away from metal objects, laptops, speakers, or magnetic cases.'}
            </li>
            <li>
              {isId
                ? 'Gerakkan ponsel membentuk pola angka 8 secara perlahan sebanyak 3–5 kali.'
                : 'Slowly move your phone in a smooth Figure-8 pattern 3 to 5 times.'}
            </li>
            <li>
              {isId
                ? 'Pegang ponsel mendatar sejajar lantai untuk pembacaan arah yang optimal.'
                : 'Hold your device flat and level with the ground for the most stable reading.'}
            </li>
          </ol>
          <div className="flex items-center justify-end">
            <Button variant="primary" size="sm" onClick={() => setCalibrationOpen(false)}>
              {isId ? 'Mengerti' : 'Got it'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default QiblaPage;
