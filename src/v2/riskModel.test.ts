import test from 'node:test'
import assert from 'node:assert/strict'
import { RISK_SCENARIOS } from '../content'
import {
  SHOWER_SPIKE_PRESET,
  bandForScore,
  build48HourCurve,
  calcDewPoint,
  evaluateRoomFit,
  scoreAt,
  simulateRoomRisk,
} from './riskModel'

test('calcDewPoint produces realistic indoor dew-point temperatures', () => {
  const dp = calcDewPoint(28, 55)
  assert.ok(dp > 17.5 && dp < 18.8, `Expected ~18.1°C, got ${dp}`)
  const saturated = calcDewPoint(25, 100)
  assert.equal(saturated, 25)
})

test('simulateRoomRisk preserves canonical RISK_SCENARIOS values exactly', () => {
  for (const s of RISK_SCENARIOS) {
    const res = simulateRoomRisk(s.rh, s.temp, s.hours, s.label)
    assert.equal(res.index, s.index, `${s.label} index mismatch`)
    assert.equal(res.band, s.band, `${s.label} band mismatch`)
    assert.equal(res.dewMargin, s.dew, `${s.label} dew margin mismatch`)
  }
})

test('short hot shower spike avoids unnecessary dehumidifier activation compared to 65% switch', () => {
  const spike = simulateRoomRisk(
    SHOWER_SPIKE_PRESET.rh,
    SHOWER_SPIKE_PRESET.temp,
    SHOWER_SPIKE_PRESET.hours,
  )
  assert.equal(spike.basicSwitchOn, true)
  assert.equal(spike.band, 'Watch')
  assert.equal(spike.dehumidifier, 'Monitoring')
  assert.equal(spike.falseTriggerPrevented, true)
  assert.equal(spike.estTankDays, 'Standby')
})

test('sustained damp crosses into Act band with active drying and tank runtime estimate', () => {
  const sustained = simulateRoomRisk(82, 29, 28)
  assert.equal(sustained.band, 'Act')
  assert.equal(sustained.dehumidifier, 'Active drying')
  assert.notEqual(sustained.estTankDays, 'Standby')
})

test('48-hour risk curve is monotonically non-decreasing over duration', () => {
  const curve = build48HourCurve(74, 27)
  assert.equal(curve.length, 25)
  for (let i = 1; i < curve.length; i++) {
    assert.ok(
      curve[i].sc >= curve[i - 1].sc,
      `Curve dipped at ${curve[i].hr}h: ${curve[i].sc} < ${curve[i - 1].sc}`,
    )
  }
  assert.equal(bandForScore(49), 'Safe')
  assert.equal(bandForScore(50), 'Watch')
  assert.equal(bandForScore(75), 'Act')
  assert.ok(scoreAt(40, 22, 1) < scoreAt(85, 28, 36))
})

test('evaluateRoomFit classifies small enclosed, large/open-plan, and visible mold honestly', () => {
  assert.equal(evaluateRoomFit('bathroom', 'small', 'no').key, 'fit')
  assert.equal(evaluateRoomFit('closet', 'small', 'unsure').key, 'fit')
  assert.equal(evaluateRoomFit('open-plan', 'small', 'no').key, 'outside')
  assert.equal(evaluateRoomFit('bedroom', 'large', 'no').key, 'outside')
  assert.equal(evaluateRoomFit('bathroom', 'small', 'yes').key, 'remediate')
})
