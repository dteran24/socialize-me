import {
  countLearnedNights,
  getNightKey,
  haversineMeters,
  HOME_RADIUS_METERS,
  isNighttimeHour,
  recordNightSample,
} from '@/domain/homeLearning';
import { NightLocationSample } from '@/types/models';

describe('homeLearning', () => {
  it('computes haversine distance accurately', () => {
    const a = { latitude: 37.7749, longitude: -122.4194 };
    expect(haversineMeters(a, a)).toBe(0);

    // ~0.001 degrees latitude is ~111 meters
    const b = { latitude: 37.7759, longitude: -122.4194 };
    const dist = haversineMeters(a, b);
    expect(dist).toBeGreaterThan(105);
    expect(dist).toBeLessThan(118);
  });

  it('classifies nighttime hours (22:00-06:59) and maps overnight readings to the same nightKey', () => {
    expect(isNighttimeHour(22)).toBe(true);
    expect(isNighttimeHour(23)).toBe(true);
    expect(isNighttimeHour(0)).toBe(true);
    expect(isNighttimeHour(6)).toBe(true);
    expect(isNighttimeHour(7)).toBe(false);
    expect(isNighttimeHour(14)).toBe(false);
    expect(isNighttimeHour(21)).toBe(false);

    const lateNight = new Date(2026, 11, 25, 23, 30, 0);
    const earlyMorning = new Date(2026, 11, 26, 2, 15, 0);
    const nextNight = new Date(2026, 11, 26, 22, 30, 0);

    expect(getNightKey(lateNight)).toBe('2026-12-25');
    expect(getNightKey(earlyMorning)).toBe('2026-12-25');
    expect(getNightKey(nextNight)).toBe('2026-12-26');
  });

  it('ignores daytime readings and low-accuracy (>100m) readings', () => {
    const daytime = recordNightSample([], {
      latitude: 37.7749,
      longitude: -122.4194,
      accuracy: 20,
      timestamp: new Date(2026, 11, 25, 14, 0, 0),
    });
    expect(daytime.accepted).toBe(false);
    expect(daytime.samples).toHaveLength(0);
    expect(daytime.learnedHome).toBeNull();

    const noisy = recordNightSample([], {
      latitude: 37.7749,
      longitude: -122.4194,
      accuracy: 150,
      timestamp: new Date(2026, 11, 25, 23, 0, 0),
    });
    expect(noisy.accepted).toBe(false);
    expect(noisy.samples).toHaveLength(0);
    expect(noisy.learnedHome).toBeNull();

    const negativeAcc = recordNightSample([], {
      latitude: 37.7749,
      longitude: -122.4194,
      accuracy: -1,
      timestamp: new Date(2026, 11, 25, 23, 0, 0),
    });
    expect(negativeAcc.accepted).toBe(false);
    expect(negativeAcc.samples).toHaveLength(0);

    const nanAcc = recordNightSample([], {
      latitude: 37.7749,
      longitude: -122.4194,
      accuracy: Number.NaN,
      timestamp: new Date(2026, 11, 25, 23, 0, 0),
    });
    expect(nanAcc.accepted).toBe(false);
    expect(nanAcc.samples).toHaveLength(0);
  });

  it('counts multiple readings on the same night as 1 night and does not lock in Home yet', () => {
    const first = recordNightSample([], {
      latitude: 37.7749,
      longitude: -122.4194,
      accuracy: 15,
      timestamp: new Date(2026, 11, 25, 23, 15, 0),
    });
    expect(first.accepted).toBe(true);
    expect(first.learnedNights).toBe(1);
    expect(first.learnedHome).toBeNull();

    const secondSameNight = recordNightSample(first.samples, {
      latitude: 37.775,
      longitude: -122.4193,
      accuracy: 20,
      timestamp: new Date(2026, 11, 26, 3, 0, 0),
    });
    expect(secondSameNight.accepted).toBe(true);
    expect(secondSameNight.learnedNights).toBe(1);
    expect(secondSameNight.learnedHome).toBeNull();
  });

  it('locks in Home centroid after 2 distinct nights clustered within 150m', () => {
    const night1 = recordNightSample([], {
      latitude: 37.7749,
      longitude: -122.4194,
      accuracy: 15,
      timestamp: new Date(2026, 11, 25, 23, 0, 0),
    });
    const night2 = recordNightSample(night1.samples, {
      latitude: 37.7751,
      longitude: -122.4192,
      accuracy: 15,
      timestamp: new Date(2026, 11, 26, 23, 30, 0),
    });

    expect(night2.accepted).toBe(true);
    expect(night2.learnedNights).toBe(2);
    expect(night2.learnedHome).not.toBeNull();
    expect(night2.learnedHome?.radiusMeters).toBe(HOME_RADIUS_METERS);
    expect(night2.learnedHome?.source).toBe('auto');
    expect(night2.learnedHome?.latitude).toBeCloseTo(37.775, 5);
    expect(night2.learnedHome?.longitude).toBeCloseTo(-122.4193, 5);
  });

  it('does not lock in Home when 2 distinct nights are 500m apart', () => {
    const night1 = recordNightSample([], {
      latitude: 37.7749,
      longitude: -122.4194,
      accuracy: 15,
      timestamp: new Date(2026, 11, 25, 23, 0, 0),
    });
    // ~0.0045 deg lat ~= 500m
    const night2 = recordNightSample(night1.samples, {
      latitude: 37.7794,
      longitude: -122.4194,
      accuracy: 15,
      timestamp: new Date(2026, 11, 26, 23, 0, 0),
    });

    expect(night2.learnedNights).toBe(1);
    expect(night2.learnedHome).toBeNull();
    expect(countLearnedNights(night2.samples)).toBe(1);
  });

  it('prunes samples older than 14 days before clustering', () => {
    const staleSample: NightLocationSample = {
      latitude: 37.7749,
      longitude: -122.4194,
      timestamp: new Date(2026, 11, 1, 23, 0, 0).toISOString(),
      nightKey: '2026-12-01',
    };
    const res = recordNightSample([staleSample], {
      latitude: 37.7749,
      longitude: -122.4194,
      accuracy: 15,
      timestamp: new Date(2026, 11, 25, 23, 0, 0),
    });

    expect(res.samples).toHaveLength(1);
    expect(res.learnedNights).toBe(1);
    expect(res.learnedHome).toBeNull();
  });
});
