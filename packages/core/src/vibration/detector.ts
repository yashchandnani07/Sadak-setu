/**
 * Finds jolts in the phone's motion data.
 *
 * Ported to TypeScript from Dear Gormint's ImpactDetector.swift (rule v0.1),
 * Copyright (c) 2026 Pankaj Tanwar, MIT License. See THIRD_PARTY_NOTICES.md.
 * It is a rule with an adaptive noise floor, not a trained model.
 */
import type { LocationSample, MotionSample, VibrationEvent } from '../contracts';
import { classifyImpact } from './classify';

export interface DetectorConfig {
  calibrationSeconds: number;
  smoothing: number;
  minAcceleration: number;
  minJerk: number;
  noiseMultiplier: number;
  refractorySeconds: number;
  minSpeed: number;
  maxLocationAge: number;
  /** How much signal around the peak goes to classifyImpact, in seconds each side. */
  windowSeconds: number;
}

/** The original thresholds, tuned by the author for a phone mounted on a motorcycle. */
export const BIKE_CONFIG: DetectorConfig = {
  calibrationSeconds: 3,
  smoothing: 0.35,
  minAcceleration: 6.5,
  minJerk: 55,
  noiseMultiplier: 5,
  refractorySeconds: 0.65,
  minSpeed: 1.5,
  maxLocationAge: 5,
  windowSeconds: 0.6,
};

class NoiseEstimate {
  private mean = 0;
  private variance = 1;
  private started = false;
  private static readonly ALPHA = 0.015;

  threshold(multiplier: number): number {
    return this.mean + multiplier * Math.sqrt(Math.max(this.variance, 0.01));
  }

  add(value: number): void {
    if (!this.started) {
      this.mean = value;
      this.variance = 1;
      this.started = true;
      return;
    }
    const a = NoiseEstimate.ALPHA;
    const diff = value - this.mean;
    this.mean += a * diff;
    this.variance = (1 - a) * (this.variance + a * diff * diff);
  }
}

interface Pending {
  t: number;
  score: number;
  location: LocationSample | null;
}

/**
 * Feed samples in time order. An event is returned `windowSeconds` after the jolt,
 * because classifyImpact needs to see what happened just after it too.
 */
export class VibrationDetector {
  private previousT: number | null = null;
  private filtered = 0;
  private lastEventT = -Infinity;
  private readonly accelNoise = new NoiseEstimate();
  private readonly jerkNoise = new NoiseEstimate();
  private recent: MotionSample[] = [];
  private pending: Pending | null = null;
  private count = 0;

  constructor(
    private readonly config: DetectorConfig = BIKE_CONFIG,
    private readonly idPrefix = 'v',
  ) {}

  process(sample: MotionSample, location: LocationSample | null): VibrationEvent | null {
    const c = this.config;
    this.recent.push(sample);
    const oldest = sample.t - c.windowSeconds * 2;
    while (this.recent.length && this.recent[0]!.t < oldest) this.recent.shift();

    const finished = this.finishPending(sample.t);
    this.detect(sample, location);
    return finished;
  }

  /** Call when the ride stops so a jolt in the last half second is not lost. */
  flush(): VibrationEvent | null {
    return this.finishPending(Infinity);
  }

  private finishPending(now: number): VibrationEvent | null {
    const p = this.pending;
    if (!p || now - p.t < this.config.windowSeconds) return null;
    this.pending = null;
    const window = this.recent.filter((s) => Math.abs(s.t - p.t) <= this.config.windowSeconds);
    this.count += 1;
    return {
      id: `${this.idPrefix}-${this.count}`,
      t: p.t,
      lat: p.location?.lat ?? null,
      lng: p.location?.lng ?? null,
      speed: p.location?.speed ?? null,
      score: p.score,
      kind: classifyImpact(window),
    };
  }

  private detect(sample: MotionSample, location: LocationSample | null): void {
    const c = this.config;
    if (this.previousT === null) {
      this.previousT = sample.t;
      this.filtered = sample.vertical;
      return;
    }
    const dt = sample.t - this.previousT;
    this.previousT = sample.t;
    if (dt <= 0.002 || dt >= 0.1) {
      this.filtered = sample.vertical;
      return;
    }

    const next = c.smoothing * sample.vertical + (1 - c.smoothing) * this.filtered;
    const jerk = Math.abs((next - this.filtered) / dt);
    this.filtered = next;
    const accel = Math.abs(next);

    const accelLimit = Math.max(c.minAcceleration, this.accelNoise.threshold(c.noiseMultiplier));
    const jerkLimit = Math.max(c.minJerk, this.jerkNoise.threshold(c.noiseMultiplier));
    const calibrating = sample.t < c.calibrationSeconds;
    const tooSoon = sample.t - this.lastEventT < c.refractorySeconds;
    const stationary = location?.speed != null && location.speed < c.minSpeed;

    const isJolt = !calibrating && !tooSoon && !stationary && accel >= accelLimit && jerk >= jerkLimit;
    if (!isJolt) {
      if (calibrating || (accel < accelLimit && jerk < jerkLimit)) {
        this.accelNoise.add(accel);
        this.jerkNoise.add(jerk);
      }
      return;
    }

    this.lastEventT = sample.t;
    const raw = 25 * (accel / accelLimit) + 20 * (jerk / jerkLimit);
    const fresh = location && Math.abs(sample.t - location.t) <= c.maxLocationAge ? location : null;
    this.pending = {
      t: sample.t,
      score: Math.min(100, Math.max(1, Math.round(raw))),
      location: fresh,
    };
  }
}
