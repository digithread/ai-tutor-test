/* 漢字の復習（忘却曲線）の計算。画面に依存しない部分。
   決まりは本番の month.html と同じ：間かく 1・3・7・14・30日（段階0〜4）。
   ・できた（○）… はじめての字は3日後、復習なら次の段階へ（間かくがのびる）
   ・少しまちがえた（△）… はじめての字は1日後、復習なら同じ段階のまま
   ・できなかった（×）… 段階0にもどして1日後
   ・段階3（7日後の復習）まで進んだら「おぼえた」
   記録の形は ai-tutor/supabase/03_review_cards.sql の card_states / card_reviews と同じ項目。 */
(function (root) {
  'use strict';
  var IV = [1, 3, 7, 14, 30], DONE_STAGE = 3, REV_CAP = 10;
  var HIST = { ok: '○', hint: '△', ng: '×' };
  var STATUS_NAME = { new: '未出題', weak: '苦手', learn: '練習中', done: '習得済み' };
  var RES_NAME = { ok: 'できた', hint: '少し間違えた', ng: 'できなかった' };

  function pad2(n) { return String(n).padStart(2, '0'); }
  function ymd(dt) { return dt.getFullYear() + '-' + pad2(dt.getMonth() + 1) + '-' + pad2(dt.getDate()); }
  function addDays(s, n) { var a = s.split('-').map(Number), t = new Date(Date.UTC(a[0], a[1] - 1, a[2] + n)); return t.getUTCFullYear() + '-' + pad2(t.getUTCMonth() + 1) + '-' + pad2(t.getUTCDate()); }
  function diffDays(a, b) { function p(s) { var x = s.split('-').map(Number); return Date.UTC(x[0], x[1] - 1, x[2]); } return Math.round((p(b) - p(a)) / 864e5); }

  function blankState() { return { stage: 0, due: null, reps: 0, ok: 0, hint: 0, ng: 0, lapses: 0, last: null, first: null, lastDate: null, hist: '' }; }
  function status(st) { if (!st || !st.reps) return 'new'; if (st.last === 'ng') return 'weak'; if (st.stage >= DONE_STAGE) return 'done'; return 'learn'; }

  /* 結果で次の復習日を決める（month.html の schedule と同じ） */
  function schedule(st, res, kind, date) {
    st.reps++; st.lastDate = date; if (!st.first) st.first = date; st.last = res; st.hist = (st.hist + HIST[res]).slice(-14);
    if (res === 'ok') { st.ok++; st.stage = kind === 'new' ? 1 : Math.min(st.stage + 1, IV.length - 1); }
    else if (res === 'hint') { st.hint++; if (kind === 'new') st.stage = 0; }
    else { st.ng++; if (kind !== 'new') st.lapses++; st.stage = 0; }
    st.due = addDays(date, IV[st.stage]);
    return st;
  }

  /* 今日の復習：期限が来た字。苦手（×）を先に、次に期限の古い順。1日 REV_CAP 字まで */
  function dueList(cards, today, chars) {
    var list = (chars || Object.keys(cards)).filter(function (c) { var s = cards[c]; return s && s.due && s.due <= today && s.lastDate !== today; });
    list.sort(function (a, b) {
      var A = cards[a], B = cards[b];
      var wa = A.last === 'ng' ? 0 : 1, wb = B.last === 'ng' ? 0 : 1;
      if (wa !== wb) return wa - wb;
      return A.due < B.due ? -1 : A.due > B.due ? 1 : 0;
    });
    return { list: list.slice(0, REV_CAP), total: list.length };
  }
  function nextDue(cards, today) {
    var d = null; Object.keys(cards).forEach(function (c) { var s = cards[c]; if (s.due && s.due > today && (!d || s.due < d)) d = s.due; });
    return d;
  }

  /* 本番の記録と同じ形で書き出す（科目は国語、card_id は ja.kanji.字） */
  function exportRows(cards, log) {
    var cs = Object.keys(cards).map(function (c) {
      var s = cards[c];
      return { card_id: 'ja.kanji.' + c, subject: 'japanese', status: status(s), stage: s.stage, interval_days: IV[s.stage], due_on: s.due, reps: s.reps,
        ok_count: s.ok, hint_count: s.hint, ng_count: s.ng, lapses: s.lapses, last_result: s.last, first_seen_on: s.first, last_seen_on: s.lastDate, history: s.hist };
    });
    var rv = (log || []).map(function (l) {
      return { card_id: 'ja.kanji.' + l.c, subject: 'japanese', study_date: l.date, kind: l.kind, result: l.res, hints: l.hints || 0, wrong: l.wrong || 0,
        stage_after: l.stage_after, due_after: l.due_after, simulated: !!l.sim, answered_at: l.at };
    });
    return { format: 'ai-tutor-kanji-v1', exported_at: new Date().toISOString(), intervals_days: IV, card_states: cs, card_reviews: rv };
  }

  var api = { IV: IV, DONE_STAGE: DONE_STAGE, REV_CAP: REV_CAP, HIST: HIST, STATUS_NAME: STATUS_NAME, RES_NAME: RES_NAME, ymd: ymd, addDays: addDays, diffDays: diffDays,
    blankState: blankState, status: status, schedule: schedule, dueList: dueList, nextDue: nextDue, exportRows: exportRows };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KanjiReview = api;
})(this);
