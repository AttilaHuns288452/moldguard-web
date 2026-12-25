import test from 'node:test'
import assert from 'node:assert/strict'
import {
  LAB_PRESETS,
  SHOWER_SPIKE_PRESET,
  TREND_DAYS_SAMPLE,
  bandForScore,
  build48HourCurve,
  calcDewPoint,
  calcDewSpread,
  evaluateRoomFit,
  scoreAt,
  simulateRoomRisk,
} from './riskModel'

test('calcDewPoint and calcDewSpread produce accurate Magnus-Tetens values', () => {
  const dp = calcDewPoint(28, 55)
  assert.ok(dp > 17.5 && dp < 18.8, `Expected ~18.1°C, got ${dp}`)
  assert.equal(calcDewPoint(25, 100), 25)
  assert.equal(calcDewSpread(25, 100), 0)
  assert.equal(calcDewSpread(28, 55), Number((28 - dp).toFixed(1)))

  for (let rh = 35; rh < 95; rh++) {
    assert.ok(
      calcDewSpread(28, rh + 1) <= calcDewSpread(28, rh),
      `dewSpread increased from ${rh}% to ${rh + 1}%`,
    )
  }
})

test('canonical presets land in expected qualitative bands through one unified model', () => {
  const bedroom = simulateRoomRisk(55, 28, 2, 'Bedroom')
  assert.equal(bedroom.index, 38)
  assert.equal(bedroom.band, 'Safe')
  assert.equal(bedroom.tankStatus, 'Standby')
  assert.equal(bedroom.dewSpreadC, 9.9)

  const bathroom = simulateRoomRisk(71, 29, 9, 'Bathroom')
  assert.equal(bathroom.band, 'Watch')
  assert.equal(bathroom.dehumidifier, 'Monitoring')
  assert.equal(bathroom.tankStatus, 'Monitoring')

  const closet = simulateRoomRisk(79, 29, 26, 'Closet')
  assert.equal(closet.band, 'Act')
  assert.equal(closet.dehumidifier, 'Active drying')
  assert.equal(closet.tankStatus, 'Active collection')

  const basement = simulateRoomRisk(86, 23, 41, 'Basement')
  assert.equal(basement.index, 93)
  assert.equal(basement.band, 'Act')
  assert.equal(basement.dehumidifier, 'Active drying')
  assert.equal(basement.tankStatus, 'Active collection')
})

test('dry and mild air never escalate into Watch or Act even after 48 hours', () => {
  const dry48 = simulateRoomRisk(45, 28, 48)
  assert.equal(dry48.band, 'Safe')
  assert.equal(dry48.dehumidifier, 'Standby')

  const mild48 = simulateRoomRisk(60, 28, 48)
  assert.equal(mild48.band, 'Safe')

  const borderline48 = simulateRoomRisk(63, 28, 48)
  assert.equal(borderline48.band, 'Watch')
  assert.notEqual(borderline48.band, 'Act')
})

test('short hot shower spike stays in Watch instead of triggering active drying', () => {
  const spike = simulateRoomRisk(
    SHOWER_SPIKE_PRESET.rh,
    SHOWER_SPIKE_PRESET.temp,
    SHOWER_SPIKE_PRESET.hours,
    SHOWER_SPIKE_PRESET.label,
  )
  assert.equal(spike.basicSwitchOn, true)
  assert.equal(spike.band, 'Watch')
  assert.equal(spike.dehumidifier, 'Monitoring')
  assert.equal(spike.falseTriggerPrevented, true)
  assert.equal(spike.tankStatus, 'Monitoring')
  assert.equal(SHOWER_SPIKE_PRESET.roomName, 'Bathroom')
})

test('scoreAt is exhaustively monotonic across RH and hours with smooth temperature steps', () => {
  for (let temp = 16; temp <= 38; temp++) {
    for (let hours = 1; hours <= 48; hours++) {
      for (let rh = 35; rh < 95; rh++) {
        const a = scoreAt(rh, temp, hours)
        const b = scoreAt(rh + 1, temp, hours)
        assert.ok(b >= a, `RH drop at temp=${temp}, h=${hours}, rh=${rh}: ${a} -> ${b}`)
      }
    }
    for (let rh = 35; rh <= 95; rh++) {
      for (let hours = 1; hours < 48; hours++) {
        const a = scoreAt(rh, temp, hours)
        const b = scoreAt(rh, temp, hours + 1)
        assert.ok(b >= a, `Hour drop at temp=${temp}, rh=${rh}, h=${hours}: ${a} -> ${b}`)
      }
    }
  }

  for (let rh = 35; rh <= 95; rh++) {
    for (let hours = 1; hours <= 48; hours++) {
      for (let temp = 16; temp < 38; temp++) {
        const jump = Math.abs(scoreAt(rh, temp + 1, hours) - scoreAt(rh, temp, hours))
        assert.ok(jump <= 2, `Temperature cliff at rh=${rh}, h=${hours}, temp=${temp}: jump=${jump}`)
      }
    }
  }

  const curve = build48HourCurve(74, 27)
  assert.equal(curve.length, 25)
  for (let i = 1; i < curve.length; i++) {
    assert.ok(curve[i].sc >= curve[i - 1].sc)
  }
  assert.equal(bandForScore(49), 'Safe')
  assert.equal(bandForScore(50), 'Watch')
  assert.equal(bandForScore(75), 'Act')
})

test('nudging any preset by +-1% RH, +-1C, or +-1h causes zero discontinuity jumps', () => {
  for (const p of LAB_PRESETS) {
    const base = simulateRoomRisk(p.rh, p.temp, p.hours, p.label)
    const rhUp = simulateRoomRisk(Math.min(95, p.rh + 1), p.temp, p.hours)
    const rhDown = simulateRoomRisk(Math.max(35, p.rh - 1), p.temp, p.hours)
    const hrUp = simulateRoomRisk(p.rh, p.temp, Math.min(48, p.hours + 1))
    const hrDown = simulateRoomRisk(p.rh, p.temp, Math.max(1, p.hours - 1))
    const tUp = simulateRoomRisk(p.rh, Math.min(38, p.temp + 1), p.hours)
    const tDown = simulateRoomRisk(p.rh, Math.max(16, p.temp - 1), p.hours)

    assert.ok(rhUp.index >= base.index && rhUp.index - base.index <= 4, `${p.label} rh+1 jump`)
    assert.ok(rhDown.index <= base.index && base.index - rhDown.index <= 4, `${p.label} rh-1 jump`)
    assert.ok(hrUp.index >= base.index && hrUp.index - base.index <= 4, `${p.label} h+1 jump`)
    assert.ok(hrDown.index <= base.index && base.index - hrDown.index <= 4, `${p.label} h-1 jump`)
    assert.ok(Math.abs(tUp.index - base.index) <= 2, `${p.label} t+1 jump`)
    assert.ok(Math.abs(tDown.index - base.index) <= 2, `${p.label} t-1 jump`)
    assert.ok(rhUp.dewSpreadC <= base.dewSpreadC, `${p.label} rh+1 dewSpread went up`)
    assert.ok(rhDown.dewSpreadC >= base.dewSpreadC, `${p.label} rh-1 dewSpread went down`)
  }
})

test('TREND_DAYS_SAMPLE matches scoreAt and evaluateRoomFit classifies scope honestly', () => {
  for (const pt of TREND_DAYS_SAMPLE) {
    assert.equal(pt.risk, scoreAt(pt.rh, 27, pt.hours))
    assert.equal(pt.band, bandForScore(pt.risk))
  }

  const fit = evaluateRoomFit('bathroom', 'small', 'no')
  assert.equal(fit.key, 'fit')
  assert.equal(fit.title, 'Fits single-room scope')
  assert.equal(evaluateRoomFit('closet', 'small', 'unsure').key, 'fit')
  assert.equal(evaluateRoomFit('open-plan', 'small', 'no').key, 'outside')
  assert.equal(evaluateRoomFit('bedroom', 'large', 'no').key, 'outside')
  assert.equal(evaluateRoomFit('bathroom', 'small', 'yes').key, 'remediate')
})
