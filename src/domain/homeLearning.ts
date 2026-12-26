import { HomeLocation, NightLocationSample } from '@/types/models';

export const HOME_RADIUS_METERS = 150;
export const REQUIRED_LEARNING_NIGHTS = 2;
export const MAX_LEARNING_ACCURACY_METERS = 100;
export const SAMPLE_RETENTION_DAYS = 14;
const MAX_STORED_SAMPLES = 20;
const EARTH_RADIUS_METERS = 6371000;

export interface LocationReading {
  latitude: number;
  longitude: number;
  accuracy?: number | null;
  timestamp: Date;
}

export interface RecordNightSampleResult {
  samples: NightLocationSample[];
  learnedHome: HomeLocation | null;
  learnedNights: number;
  accepted: boolean;
}

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function haversineMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h =
    sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;
  return 2 * EARTH_RADIUS_METERS * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function isNighttimeHour(localHour: number): boolean {
  return localHour >= 22 || localHour < 7;
}

function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getNightKey(date: Date): string {
  const adjusted = new Date(date.getTime());
  if (adjusted.getHours() < 7) {
    adjusted.setDate(adjusted.getDate() - 1);
  }
  return formatLocalDateKey(adjusted);
}

function findBestCluster(
  samples: NightLocationSample[],
  radiusMeters: number,
): { cluster: NightLocationSample[]; distinctNights: number } {
  let bestCluster: NightLocationSample[] = [];
  let bestDistinctNights = 0;

  for (const anchor of samples) {
    const members = samples.filter(
      (s) => haversineMeters(anchor, s) <= radiusMeters,
    );
    const distinctNights = new Set(members.map((m) => m.nightKey)).size;
    if (
      distinctNights > bestDistinctNights ||
      (distinctNights === bestDistinctNights &&
        members.length > bestCluster.length)
    ) {
      bestDistinctNights = distinctNights;
      bestCluster = members;
    }
  }

  return { cluster: bestCluster, distinctNights: bestDistinctNights };
}

export function countLearnedNights(
  samples: NightLocationSample[],
  radiusMeters: number = HOME_RADIUS_METERS,
): number {
  if (samples.length === 0) return 0;
  return findBestCluster(samples, radiusMeters).distinctNights;
}

export function recordNightSample(
  existingSamples: NightLocationSample[],
  reading: LocationReading,
): RecordNightSampleResult {
  const { latitude, longitude, accuracy, timestamp } = reading;
  const isValidCoords =
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

  if (!isValidCoords) {
    return {
      samples: existingSamples,
      learnedHome: null,
      learnedNights: countLearnedNights(existingSamples),
      accepted: false,
    };
  }

  if (
    accuracy !== undefined &&
    accuracy !== null &&
    (!Number.isFinite(accuracy) ||
      accuracy < 0 ||
      accuracy > MAX_LEARNING_ACCURACY_METERS)
  ) {
    return {
      samples: existingSamples,
      learnedHome: null,
      learnedNights: countLearnedNights(existingSamples),
      accepted: false,
    };
  }

  if (!isNighttimeHour(timestamp.getHours())) {
    return {
      samples: existingSamples,
      learnedHome: null,
      learnedNights: countLearnedNights(existingSamples),
      accepted: false,
    };
  }

  const retentionCutoffMs =
    timestamp.getTime() - SAMPLE_RETENTION_DAYS * 24 * 60 * 60 * 1000;
  const recentSamples = existingSamples.filter((s) => {
    const t = Date.parse(s.timestamp);
    return Number.isFinite(t) && t >= retentionCutoffMs;
  });

  const nightKey = getNightKey(timestamp);
  const newSample: NightLocationSample = {
    latitude,
    longitude,
    timestamp: timestamp.toISOString(),
    nightKey,
  };

  // Replace an existing sample from the same night within the same cluster
  const deduped = recentSamples.filter(
    (s) =>
      !(
        s.nightKey === nightKey &&
        haversineMeters(s, newSample) <= HOME_RADIUS_METERS
      ),
  );
  const nextSamples = [...deduped, newSample].slice(-MAX_STORED_SAMPLES);

  const { cluster, distinctNights } = findBestCluster(
    nextSamples,
    HOME_RADIUS_METERS,
  );

  if (distinctNights >= REQUIRED_LEARNING_NIGHTS && cluster.length > 0) {
    const avgLat =
      cluster.reduce((sum, s) => sum + s.latitude, 0) / cluster.length;
    const avgLng =
      cluster.reduce((sum, s) => sum + s.longitude, 0) / cluster.length;
    return {
      samples: nextSamples,
      learnedHome: {
        latitude: avgLat,
        longitude: avgLng,
        radiusMeters: HOME_RADIUS_METERS,
        source: 'auto',
        learnedAt: timestamp.toISOString(),
      },
      learnedNights: distinctNights,
      accepted: true,
    };
  }

  return {
    samples: nextSamples,
    learnedHome: null,
    learnedNights: distinctNights,
    accepted: true,
  };
}
