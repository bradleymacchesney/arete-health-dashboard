import { seq, today } from './model.js';

/**
 * Deterministic synthetic records. They are not measurements from a person,
 * imported from Fitbit, or based on the production application's stored data.
 */
export function createDemoData(end = today(), length = 95) {
  const rows = {};
  seq(end, length).forEach((day, i) => {
    const coffee = [10, 12, 15, 17, 14, 9, 13][i % 7];
    const previousCoffee = [10, 12, 15, 17, 14, 9, 13][(i + 6) % 7];
    const sleep = Math.round(450 - 5.5 * (previousCoffee - 12) + 32 * Math.sin(i * 1.44));
    const awake = 17 + i % 13;
    const deep = Math.round(sleep * 0.21);
    const rem = Math.round(sleep * 0.23);
    const light = sleep - deep - rem;
    const trained = i % 7 === 0 || i % 7 === 2 || i % 7 === 4 || i % 7 === 5;
    const workoutCalories = trained ? 230 + (i % 5) * 29 : 0;
    const type = i % 2 === 0 ? 'Weights' : 'Cardio';
    const stageA = Math.round(light * .23), stageB = Math.round(light * .34);
    const remA = Math.round(rem * .4), deepA = Math.round(deep * .62);
    rows[day] = {
      coffee, cups: 1 + i % 3, first: 8 + i % 3, last: 19 + i % 3,
      alcohol: i % 7 === 0 ? 1 : 0, weed: 0,
      Mood: Math.max(1, Math.min(10, Math.round(6.5 + 1.8 * Math.sin(i * .8)))),
      Energy: Math.max(1, Math.min(10, Math.round(sleep / 60 + Math.cos(i)))),
      Anxiety: 2 + i % 4, Stress: 3 + i % 4,
      Workout: trained ? 1 : 0,
      ...(trained ? {'Workout type': type} : {}),
      fitbitMinutes: sleep,
      auto: {
        heart: Math.round(64 + 3.5 * Math.sin(i * .32)),
        hrv: Math.round(46 + 7 * Math.cos(i * .71)),
        burn: Math.round(2050 + 150 * Math.cos(i * .8) + workoutCalories),
        steps: Math.round(7200 + 2000 * Math.sin(i * .91) + (trained ? 1200 : 0)),
        weight: Math.round((181 - i * .015 + .6 * Math.sin(i * .8)) * 10) / 10,
        bed: 22.5 + (i % 5) / 4, wake: 7.25 + (i % 3) / 4,
        light, rem, deep, awake,
        active: 21 + i % 43, distance: 3.5 + (i % 10) / 3,
        moderate: 20 + i % 25, vigorous: trained ? 14 + i % 8 : 2, peak: trained ? i % 6 : 0,
        ...(trained ? {Workout: 1, training: [type === 'Weights' ? 'strength training' : 'running'], WorkoutMinutes: 40 + i % 4 * 10, WorkoutHour: 17 + i % 3 / 2, WorkoutCalories: workoutCalories} : {}),
        stages: [['LIGHT',stageA],['DEEP',deepA],['REM',remA],['LIGHT',stageB],['AWAKE',awake],['DEEP',deep-deepA],['REM',rem-remA],['LIGHT',light-stageA-stageB]],
        hourly: Array.from({length: 24}, (_, j) => Math.round(68 + 9 * Math.cos(j * .8) + (trained && (j === 17 || j === 18) ? 46 : 0))),
      }
    };
  });
  return rows;
}
