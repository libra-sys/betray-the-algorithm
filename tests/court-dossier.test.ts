import test from 'node:test';
import assert from 'node:assert/strict';
import { Arena3DCombat } from '../src/arena3d-engine';
import { applyCourtAction, courtEnding } from '../src/court-dossier';
import type { NpcRuleDecision } from '../src/npc-memory';
const decision = (role: NpcRuleDecision['role'], action: NpcRuleDecision['action'], trust = 100): NpcRuleDecision => ({ role, action, allowed: true, reason: 'test', relation: { trust, alert: 20, pressure: 0 } });
test('world dossier rechecks ownership, thresholds, actual authorization, duplication and immutable settlement', () => {
  const g = new Arena3DCombat({ playMode: 'duel', campaign: true }), hp = g.bossHp;
  assert.equal(applyCourtAction(g, 'play', 'share_clue', decision('zero','share_clue')).applied,false);
  assert.equal(applyCourtAction(g, 'play', 'share_clue', decision('archivist','share_clue',47)).applied,false);
  assert.equal(applyCourtAction(g, 'menu', 'share_clue', decision('archivist','share_clue')).applied,true);
  assert.equal(applyCourtAction(g, 'play', 'accept_review', decision('oracle','accept_review')).applied,false);
  g.protocol.authorizations=1;
  assert.equal(applyCourtAction(g, 'play', 'accept_review', decision('oracle','accept_review')).applied,true);
  assert.equal(applyCourtAction(g, 'play', 'accept_review', decision('oracle','accept_review')).applied,false);
  assert.equal(g.protocol.authorizations,1);assert.equal(g.bossHp,hp);
  assert.match(courtEnding(g.courtRecord),/公开复核/);
  assert.equal(applyCourtAction(g, 'summary', 'pledge_change', decision('zero','pledge_change')).applied,false);
  assert.deepEqual(new Arena3DCombat().courtRecord,{archiveClue:false,reviewAccepted:false,pledgeRecorded:false});
});
test('dossier never wins a campaign; public review ending is composed only at actual exit', () => {
  const g = new Arena3DCombat({ playMode: 'duel', campaign: true });
  g.courtRecord={archiveClue:true,reviewAccepted:true,pledgeRecorded:true};g.step();assert.equal(g.result,null);
  // Controlled engine fixture verifies settlement composition, not natural play.
  g.protocol.authorizations=3;g.bossHp=0;g.playerPosition={x:0,z:-12.1};
  Reflect.set(g,'coreDefeatedAt',g.tick-100);g.step();
  assert.equal(g.result,'win');assert.match(g.summary,/公开复核/);
  const failed = new Arena3DCombat({ playMode: 'duel', campaign: true });failed.courtRecord={...g.courtRecord};failed.hp=0;failed.step();
  assert.equal(failed.result,'lose');assert.doesNotMatch(failed.summary,/公开复核/);
});
