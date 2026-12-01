import test from 'node:test';
import assert from 'node:assert/strict';
import { createGameAudio, syncGameAudio, type AudioGameFrame, type AudioCue } from '../src/game-audio';
test('audio construction has no device side effects, settings clamp, and disposal works before unlock', async () => {
  const audio = createGameAudio(); assert.equal(audio.diagnostics().state, 'locked'); assert.equal(audio.diagnostics().activeVoices, 0);
  assert.equal(audio.captureStream(), null);
  audio.setVolume('master', 0); audio.setVolume('music', 5); audio.setVolume('sfx', Number.NaN);
  assert.equal(audio.diagnostics().volumes.master, 0); assert.equal(audio.diagnostics().volumes.music, 1); assert.equal(audio.diagnostics().volumes.sfx, 0);
  await audio.setPaused(true); assert.equal(audio.diagnostics().paused, true); await audio.dispose(); assert.equal(await audio.unlock(), false);
});

test('full heavy preparation sounds once per real hold, never once per render', () => {
  const audio = createGameAudio(), cues: AudioCue[] = []; audio.play = cue => { cues.push(cue); };
  const frame: AudioGameFrame = { scene: 'combat', tick: 10, paused: false, hp: 120, bossHp: 4200, maxBossHp: 4200, heavyChargeLevel: .5, combatLog: [], protocolEvents: [] };
  syncGameAudio(audio, frame); frame.heavyChargeLevel = 1; frame.tick++;
  syncGameAudio(audio, frame); syncGameAudio(audio, frame); assert.deepEqual(cues, ['charge-ready']);
  frame.heavyChargeLevel = 0; frame.tick++; syncGameAudio(audio, frame);
  frame.heavyChargeLevel = 1; frame.tick++; syncGameAudio(audio, frame);
  assert.deepEqual(cues, ['charge-ready', 'charge-ready']);
});
test('adapter emits actual hit/miss/defense/proof cues once across renders and moving history windows', () => {
  const audio = createGameAudio(), cues: AudioCue[] = []; audio.play = cue => { cues.push(cue); };
  const frame: AudioGameFrame = { scene: 'combat', tick: 80, paused: false, hp: 120, bossHp: 4200, maxBossHp: 4200, combatLog: [], protocolEvents: [] };
  const combat = Array.from({ length: 80 }, (_, i) => ({ tick: i + 1, kind: 'impact', moveId: 'light1', hit: true }));
  frame.combatLog = combat; syncGameAudio(audio, frame); assert.equal(cues.length, 80);
  syncGameAudio(audio, frame); assert.equal(cues.length, 80);
  frame.tick = 81; frame.combatLog = [...combat, { tick: 81, kind: 'impact', moveId: 'light1', hit: false }]; syncGameAudio(audio, frame);
  assert.equal(cues.length, 81); assert.equal(cues.at(-1), 'miss');
  frame.tick = 82; frame.combatLog = [...frame.combatLog, { tick: 82, kind: 'parry', moveId: 'parry', hit: false }];
  frame.protocolEvents = [{ id: 1, tick: 82, kind: 'proof' }, { id: 2, tick: 82, kind: 'verdict' }]; syncGameAudio(audio, frame);
  assert.deepEqual(cues.slice(-3), ['parry', 'proof', 'verdict']); syncGameAudio(audio, frame); assert.equal(cues.length, 84);
});
test('pause prevents cue playback and new game tick resets adapter identities', () => {
  const audio = createGameAudio(), cues: AudioCue[] = []; audio.play = cue => { cues.push(cue); };
  const frame: AudioGameFrame = { scene: 'combat', tick: 10, paused: true, hp: 120, bossHp: 4200, maxBossHp: 4200, combatLog: [{ tick: 10, kind: 'hit' }], protocolEvents: [] };
  syncGameAudio(audio, frame); assert.deepEqual(cues, []); frame.paused = false; syncGameAudio(audio, frame); assert.deepEqual(cues, ['hurt']);
  frame.tick = 1; frame.combatLog = [{ tick: 1, kind: 'guard' }]; syncGameAudio(audio, frame); assert.deepEqual(cues, ['hurt', 'guard']);
});

test('real heavy and ultimate impacts, utility fields, and frozen warnings keep distinct deduplicated cues', () => {
  const audio = createGameAudio(), cues: AudioCue[] = []; audio.play = cue => { cues.push(cue); };
  const frame: AudioGameFrame = { scene: 'combat', tick: 10, paused: false, hp: 120, bossHp: 4200, maxBossHp: 4200, combatLog: [{ tick: 10, kind: 'impact', moveId: 'charged-heavy', hit: true }], protocolEvents: [{ id: 1, tick: 10, kind: 'record' }], enemyTelegraph: { id: 'plan-1-hit-0', time: 40, parryable: true } };
  syncGameAudio(audio, frame); syncGameAudio(audio, frame); assert.deepEqual(cues, ['warning', 'heavy-hit', 'record']);
  frame.tick++; frame.enemyTelegraph = { id: 'plan-1-hit-1', time: 70, parryable: false };
  frame.combatLog = [{ tick: 11, kind: 'impact', moveId: 'ultimate', hit: true }]; frame.protocolEvents = [{ id: 2, tick: 11, kind: 'veil' }];
  syncGameAudio(audio, frame); assert.deepEqual(cues.slice(-3), ['danger', 'ultimate-hit', 'veil']);
  frame.tick++; frame.combatLog = [{ tick: 12, kind: 'impact', moveId: 'ultimate', hit: false }]; frame.protocolEvents = [];
  syncGameAudio(audio, frame); assert.equal(cues.at(-1), 'miss');
  frame.tick = 100; frame.enemyTelegraph = { id: 'stale', time: 99, parryable: false }; frame.combatLog = [];
  syncGameAudio(audio, frame); assert.equal(cues.length, 7);
});
