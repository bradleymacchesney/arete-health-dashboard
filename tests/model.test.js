import test from 'node:test';
import assert from 'node:assert/strict';
import {burnInfo, projectBurn, calculate, pairs, corr, seq, linePath, workoutType} from '../src/model.js';
import {createDemoData} from '../src/demoData.js';

test('manual workouts count once, even after a late wearable sync', () => {
  assert.equal(burnInfo({auto:{burn:2200},WorkoutCalories:350}).value,2550);
  assert.equal(burnInfo({auto:{burn:2550,Workout:1,WorkoutCalories:350},WorkoutCalories:350}).value,2550);
});
test('workout-only calories are marked partial', () => {
  assert.deepEqual(burnInfo({WorkoutCalories:350}),{value:350,source:'Check-in · workout only',partial:true});
});
test('forecast separates typical workout expenditure from baseline', () => {
  const rows = {'2026-04-01':{auto:{burn:2250}},'2026-04-02':{auto:{burn:2600,Workout:1,WorkoutCalories:350}},'2026-04-03':{WorkoutCalories:350}};
  assert.equal(projectBurn(rows,'2026-04-03'),2600);
  assert.equal(rows['2026-04-03'].burn,undefined);
});
test('sleep on wake date pairs with coffee from the preceding day', () => {
  const records={'2026-04-01':{coffee:14},'2026-04-02':{coffee:18,fitbitMinutes:480},'2026-04-03':{fitbitMinutes:360}};
  const values = pairs(calculate(records),seq('2026-04-03',3),'coffee','sleep',1);
  assert.deepEqual(values.map(({a,b})=>[a,b]),[[14,8],[18,6]]);
});
test('correlation returns null for insufficient or constant inputs', () => {
  assert.equal(corr([{a:1,b:2},{a:2,b:4}]),null);
  assert.equal(corr([{a:1,b:1},{a:1,b:2},{a:1,b:3}]),null);
  assert.equal(corr([{a:1,b:3},{a:2,b:2},{a:3,b:1}]),-1);
});
test('chart path bridges missing data but retains the actual x positions', () => {
  assert.equal(linePath([1,null,3],x=>x*10,y=>y),'M0 1 L20 3');
});
test('workout type recognizes combined activity', () => {
  assert.equal(workoutType(['strength training','running']),'Both');
});
test('synthetic generator is deterministic, complete and internally consistent', () => {
  const data=createDemoData('2026-04-15');
  assert.equal(Object.keys(data).length,95);
  assert.deepEqual(data,createDemoData('2026-04-15'));
  for (const row of Object.values(data)) {
    assert.equal(row.fitbitMinutes,row.auto.light+row.auto.deep+row.auto.rem);
    assert.equal(row.auto.stages.reduce((n,[s,m])=>n+(s==='AWAKE'?0:m),0),row.fitbitMinutes);
  }
  assert.ok(Number.isFinite(calculate(data)['2026-04-15'].recovery));
});
