/* Interactive demos for read.html.
   Each <div class="demo" data-demo="name"></div> is mounted by the matching function below.
   Motion only happens when the reader presses Play or Step. */
(function () {
  'use strict';
  const S = window.Study;
  const esc = S.esc;
  const T = ['var(--t0)', 'var(--t1)', 'var(--t2)', 'var(--t3)'];
  const tc = k => T[k % 4];
  let uid = 0;

  /* ---------- shared building blocks ---------- */
  function shell(root, title, sub) {
    root.innerHTML =
      '<div class="demo-head"><span class="demo-title">' + esc(title) + '</span>' +
      (sub ? '<span class="demo-sub">' + sub + '</span>' : '') + '</div>' +
      '<div class="demo-modes"></div><div class="demo-stage"></div>' +
      '<div class="demo-controls"></div><p class="demo-readout" aria-live="polite"></p>';
    return {
      modes: root.querySelector('.demo-modes'),
      stage: root.querySelector('.demo-stage'),
      controls: root.querySelector('.demo-controls'),
      readout: root.querySelector('.demo-readout')
    };
  }

  function btn(label, onClick, cls) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'demo-btn' + (cls ? ' ' + cls : ''); b.textContent = label;
    b.addEventListener('click', onClick);
    return b;
  }

  /* Segmented choice: [[value, label], ...]. Appends to host (several groups can share a host). */
  function modes(host, options, current, onChange) {
    const group = document.createElement('div');
    group.className = 'demo-seg';
    group.setAttribute('role', 'group');
    options.forEach(o => {
      const b = btn(o[1], () => {
        group.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
        onChange(o[0]);
      }, 'seg');
      b.setAttribute('aria-pressed', String(o[0] === current));
      group.appendChild(b);
    });
    host.appendChild(group);
    return group;
  }

  /* Play/Pause + Step + Reset. step() returns false when there is nothing more to do. */
  function transport(host, step, reset, ms) {
    let timer = null;
    const play = btn('Play', () => (timer ? stop() : start()), 'primary');
    const stepB = btn('Step', () => { stop(); step(); });
    const resetB = btn('Reset', () => { stop(); reset(); });
    function start() {
      if (step() === false) { reset(); step(); }
      timer = setInterval(() => { if (step() === false) stop(); }, ms);
      play.textContent = 'Pause';
    }
    function stop() { if (timer) clearInterval(timer); timer = null; play.textContent = 'Play'; }
    host.append(play, stepB, resetB);
    return { stop: stop };
  }

  function slider(host, label, min, max, value, onInput, fmt) {
    const id = 'sl' + (++uid);
    const wrap = document.createElement('label');
    wrap.className = 'demo-slider'; wrap.htmlFor = id;
    wrap.innerHTML = '<span>' + esc(label) + ' <strong></strong></span><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" value="' + value + '">';
    const out = wrap.querySelector('strong'), input = wrap.querySelector('input');
    const show = () => { out.textContent = fmt ? fmt(Number(input.value)) : input.value; };
    input.addEventListener('input', () => { show(); onInput(Number(input.value)); });
    show(); host.appendChild(wrap);
    return input;
  }

  function check(host, label, value, onChange) {
    const lbl = document.createElement('label'); lbl.className = 'demo-check';
    lbl.innerHTML = '<input type="checkbox"' + (value ? ' checked' : '') + '> ' + esc(label);
    lbl.querySelector('input').addEventListener('change', e => onChange(e.target.checked));
    host.appendChild(lbl);
  }

  function svg(w, h, body, label) {
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" role="img" aria-label="' + esc(label || '') + '" font-family="var(--font)" font-size="13">' + body + '</svg>';
  }
  const txt = (x, y, s, attrs) => '<text x="' + x + '" y="' + y + '" ' + (attrs || '') + '>' + esc(s) + '</text>';
  const rect = (x, y, w, h, fill, extra) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="5" fill="' + fill + '" ' + (extra || '') + '/>';
  function arrowDefs(id, color) {
    return '<defs><marker id="' + id + '" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="' + color + '"/></marker></defs>';
  }

  /* =====================================================================
     7. rdt3.0 (alternating-bit protocol) scenarios
     ===================================================================== */
  function rdt3(root) {
    const ui = shell(root, 'rdt3.0 in operation', 'The four textbook cases. Time runs downward; each step adds one packet.');
    /* [label, from 's'|'r', t0, t1, lost, senderNote, receiverNote] */
    const SC = {
      none: { msgs: [
        ['pkt0', 's', 0, 1, false, 'send pkt0', 'rcv pkt0, send ack0'],
        ['ack0', 'r', 1, 2, false, 'rcv ack0, send pkt1', ''],
        ['pkt1', 's', 2, 3, false, '', 'rcv pkt1, send ack1'],
        ['ack1', 'r', 3, 4, false, 'rcv ack1, send pkt0', ''],
        ['pkt0', 's', 4, 5, false, '', 'rcv pkt0, send ack0'],
        ['ack0', 'r', 5, 6, false, 'rcv ack0', '']],
        timers: [], end: 'No loss: each packet is ACKed and the sender alternates 0, 1, 0.' },
      pkt: { msgs: [
        ['pkt0', 's', 0, 1, false, 'send pkt0', 'rcv pkt0, send ack0'],
        ['ack0', 'r', 1, 2, false, 'rcv ack0, send pkt1', ''],
        ['pkt1', 's', 2, 2.7, true, '', ''],
        ['pkt1', 's', 4.4, 5.4, false, 'timeout, resend pkt1', 'rcv pkt1, send ack1'],
        ['ack1', 'r', 5.4, 6.4, false, 'rcv ack1, send pkt0', ''],
        ['pkt0', 's', 6.4, 7.4, false, '', 'rcv pkt0, send ack0']],
        timers: [[2, 4.4]], end: 'pkt1 was lost; the timer expired and the sender retransmitted the same pkt1.' },
      ack: { msgs: [
        ['pkt0', 's', 0, 1, false, 'send pkt0', 'rcv pkt0, send ack0'],
        ['ack0', 'r', 1, 2, false, 'rcv ack0, send pkt1', ''],
        ['pkt1', 's', 2, 3, false, '', 'rcv pkt1, send ack1'],
        ['ack1', 'r', 3, 3.7, true, '', ''],
        ['pkt1', 's', 4.4, 5.4, false, 'timeout, resend pkt1', 'rcv pkt1 (duplicate), send ack1'],
        ['ack1', 'r', 5.4, 6.4, false, 'rcv ack1, send pkt0', ''],
        ['pkt0', 's', 6.4, 7.4, false, '', 'rcv pkt0, send ack0']],
        timers: [[2, 4.4]], end: 'The ACK was lost. The receiver gets pkt1 twice, recognizes the repeated sequence number, and re-ACKs without delivering it again.' },
      early: { msgs: [
        ['pkt0', 's', 0, 1, false, 'send pkt0', 'rcv pkt0, send ack0'],
        ['ack0', 'r', 1, 2, false, 'rcv ack0, send pkt1', ''],
        ['pkt1', 's', 2, 3, false, '', 'rcv pkt1, send ack1'],
        ['ack1', 'r', 3, 4.9, false, '', ''],
        ['pkt1', 's', 4.3, 5.3, false, 'timeout, resend pkt1', 'rcv pkt1 (duplicate), send ack1'],
        ['pkt0', 's', 4.9, 5.9, false, 'rcv ack1, send pkt0', 'rcv pkt0, send ack0'],
        ['ack1', 'r', 5.3, 6.4, false, 'rcv ack1 (ignore)', ''],
        ['ack0', 'r', 5.9, 7.0, false, 'rcv ack0', '']],
        timers: [[2, 4.3]], end: 'Premature timeout: the ACK was only slow. The duplicate pkt1 is discarded by the receiver and the extra ack1 is ignored by the sender. Correct, just wasteful.' }
    };
    let mode = 'pkt', s = 0;
    const id = 'rdt' + (++uid);
    function render() {
      const sc = SC[mode], W = 680, XS = 250, XR = 430, Y0 = 40, U = 44;
      const tmax = Math.max.apply(null, sc.msgs.map(m => m[3])) + 0.6;
      const yAt = t => Y0 + t * U;
      let b = arrowDefs(id, 'var(--accent)') + arrowDefs(id + 'k', 'var(--ok)');
      b += txt(XS, 22, 'sender', 'text-anchor="middle" font-weight="700" fill="var(--ink)"') + txt(XR, 22, 'receiver', 'text-anchor="middle" font-weight="700" fill="var(--ink)"');
      b += '<line x1="' + XS + '" x2="' + XS + '" y1="' + Y0 + '" y2="' + yAt(tmax) + '" stroke="var(--ink-2)" stroke-width="2"/>';
      b += '<line x1="' + XR + '" x2="' + XR + '" y1="' + Y0 + '" y2="' + yAt(tmax) + '" stroke="var(--ink-2)" stroke-width="2"/>';
      const shown = sc.msgs.slice(0, s);
      sc.timers.forEach(tm => {
        const vis = shown.some(m => m[2] >= tm[1] - 0.01);
        if (!vis) return;
        b += '<line x1="' + (XS - 12) + '" x2="' + (XS - 12) + '" y1="' + yAt(tm[0]) + '" y2="' + yAt(tm[1]) + '" stroke="var(--t3)" stroke-width="3"/>';
        b += txt(XS - 18, yAt((tm[0] + tm[1]) / 2) + 4, 'timer', 'text-anchor="end" font-size="11" fill="var(--t3)" font-weight="700"');
      });
      shown.forEach((m, k) => {
        const fromS = m[1] === 's', x1 = fromS ? XS : XR, x2full = fromS ? XR : XS;
        const frac = m[4] ? 0.55 : 1, x2 = x1 + (x2full - x1) * frac, y1 = yAt(m[2]), y2 = y1 + (yAt(m[3]) - y1) * (m[4] ? 1 : 1);
        const col = fromS ? 'var(--accent)' : 'var(--ok)', cur = k === s - 1;
        b += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + col + '" stroke-width="' + (cur ? 2.8 : 1.6) + '"' + (m[4] ? '' : ' marker-end="url(#' + id + (fromS ? '' : 'k') + ')"') + '/>';
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        b += txt(mx, my - 5, m[0], 'text-anchor="middle" font-size="12" font-weight="700" font-family="var(--mono)" fill="' + col + '"');
        if (m[4]) b += txt(x2 + 4, y2 + 5, '✕ loss', 'font-size="12" font-weight="700" fill="var(--bad)"');
        if (m[5]) b += txt(XS - 20, (fromS ? y1 : y2) + 4, m[5], 'text-anchor="end" font-size="11.5" fill="var(--ink)"');
        if (m[6]) b += txt(XR + 10, (fromS ? y2 : y1) + 4, m[6], 'font-size="11.5" fill="var(--ink)"');
      });
      ui.stage.innerHTML = svg(W, yAt(tmax) + 10, b, 'Sender-receiver timeline for rdt3.0');
      ui.readout.textContent = s === 0 ? 'Press Play or Step.' : s < sc.msgs.length ? 'Packet ' + s + ' of ' + sc.msgs.length + '.' : sc.end;
    }
    modes(ui.modes, [['none', 'No loss'], ['pkt', 'Packet lost'], ['ack', 'ACK lost'], ['early', 'Premature timeout']], mode, v => { mode = v; s = 0; ctl.stop(); render(); });
    const ctl = transport(ui.controls, () => { const n = SC[mode].msgs.length; if (s >= n) return false; s++; render(); return s < n; }, () => { s = 0; render(); }, 1100);
    render();
  }

  /* =====================================================================
     8. Sender utilization: stop-and-wait vs pipelining
     ===================================================================== */
  function util(root) {
    const ui = shell(root, 'Sender utilization', '<code>U = N·(L/R) / (RTT + L/R)</code>, capped at 1. N = 1 is stop-and-wait.');
    let Lbytes = 1000, R = 1e9, rtt = 30, nPos = 0;
    const nOf = p => Math.max(1, Math.round(Math.pow(10, p / 25)));
    const fmtRate = r => r >= 1e9 ? (r / 1e9) + ' Gbps' : r >= 1e6 ? (r / 1e6) + ' Mbps' : (r / 1e3) + ' kbps';
    function fmtBits(bps) {
      if (bps >= 1e9) return (bps / 1e9).toFixed(2) + ' Gbps';
      if (bps >= 1e6) return (bps / 1e6).toFixed(2) + ' Mbps';
      return (bps / 1e3).toFixed(1) + ' kbps';
    }
    function render() {
      const L = Lbytes * 8, trans = L / R * 1000, N = nOf(nPos);
      const U = Math.min(1, N * trans / (rtt + trans));
      const full = Math.ceil((rtt + trans) / trans);
      const W = 680;
      let b = '';
      b += txt(14, 22, 'Fraction of time the sender is transmitting', 'font-size="12" fill="var(--ink-2)"');
      b += '<rect x="14" y="32" width="652" height="26" rx="6" fill="var(--rule)"/>';
      b += '<rect x="14" y="32" width="' + Math.max(2, 652 * U) + '" height="26" rx="6" fill="var(--accent)"/>';
      b += txt(14, 82, 'U = ' + (U < 0.001 ? U.toExponential(2) : U.toFixed(U < 0.1 ? 4 : 3)) + '  ·  throughput ≈ ' + fmtBits(U * R) + ' of ' + fmtRate(R), 'font-size="14" font-weight="700" fill="var(--ink)"');
      ui.stage.innerHTML = svg(W, 96, b, 'Utilization bar');
      ui.readout.textContent = 'L/R = ' + (trans < 0.01 ? (trans * 1000).toFixed(2) + ' μs' : trans.toFixed(3) + ' ms') + ', RTT = ' + rtt + ' ms, N = ' + N +
        '. U = ' + N + ' × ' + trans.toFixed(4) + ' / (' + rtt + ' + ' + trans.toFixed(4) + '). To keep the sender busy you need about ' + full.toLocaleString() + ' packets in flight.';
    }
    modes(ui.modes, [[1e7, '10 Mbps'], [1e8, '100 Mbps'], [1e9, '1 Gbps'], [1e10, '10 Gbps']], R, v => { R = v; render(); });
    slider(ui.controls, 'Packet L =', 1, 12, 1, v => { Lbytes = v * 1000; render(); }, v => (v * 1000).toLocaleString() + ' bytes');
    slider(ui.controls, 'RTT =', 1, 100, rtt, v => { rtt = v; render(); }, v => v + ' ms');
    slider(ui.controls, 'Window N =', 0, 100, 0, v => { nPos = v; render(); }, v => nOf(v).toLocaleString() + (nOf(v) === 1 ? ' packet' : ' packets'));
    render();
  }

  /* =====================================================================
     9. Go-Back-N vs Selective Repeat with one lost packet
     ===================================================================== */
  function gbnsr(root) {
    const ui = shell(root, 'Go-Back-N vs Selective Repeat', 'Window N = 4. Packet 2 is lost; everything else arrives.');
    /* snapshot: base, sent (highest sent+1), acked (SR individual), delivered (rcv), buffered, retx, text */
    const G = [
      { base: 0, next: 0, acked: [], del: [], buf: [], retx: 0, t: 'Start. The window covers 0–3; nothing is sent yet.' },
      { base: 0, next: 4, acked: [], del: [], buf: [], retx: 0, t: 'Send pkt0, pkt1, pkt2 (lost on the way) and pkt3. The window is full.' },
      { base: 0, next: 4, acked: [], del: [0], buf: [], retx: 0, t: 'Receiver gets pkt0: in order, so it delivers it and sends ack0.' },
      { base: 1, next: 5, acked: [], del: [0], buf: [], retx: 0, t: 'Sender gets ack0: the window slides to 1–4, so it sends pkt4.' },
      { base: 1, next: 5, acked: [], del: [0, 1], buf: [], retx: 0, t: 'Receiver gets pkt1: delivers it and sends ack1.' },
      { base: 2, next: 6, acked: [], del: [0, 1], buf: [], retx: 0, t: 'Sender gets ack1: the window slides to 2–5, so it sends pkt5.' },
      { base: 2, next: 6, acked: [], del: [0, 1], buf: [], retx: 0, t: 'Receiver gets pkt3, pkt4, pkt5: out of order (it expects 2). It discards each one and re-sends ack1.' },
      { base: 2, next: 6, acked: [], del: [0, 1], buf: [], retx: 0, t: 'Sender gets three duplicate ack1s and ignores them. Its single timer (for pkt2, the oldest unACKed) keeps running.' },
      { base: 2, next: 6, acked: [], del: [0, 1], buf: [], retx: 4, t: 'Timeout: go back and resend pkt2, pkt3, pkt4 and pkt5 (4 retransmissions, 3 of them already received once).' },
      { base: 6, next: 6, acked: [], del: [0, 1, 2, 3, 4, 5], buf: [], retx: 4, t: 'Receiver delivers 2, 3, 4, 5 in order; cumulative ack5 slides the sender window to 6–9.' }
    ];
    const SR = [
      { base: 0, next: 0, acked: [], del: [], buf: [], retx: 0, t: 'Start. The window covers 0–3; nothing is sent yet.' },
      { base: 0, next: 4, acked: [], del: [], buf: [], retx: 0, t: 'Send pkt0, pkt1, pkt2 (lost on the way) and pkt3. Each has its own timer.' },
      { base: 0, next: 4, acked: [], del: [0], buf: [], retx: 0, t: 'Receiver gets pkt0: delivers it and sends ack0.' },
      { base: 1, next: 5, acked: [0], del: [0], buf: [], retx: 0, t: 'Sender gets ack0: base was ACKed, so the window slides to 1–4 and it sends pkt4.' },
      { base: 1, next: 5, acked: [0], del: [0, 1], buf: [], retx: 0, t: 'Receiver gets pkt1: delivers it and sends ack1.' },
      { base: 2, next: 6, acked: [0, 1], del: [0, 1], buf: [], retx: 0, t: 'Sender gets ack1: the window slides to 2–5 and it sends pkt5.' },
      { base: 2, next: 6, acked: [0, 1], del: [0, 1], buf: [3, 4, 5], retx: 0, t: 'Receiver gets pkt3, pkt4, pkt5: inside its window, so it buffers each one and sends ack3, ack4, ack5.' },
      { base: 2, next: 6, acked: [0, 1, 3, 4, 5], del: [0, 1], buf: [3, 4, 5], retx: 0, t: 'Sender marks 3, 4, 5 as ACKed. pkt2 is still unACKed, so the window stays at 2–5.' },
      { base: 2, next: 6, acked: [0, 1, 3, 4, 5], del: [0, 1], buf: [3, 4, 5], retx: 1, t: 'pkt2\'s own timer expires: resend only pkt2 (1 retransmission).' },
      { base: 6, next: 6, acked: [0, 1, 2, 3, 4, 5], del: [0, 1, 2, 3, 4, 5], buf: [], retx: 1, t: 'Receiver gets pkt2, delivers 2 plus buffered 3–5, sends ack2. When ack2 arrives the sender window jumps to 6–9.' }
    ];
    let mode = 'gbn', s = 0;
    const steps = () => (mode === 'gbn' ? G : SR);
    function render() {
      const st = steps()[s], W = 680, X0 = 96, cw = 54, n = 10;
      let b = '';
      const row = (y, label) => txt(10, y + 22, label, 'font-weight="700" fill="var(--ink)"');
      b += row(30, 'sender');
      for (let i = 0; i < n; i++) {
        const x = X0 + i * cw;
        const ackedSR = st.acked.indexOf(i) >= 0;
        const acked = mode === 'gbn' ? i < st.base : ackedSR;
        const sent = i < st.next;
        const inWin = i >= st.base && i < st.base + 4;
        const fill = acked ? 'var(--ok)' : sent ? 'var(--t3)' : inWin ? 'var(--accent-soft)' : 'var(--paper)';
        b += '<rect x="' + (x + 2) + '" y="30" width="' + (cw - 4) + '" height="34" rx="5" fill="' + fill + '" stroke="' + (inWin ? 'var(--accent)' : 'var(--rule)') + '"/>';
        b += txt(x + cw / 2, 52, String(i), 'text-anchor="middle" font-weight="700" fill="' + (acked || sent ? 'var(--paper)' : 'var(--ink-2)') + '"');
        if (i === 2 && s >= 1 && s < 8) b += txt(x + cw / 2, 80, 'lost', 'text-anchor="middle" font-size="11" fill="var(--bad)" font-weight="700"');
      }
      b += '<path d="M' + (X0 + st.base * cw + 2) + ' 24 h' + (4 * cw - 4) + '" stroke="var(--accent)" stroke-width="3"/>';
      b += txt(X0 + st.base * cw + 2, 18, 'window', 'font-size="11" fill="var(--accent)"');
      b += row(100, 'receiver');
      for (let i = 0; i < n; i++) {
        const x = X0 + i * cw, d = st.del.indexOf(i) >= 0, bf = st.buf.indexOf(i) >= 0;
        b += '<rect x="' + (x + 2) + '" y="100" width="' + (cw - 4) + '" height="34" rx="5" fill="' + (d ? 'var(--ok)' : bf ? 'var(--t2)' : 'var(--paper)') + '" stroke="var(--rule)"/>';
        b += txt(x + cw / 2, 122, String(i), 'text-anchor="middle" font-weight="700" fill="' + (d || bf ? 'var(--paper)' : 'var(--ink-2)') + '"');
      }
      const ly = 158;
      [['var(--ok)', 'ACKed / delivered'], ['var(--t3)', 'sent, not ACKed'], ['var(--t2)', 'buffered (SR)'], ['var(--accent-soft)', 'usable, not sent']].forEach((lg, i) => {
        b += rect(X0 + i * 140, ly, 14, 12, lg[0]) + txt(X0 + i * 140 + 20, ly + 11, lg[1], 'font-size="11.5" fill="var(--ink-2)"');
      });
      b += txt(10, ly + 40, 'Retransmissions so far: ' + st.retx, 'font-size="13" font-weight="700" fill="var(--ink)"');
      ui.stage.innerHTML = svg(W, ly + 50, b, 'Sender and receiver sequence numbers');
      ui.readout.textContent = 'Step ' + (s + 1) + ' of ' + steps().length + '. ' + st.t;
    }
    modes(ui.modes, [['gbn', 'Go-Back-N'], ['sr', 'Selective Repeat']], mode, v => { mode = v; s = 0; ctl.stop(); render(); });
    const ctl = transport(ui.controls, () => { const n = steps().length; if (s >= n - 1) return false; s++; render(); return s < n - 1; }, () => { s = 0; render(); }, 1500);
    render();
  }


  /* =====================================================================
     SR window size vs sequence-number space
     ===================================================================== */
  function srwin(root) {
    const ui = shell(root, 'Selective Repeat: window vs sequence numbers', 'The sender sends packets 0 to N − 1 and the receiver gets them all. Then every ACK is either delivered or lost.');
    let k = 2, N = 3, lost = true;
    function render() {
      const M = Math.pow(2, k);
      if (N > M) N = M;
      const sendWin = [], rcvWin = [];
      for (let i = 0; i < N; i++) { sendWin.push(i % M); rcvWin.push((N + i) % M); }
      const clash = sendWin.filter(x => rcvWin.indexOf(x) >= 0);
      const W = 680, X0 = 150, cw = Math.min(54, Math.floor(500 / M));
      let b = '';
      const row = (y, label, wins, col, note) => {
        let h = txt(10, y + 22, label, 'font-weight="700" fill="var(--ink)"');
        for (let i = 0; i < M; i++) {
          const on = wins.indexOf(i) >= 0, bad = on && clash.indexOf(i) >= 0 && lost;
          h += '<rect x="' + (X0 + i * cw + 2) + '" y="' + y + '" width="' + (cw - 4) + '" height="34" rx="5" fill="' + (on ? (bad ? 'var(--bad)' : col) : 'var(--paper)') + '" stroke="var(--rule)"/>';
          h += txt(X0 + i * cw + cw / 2, y + 22, String(i), 'text-anchor="middle" font-weight="700" fill="' + (on ? 'var(--paper)' : 'var(--ink-2)') + '"');
        }
        if (note) h += txt(10, y + 52, note, 'font-size="12" fill="var(--ink-2)"');
        return h;
      };
      b += row(10, 'sender sends', lost ? sendWin : sendWin.map(x => (x + N) % M), 'var(--accent)',
        lost ? 'All ACKs lost: timeouts resend the OLD packets ' + sendWin.join(', ') : 'All ACKs arrived: the sender moves on to NEW packets ' + sendWin.map(x => (x + N) % M).join(', '));
      b += row(90, 'receiver expects', rcvWin, 'var(--ok)', 'The receiver already delivered 0 to ' + (N - 1) + ', so its window is ' + rcvWin.join(', '));
      ui.stage.innerHTML = svg(W, 160, b, 'Sender and receiver windows on the sequence-number ring');
      const safe = N <= M / 2;
      ui.readout.textContent = k + ' bits → ' + M + ' sequence numbers (0–' + (M - 1) + '), window N = ' + N + '. ' +
        (safe ? 'Safe: N ≤ ' + (M / 2) + ', so the old numbers never overlap the receiver\'s window. Either way, the receiver can tell old from new.'
          : 'Unsafe: N > ' + (M / 2) + '. Numbers ' + clash.join(', ') + ' are in both windows' + (lost ? ', so the receiver accepts an old retransmission as new data (shown in red).' : '. Here the ACKs got through, but the receiver sees exactly the same labels as in the "ACKs lost" case and can\'t tell them apart.'));
    }
    modes(ui.modes, [[true, 'All ACKs lost'], [false, 'All ACKs arrive']], lost, v => { lost = v; render(); });
    const nIn = slider(ui.controls, 'Window N =', 1, 8, N, v => { N = v; render(); }, v => String(Math.min(v, Math.pow(2, k))));
    slider(ui.controls, 'Sequence bits k =', 2, 3, k, v => { k = v; nIn.max = String(Math.pow(2, k)); if (N > Math.pow(2, k)) { N = Math.pow(2, k); nIn.value = String(N); } nIn.dispatchEvent(new Event('input')); render(); }, v => v + ' (' + Math.pow(2, v) + ' numbers)');
    nIn.max = String(Math.pow(2, k));
    render();
  }

  /* =====================================================================
     TCP retransmission scenarios (time runs downward)
     ===================================================================== */
  function tcpRetx(root) {
    const ui = shell(root, 'TCP retransmission scenarios', 'Byte sequence numbers; ACK = next byte expected. Time runs downward; each step adds one segment.');
    /* [label, from 'a'|'b', t0, t1, lost, hostA note, hostB note] */
    const SC = {
      lostack: { msgs: [
        ['Seq=92, 8 bytes', 'a', 0, 1, false, 'send Seq=92, start timer', 'rcv bytes 92–99, send ACK=100'],
        ['ACK=100', 'b', 1, 1.7, true, '', ''],
        ['Seq=92, 8 bytes', 'a', 3, 4, false, 'timeout: resend Seq=92', 'duplicate: discard data, ACK=100 again'],
        ['ACK=100', 'b', 4, 5, false, 'rcv ACK=100 → SendBase=100, stop timer', '']],
        timers: [[0, 3]], end: 'Lost ACK. The timer expires, A resends the oldest unACKed segment, B recognizes the duplicate bytes, throws them away and re-ACKs.' },
      premature: { msgs: [
        ['Seq=92, 8 bytes', 'a', 0, 1, false, 'send Seq=92 (SendBase=92), start timer', 'rcv 92–99, send ACK=100'],
        ['Seq=100, 20 bytes', 'a', 0.5, 1.5, false, 'send Seq=100', 'rcv 100–119, send ACK=120'],
        ['ACK=100', 'b', 1, 3.1, false, '', ''],
        ['ACK=120', 'b', 1.5, 3.6, false, '', ''],
        ['Seq=92, 8 bytes', 'a', 2.6, 3.6, false, 'timeout: resend ONLY Seq=92, restart timer', 'duplicate: discard, send cumulative ACK=120'],
        ['ACK=120', 'b', 3.6, 4.6, false, 'rcv ACK=120 again: nothing new', '']],
        notes: [[3.1, 'rcv ACK=100 → SendBase=100'], [3.6, 'rcv ACK=120 → SendBase=120']],
        timers: [[0, 2.6]], end: 'Premature timeout. The ACKs were slow, not lost. A resends only the oldest segment (Seq=92). Both ACKs arrive before the restarted timer expires, so Seq=100 is never resent.' },
      cumulative: { msgs: [
        ['Seq=92, 8 bytes', 'a', 0, 1, false, 'send Seq=92, start timer', 'rcv 92–99, send ACK=100'],
        ['Seq=100, 20 bytes', 'a', 0.5, 1.5, false, 'send Seq=100', 'rcv 100–119, send ACK=120'],
        ['ACK=100', 'b', 1, 1.6, true, '', ''],
        ['ACK=120', 'b', 1.5, 2.5, false, 'rcv ACK=120 → SendBase=120, no retransmission', ''],
        ['Seq=120, 15 bytes', 'a', 2.5, 3.5, false, 'send new data Seq=120', 'rcv 120–134, send ACK=135']],
        timers: [], end: 'Cumulative ACK covers a lost ACK. ACK=120 means "I have every byte up to 119", which includes bytes 92–99. A never retransmits.' },
      fast: { msgs: [
        ['Seq=92, 8 bytes', 'a', 0, 1, false, 'send 5 segments back to back', 'rcv 92–99, send ACK=100'],
        ['Seq=100, 20 bytes', 'a', 0.45, 1.1, true, '', ''],
        ['Seq=120, 15 bytes', 'a', 0.9, 1.9, false, '', 'gap! buffer 120–134, dup ACK=100'],
        ['Seq=135, 6 bytes', 'a', 1.35, 2.35, false, '', 'buffer 135–140, dup ACK=100'],
        ['Seq=141, 16 bytes', 'a', 1.8, 2.8, false, '', 'buffer 141–156, dup ACK=100'],
        ['ACK=100', 'b', 1, 2.05, false, '', ''],
        ['ACK=100', 'b', 1.9, 2.95, false, '', ''],
        ['ACK=100', 'b', 2.35, 3.4, false, '', ''],
        ['ACK=100', 'b', 2.8, 3.85, false, '3rd duplicate ACK → resend Seq=100 now', ''],
        ['Seq=100, 20 bytes', 'a', 3.85, 4.85, false, '', 'gap filled: deliver 100–156, ACK=157'],
        ['ACK=157', 'b', 4.85, 5.85, false, 'rcv ACK=157 → SendBase=157', '']],
        notes: [[2.05, 'ACK=100 (new data: SendBase=100)'], [2.95, 'duplicate ACK #1'], [3.4, 'duplicate ACK #2']],
        timers: [], end: 'Fast retransmit. Three duplicate ACKs (four ACKs for the same byte) mean later segments are getting through while one is missing, so A resends Seq=100 without waiting for the timeout.' }
    };
    let mode = 'lostack', s = 0;
    const id = 'tcp' + (++uid);
    function render() {
      const sc = SC[mode], W = 680, XS = 250, XR = 430, Y0 = 40, U = 50;
      const tmax = Math.max.apply(null, sc.msgs.map(m => m[3])) + 0.6;
      const yAt = t => Y0 + t * U;
      let b = arrowDefs(id, 'var(--accent)') + arrowDefs(id + 'k', 'var(--ok)');
      b += txt(XS, 22, 'Host A (sender)', 'text-anchor="middle" font-weight="700" fill="var(--ink)"') + txt(XR, 22, 'Host B (receiver)', 'text-anchor="middle" font-weight="700" fill="var(--ink)"');
      b += '<line x1="' + XS + '" x2="' + XS + '" y1="' + Y0 + '" y2="' + yAt(tmax) + '" stroke="var(--ink-2)" stroke-width="2"/>';
      b += '<line x1="' + XR + '" x2="' + XR + '" y1="' + Y0 + '" y2="' + yAt(tmax) + '" stroke="var(--ink-2)" stroke-width="2"/>';
      const shown = sc.msgs.slice(0, s);
      const now = shown.length ? Math.max.apply(null, shown.map(m => m[2])) : -1;
      sc.timers.forEach(tm => {
        if (now < tm[1] - 0.01) return;
        b += '<line x1="' + (XS - 12) + '" x2="' + (XS - 12) + '" y1="' + yAt(tm[0]) + '" y2="' + yAt(tm[1]) + '" stroke="var(--t3)" stroke-width="3"/>';
        b += txt(XS - 18, yAt((tm[0] + tm[1]) / 2) + 4, 'timer', 'text-anchor="end" font-size="11" fill="var(--t3)" font-weight="700"');
      });
      shown.forEach((m, k) => {
        const fromA = m[1] === 'a', x1 = fromA ? XS : XR, x2full = fromA ? XR : XS;
        const frac = m[4] ? 0.55 : 1, x2 = x1 + (x2full - x1) * frac, y1 = yAt(m[2]), y2 = yAt(m[3]);
        const col = fromA ? 'var(--accent)' : 'var(--ok)', cur = k === s - 1;
        b += '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + col + '" stroke-width="' + (cur ? 2.8 : 1.6) + '"' + (m[4] ? '' : ' marker-end="url(#' + id + (fromA ? '' : 'k') + ')"') + '/>';
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        b += txt(mx, my - 5, m[0], 'text-anchor="middle" font-size="11.5" font-weight="700" font-family="var(--mono)" fill="' + col + '"');
        if (m[4]) b += txt(x2 + (fromA ? 4 : -4), y2 + 5, '✕ loss', (fromA ? '' : 'text-anchor="end" ') + 'font-size="12" font-weight="700" fill="var(--bad)"');
        if (m[5]) b += txt(XS - 20, (fromA ? y1 : y2) + 4, m[5], 'text-anchor="end" font-size="11" fill="var(--ink)"');
        if (m[6]) b += txt(XR + 10, (fromA ? y2 : y1) + 4, m[6], 'font-size="11" fill="var(--ink)"');
      });
      (sc.notes || []).forEach(n => {
        if (shown.some(m => m[1] === 'b' && Math.abs(m[3] - n[0]) < 0.01)) b += txt(XS - 20, yAt(n[0]) + 4, n[1], 'text-anchor="end" font-size="11" fill="var(--ink)"');
      });
      ui.stage.innerHTML = svg(W, yAt(tmax) + 10, b, 'Host A to Host B timeline');
      ui.readout.textContent = s === 0 ? 'Press Play or Step.' : s < sc.msgs.length ? 'Segment ' + s + ' of ' + sc.msgs.length + '.' : sc.end;
    }
    modes(ui.modes, [['lostack', 'Lost ACK'], ['premature', 'Premature timeout'], ['cumulative', 'Cumulative ACK'], ['fast', 'Fast retransmit']], mode, v => { mode = v; s = 0; ctl.stop(); render(); });
    const ctl = transport(ui.controls, () => { const n = SC[mode].msgs.length; if (s >= n) return false; s++; render(); return s < n; }, () => { s = 0; render(); }, 1100);
    render();
  }

  /* =====================================================================
     RTT estimation: EWMA of SampleRTT, DevRTT, TimeoutInterval
     ===================================================================== */
  function ewma(root) {
    const ui = shell(root, 'Estimating RTT and setting the timeout', '<code>EstimatedRTT = (1 − α)·EstimatedRTT + α·SampleRTT</code> · <code>DevRTT = (1 − β)·DevRTT + β·|SampleRTT − EstimatedRTT|</code> · <code>Timeout = EstimatedRTT + 4·DevRTT</code>');
    const SAMPLES = [110, 130, 95, 150, 105, 100, 180, 110, 105, 115];
    let a = 0.125, bta = 0.25, n = 0;
    function rows() {
      let est = 100, dev = 5;
      const out = [{ s: null, est: est, dev: dev, to: est + 4 * dev }];
      for (let i = 0; i < n; i++) {
        const smp = SAMPLES[i];
        est = (1 - a) * est + a * smp;
        dev = (1 - bta) * dev + bta * Math.abs(smp - est);
        out.push({ s: smp, est: est, dev: dev, to: est + 4 * dev });
      }
      return out;
    }
    function render() {
      const R = rows(), W = 680, H = 210, X0 = 50, X1 = 660, Y0 = 20, Y1 = 180;
      const yOf = v => Y1 - (v - 60) / (240 - 60) * (Y1 - Y0);
      const xOf = i => X0 + i * (X1 - X0) / SAMPLES.length;
      let b = '';
      [80, 120, 160, 200, 240].forEach(v => { b += '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + yOf(v) + '" y2="' + yOf(v) + '" stroke="var(--rule)"/>' + txt(X0 - 6, yOf(v) + 4, v + '', 'text-anchor="end" font-size="11" fill="var(--ink-2)"'); });
      b += txt(X0, 12, 'ms', 'font-size="11" fill="var(--ink-2)"');
      const path = key => R.map((r, i) => (i ? 'L' : 'M') + xOf(i) + ' ' + yOf(r[key])).join(' ');
      b += '<path d="' + path('to') + '" fill="none" stroke="var(--t3)" stroke-width="2" stroke-dasharray="5 4"/>';
      b += '<path d="' + path('est') + '" fill="none" stroke="var(--accent)" stroke-width="2.5"/>';
      R.forEach((r, i) => { if (r.s !== null) b += '<circle cx="' + xOf(i) + '" cy="' + yOf(r.s) + '" r="4.5" fill="var(--t1)"/>'; });
      const ly = 200;
      [['var(--t1)', 'SampleRTT'], ['var(--accent)', 'EstimatedRTT'], ['var(--t3)', 'TimeoutInterval']].forEach((lg, i) => { b += rect(X0 + i * 170, ly - 10, 14, 10, lg[0]) + txt(X0 + i * 170 + 20, ly, lg[1], 'font-size="11.5" fill="var(--ink-2)"'); });
      ui.stage.innerHTML = svg(W, H, b, 'SampleRTT points, EstimatedRTT line and timeout line');
      const last = R[R.length - 1];
      ui.readout.textContent = n === 0
        ? 'Start: EstimatedRTT = 100 ms, DevRTT = 5 ms, so the timeout is 100 + 4·5 = 120 ms. Step to feed in samples.'
        : 'Sample ' + n + ': SampleRTT = ' + last.s + ' ms → EstimatedRTT = ' + last.est.toFixed(2) + ' ms, DevRTT = ' + last.dev.toFixed(2) + ' ms, TimeoutInterval = ' + last.to.toFixed(2) + ' ms.' +
          (n >= 7 ? ' Sample 7 was a 180 ms spike: EstimatedRTT moved only a little, but DevRTT jumped, so the timeout widened.' : '');
    }
    slider(ui.controls, 'α =', 1, 8, 1, v => { a = v / 8; render(); }, v => (v / 8).toFixed(3));
    slider(ui.controls, 'β =', 1, 8, 2, v => { bta = v / 8; render(); }, v => (v / 8).toFixed(3));
    transport(ui.controls, () => { if (n >= SAMPLES.length) return false; n++; render(); return n < SAMPLES.length; }, () => { n = 0; render(); }, 1000);
    render();
  }

  /* =====================================================================
     TCP flow control: the receive window
     ===================================================================== */
  function rwnd(root) {
    const ui = shell(root, 'Flow control: rwnd', '<code>rwnd = RcvBuffer − (LastByteRcvd − LastByteRead)</code>. The sender keeps <code>LastByteSent − LastByteAcked ≤ rwnd</code>. Each step is one round trip.');
    const BUF = 4096;
    let want = 2000, read = 500, st;
    function reset() { st = { rcvd: 0, readB: 0, adv: BUF, step: 0, log: 'RcvBuffer = 4,096 bytes and empty, so rwnd = 4,096.' }; }
    function step() {
      if (st.step >= 12) return false;
      const sendable = st.adv === 0 ? 1 : Math.min(want, st.adv);
      const room = BUF - (st.rcvd - st.readB);
      const accepted = Math.min(sendable, room);
      st.rcvd += accepted;
      const buffered = st.rcvd - st.readB;
      const r = Math.min(read, buffered);
      st.readB += r;
      st.adv = BUF - (st.rcvd - st.readB);
      st.step++;
      st.log = (sendable === 1 ? 'rwnd was 0, so the sender sent a 1-byte probe. ' : 'Sender sent ' + sendable.toLocaleString() + ' bytes (limited by ' + (sendable < want ? 'rwnd' : 'what it has') + '). ') +
        'The app read ' + r.toLocaleString() + ' bytes. New rwnd = ' + BUF + ' − (' + st.rcvd.toLocaleString() + ' − ' + st.readB.toLocaleString() + ') = ' + st.adv.toLocaleString() + '.';
      render();
      return st.step < 12;
    }
    function render() {
      const W = 680, X0 = 20, BW = 640, used = st.rcvd - st.readB;
      let b = txt(X0, 18, 'Receive buffer (RcvBuffer = 4,096 bytes)', 'font-size="12" fill="var(--ink-2)"');
      b += rect(X0, 26, BW, 40, 'var(--paper-2)', 'stroke="var(--rule)"');
      if (used > 0) b += rect(X0, 26, BW * used / BUF, 40, 'var(--t3)');
      b += txt(X0 + 8, 51, 'buffered ' + used.toLocaleString(), 'font-size="12.5" font-weight="700" fill="' + (used > 600 ? 'var(--paper)' : 'var(--ink)') + '"');
      b += txt(X0 + BW - 8, 51, 'rwnd (free) ' + st.adv.toLocaleString(), 'text-anchor="end" font-size="12.5" font-weight="700" fill="var(--ink)"');
      b += txt(X0, 92, 'LastByteRcvd = ' + st.rcvd.toLocaleString() + '   LastByteRead = ' + st.readB.toLocaleString() + '   round trip ' + st.step + ' of 12', 'font-size="12.5" font-family="var(--mono)" fill="var(--ink)"');
      ui.stage.innerHTML = svg(W, 104, b, 'Receive buffer fill level');
      ui.readout.textContent = st.log;
    }
    slider(ui.modes, 'Sender has per RTT:', 1, 8, 4, v => { want = v * 500; reset(); render(); }, v => (v * 500).toLocaleString() + ' bytes');
    slider(ui.modes, 'App reads per RTT:', 0, 8, 1, v => { read = v * 500; reset(); render(); }, v => (v * 500).toLocaleString() + ' bytes');
    transport(ui.controls, step, () => { reset(); render(); }, 1100);
    reset(); render();
  }

  /* =====================================================================
     19. Routing: shared graph drawing
     Colour roles, used the same way in every routing demo:
       accent = selected / chosen · ok = final (in N′, least-cost tree)
       t3 (amber) = updated this step · t2 (magenta) = ICMP / control messages
     ===================================================================== */
  const INF = Infinity;
  const fmtD = d => (d === INF ? '∞' : String(d));
  const ek = (a, b) => (a < b ? a + '-' + b : b + '-' + a);
  /* "Dx(y)" → D with subscript x, in HTML and in SVG text. */
  const dsubH = s => esc(s).replace(/\bD([A-Za-z])\(/g, 'D<sub>$1</sub>(');
  const dsubS = s => esc(s).replace(/\bD([A-Za-z])\(/g, 'D<tspan dy="4" font-size="0.78em">$1</tspan><tspan dy="-4">(</tspan>');
  const txtS = (x, y, s, attrs) => '<text x="' + x + '" y="' + y + '" ' + (attrs || '') + '>' + dsubS(s) + '</text>';

  /* The slide network (Routing Protocols slides 8–23). Columns in the slide order v, w, x, y, z. */
  const LEC = {
    pos: { u: [30, 125], v: [110, 60], w: [210, 60], x: [110, 190], y: [210, 190], z: [290, 125] },
    edges: [['u', 'v', 2], ['u', 'x', 1], ['u', 'w', 5], ['v', 'x', 2], ['v', 'w', 3], ['x', 'w', 3], ['x', 'y', 1], ['w', 'y', 1], ['w', 'z', 5], ['y', 'z', 2]],
    curve: { 'u-w': [120, -100] }, above: ['v', 'w'], vb: [320, 256, -22],
    src: 'u', cols: ['v', 'w', 'x', 'y', 'z'], tie: ['x', 'y', 'v', 'w', 'z']
  };
  /* Small introductory network. */
  const FOUR = {
    pos: { a: [35, 95], b: [150, 35], c: [150, 155], d: [265, 95] },
    edges: [['a', 'b', 1], ['a', 'c', 4], ['b', 'c', 2], ['c', 'd', 1], ['b', 'd', 5]],
    curve: {}, above: ['b'], vb: [300, 190, 0],
    src: 'a', cols: ['b', 'c', 'd'], tie: ['b', 'c', 'd']
  };
  function linkCost(G, a, b) {
    const e = G.edges.find(e => (e[0] === a && e[1] === b) || (e[0] === b && e[1] === a));
    return e ? e[2] : INF;
  }

  /* st: { node: {n: 'sel'|'done'|'upd'|'same'|'fade'}, edge: {key: 'tree'|'upd'|'same'|'path'}, tag: {n: [text, role]} } */
  function drawGraph(G, st, label) {
    st = st || {};
    const ES = {
      tree: 'stroke="var(--ok)" stroke-width="4"', upd: 'stroke="var(--t3)" stroke-width="3.5"',
      same: 'stroke="var(--ink-2)" stroke-width="2" stroke-dasharray="5 4"', path: 'stroke="var(--accent)" stroke-width="4"'
    };
    let b = '';
    G.edges.forEach(e => {
      const k = ek(e[0], e[1]), p1 = G.pos[e[0]], p2 = G.pos[e[1]], cv = G.curve[k];
      const style = (st.edge && ES[st.edge[k]]) || 'stroke="var(--chart-muted)" stroke-width="1.6"';
      const d = cv ? 'M' + p1 + ' Q' + cv + ' ' + p2 : 'M' + p1 + ' L' + p2;
      b += '<path d="' + d + '" fill="none" ' + style + ' stroke-linecap="round"/>';
      const lx = cv ? 0.25 * p1[0] + 0.5 * cv[0] + 0.25 * p2[0] : (p1[0] + p2[0]) / 2;
      const ly = cv ? 0.25 * p1[1] + 0.5 * cv[1] + 0.25 * p2[1] : (p1[1] + p2[1]) / 2;
      const s = String(e[2]);
      b += rect(lx - 5 - 4 * s.length, ly - 9, 10 + 8 * s.length, 18, 'var(--paper-2)') +
        txt(lx, ly + 5, s, 'text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink-2)"');
    });
    const NS = {
      sel: ['var(--accent)', 'var(--accent)', 'var(--accent-ink)', ''],
      done: ['var(--ok)', 'var(--ok)', 'var(--paper)', ''],
      upd: ['var(--paper-2)', 'var(--t3)', 'var(--ink)', ' stroke-width="3.5"'],
      same: ['var(--paper-2)', 'var(--ink-2)', 'var(--ink)', ' stroke-width="2" stroke-dasharray="4 3"'],
      fade: ['var(--paper-2)', 'var(--rule)', 'var(--ink-2)', '']
    };
    const TC = { done: 'var(--ok)', upd: 'var(--t3)', sel: 'var(--accent)', note: 'var(--ink-2)' };
    Object.keys(G.pos).forEach(n => {
      const p = G.pos[n], ns = NS[(st.node || {})[n]] || ['var(--paper-2)', 'var(--chart-muted)', 'var(--ink)', ''];
      b += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="15" fill="' + ns[0] + '" stroke="' + ns[1] + '"' + (ns[3] || ' stroke-width="2"') + '/>';
      b += txt(p[0], p[1] + 5, n, 'text-anchor="middle" font-size="15" font-weight="700" fill="' + ns[2] + '"');
      const tg = (st.tag || {})[n];
      if (tg) {
        const up = G.above.indexOf(n) >= 0;
        b += txtS(p[0], up ? p[1] - 22 : p[1] + 33, tg[0], 'text-anchor="middle" font-size="13" font-weight="700" font-family="var(--mono)" fill="' + (TC[tg[1]] || 'var(--ink-2)') + '"');
      }
    });
    return '<svg viewBox="0 ' + G.vb[2] + ' ' + G.vb[0] + ' ' + G.vb[1] + '" role="img" aria-label="' + esc(label || 'Network graph') + '" font-family="var(--font)">' + b + '</svg>';
  }

  /* Every state of Dijkstra's algorithm, as on the slides: init, then select / update per iteration. */
  function dijkstraStates(G) {
    const src = G.src, cols = G.cols, D = {}, P = {}, N = [src];
    cols.forEach(v => { D[v] = linkCost(G, src, v); P[v] = D[v] < INF ? src : null; });
    const snap = () => { const o = {}; cols.forEach(v => { o[v] = N.indexOf(v) >= 0 ? null : { d: D[v], p: P[v] }; }); return o; };
    const copy = () => ({ N: N.slice(), D: Object.assign({}, D), P: Object.assign({}, P) });
    const rows = [{ n: N.join(''), cells: snap(), upd: {} }];
    const states = [Object.assign(copy(), {
      kind: 'init', rows: rows.slice(), checked: {},
      head: 'Step 0, initialization: N′ = {' + src + '}. ' + src + ' only knows its own links, so neighbours get the direct link cost and everyone else gets ∞.',
      calc: cols.map(v => D[v] < INF ? 'D(' + v + ') = c(' + src + ',' + v + ') = ' + D[v] + ', p(' + v + ') = ' + src : 'D(' + v + ') = ∞: no direct link from ' + src)
    })];
    let k = 0;
    while (N.length < cols.length + 1) {
      k++;
      const cand = cols.filter(v => N.indexOf(v) < 0);
      let best = null;
      cand.forEach(v => { if (best === null || D[v] < D[best] || (D[v] === D[best] && G.tie.indexOf(v) < G.tie.indexOf(best))) best = v; });
      const ties = cand.filter(v => v !== best && D[v] === D[best]);
      N.push(best);
      states.push(Object.assign(copy(), {
        kind: 'select', sel: best, rows: rows.slice(), checked: {},
        head: 'Step ' + k + ', select: among routers not in N′, the smallest cost is D(' + best + ') = ' + D[best] + '. ' + best + ' joins N′, so ' + D[best] + ',' + P[best] + ' is now final.',
        calc: ['Candidates: ' + cand.map(v => 'D(' + v + ') = ' + fmtD(D[v])).join(' · ')]
          .concat(ties.length ? ['Tie: ' + ties.map(v => 'D(' + v + ')').join(', ') + ' is also ' + D[best] + '. Ties can be broken either way; the slides pick ' + best + '. The final costs come out the same.'] : [])
      }));
      const upd = {}, checked = {}, calc = [];
      cols.filter(v => N.indexOf(v) < 0).forEach(v => {
        const cw = linkCost(G, best, v);
        if (cw === INF) return;
        const old = D[v], oldP = P[v], nv = D[best] + cw;
        const sum = 'D(' + v + ') = min(D(' + v + '), D(' + best + ') + c(' + best + ',' + v + ')) = min(' + fmtD(old) + ', ' + D[best] + ' + ' + cw + ')';
        if (nv < old) {
          D[v] = nv; P[v] = best; upd[v] = true; checked[v] = 'upd';
          calc.push(sum + ' = ' + nv + '. ' + (old === INF ? 'First path found: ' + nv + ',' + best + '.' : 'Cheaper: new entry ' + nv + ',' + best + ' (predecessor ' + oldP + ' → ' + best + ').'));
        } else {
          checked[v] = 'same';
          calc.push(sum + ' = ' + old + '. Not cheaper: keep ' + old + ',' + oldP + '.');
        }
      });
      rows.push({ n: N.join(''), cells: snap(), upd: upd });
      const last = N.length === cols.length + 1;
      states.push(Object.assign(copy(), {
        kind: 'update', sel: best, rows: rows.slice(), checked: checked,
        head: 'Step ' + k + ', update: for each neighbour of ' + best + ' not yet in N′, is "best way to ' + best + ', then one link" cheaper than its current D?' +
          (last ? ' Every router is now in N′: each column\'s last non-blank entry is its final answer.' : ''),
        calc: calc.length ? calc : [best + ' has no neighbours outside N′, so nothing changes.']
      }));
    }
    return states;
  }

  function djTable(G, st) {
    const cols = G.cols;
    let h = '<table class="dj"><thead><tr><th>Step</th><th>N′</th>' + cols.map(v => '<th>' + v + '</th>').join('') + '</tr></thead><tbody>';
    st.rows.forEach((r, i) => {
      const cur = i === st.rows.length - 1;
      h += '<tr' + (cur ? ' class="cur"' : '') + '><td>' + i + '</td><td>' + r.n + '</td>';
      cols.forEach(v => {
        const c = r.cells[v];
        if (!c) { h += '<td class="blank" title="' + v + ' is already in N′"></td>'; return; }
        const cls = (r.upd[v] && cur && st.kind === 'update' ? 'upd' : '') + (cur && st.kind === 'select' && st.sel === v ? ' min' : '');
        h += '<td' + (cls.trim() ? ' class="' + cls.trim() + '"' : '') + '>' + (c.d === INF ? '∞' : c.d + ',' + c.p) + '</td>';
      });
      h += '</tr>';
    });
    return h + '</tbody></table>';
  }

  /* =====================================================================
     19. Dijkstra step by step: graph and table side by side
     ===================================================================== */
  function dijkstra(root) {
    const ui = shell(root, 'Dijkstra step by step', 'Each step does one thing: select the cheapest unfinished router, or update its neighbours.');
    const SETS = { lec: LEC, four: FOUR };
    let mode = 'lec', s = 0, states = dijkstraStates(LEC);
    function render() {
      const G = SETS[mode], st = states[s], node = {}, edge = {}, tag = {};
      st.N.forEach(n => { node[n] = 'done'; if (n !== G.src) edge[ek(n, st.P[n])] = 'tree'; });
      if (st.sel) node[st.sel] = 'sel';
      Object.keys(st.checked).forEach(v => { node[v] = st.checked[v]; edge[ek(st.sel, v)] = st.checked[v]; });
      G.cols.forEach(v => {
        const fin = st.N.indexOf(v) >= 0;
        tag[v] = [st.D[v] === INF ? '∞' : st.D[v] + ',' + st.P[v], fin ? (v === st.sel ? 'sel' : 'done') : st.checked[v] === 'upd' ? 'upd' : 'note'];
      });
      tag[G.src] = ['source', 'done'];
      ui.stage.innerHTML =
        '<div class="dj-cq"><div class="dj-wrap"><div class="dj-graph">' + drawGraph(G, { node: node, edge: edge, tag: tag }, 'Network graph for Dijkstra from ' + G.src) + '</div>' +
        '<div class="dj-side"><p class="dj-note">Each cell is <strong>D,p</strong>: cost so far, predecessor. Blank = already in N′.</p><div class="table-wrap">' + djTable(G, st) + '</div></div></div></div>' +
        '<ul class="dj-calc">' + st.calc.map(c => '<li>' + esc(c) + '</li>').join('') + '</ul>' +
        '<div class="r-legend"><span><i style="background:var(--accent)"></i>selected this step</span><span><i style="background:var(--ok)"></i>in N′ (final) and its path</span>' +
        '<span><i style="border:3px solid var(--t3)"></i>cost and predecessor updated</span><span><i style="border:2px dashed var(--ink-2)"></i>checked, no change</span></div>';
      ui.readout.textContent = st.head;
    }
    modes(ui.modes, [['lec', 'Slide example (source u)'], ['four', 'Four-router example (source a)']], mode, v => { mode = v; s = 0; states = dijkstraStates(SETS[v]); ctl.stop(); render(); });
    const ctl = transport(ui.controls, () => { if (s >= states.length - 1) return false; s++; render(); return s < states.length - 1; }, () => { s = 0; render(); }, 2200);
    render();
  }

  /* Static four-router graph used to introduce Dijkstra. */
  function figFour(root) {
    root.innerHTML = drawGraph(FOUR, { tag: { a: ['source', 'note'] } }, 'Four routers a, b, c, d. Links: a–b 1, a–c 4, b–c 2, c–d 1, b–d 5.');
  }

  /* =====================================================================
     19. Predecessor (last hop) vs next hop (first hop)
     ===================================================================== */
  function fwdtrace(root) {
    const ui = shell(root, 'Tracing predecessors back to the next hop', 'Least-cost paths from a in the four-router example: a → b → c → d.');
    const X = { a: 60, b: 230, c: 400, d: 570 }, Y = 92, P = { b: 'a', c: 'b', d: 'c' }, COST = { b: 1, c: 3, d: 4 };
    const id = 'ft' + (++uid);
    let dest = 'd';
    function render() {
      let b = arrowDefs(id, 'var(--t3)') + arrowDefs(id + 'a', 'var(--accent)');
      b += '<line x1="' + X.a + '" x2="' + X.d + '" y1="' + Y + '" y2="' + Y + '" stroke="var(--chart-muted)" stroke-width="2"/>';
      [['a', 'b', 1], ['b', 'c', 2], ['c', 'd', 1]].forEach(e => {
        const mx = (X[e[0]] + X[e[1]]) / 2;
        b += rect(mx - 9, Y - 9, 18, 18, 'var(--paper-2)') + txt(mx, Y + 5, String(e[2]), 'text-anchor="middle" font-weight="700" fill="var(--ink-2)"');
      });
      /* backward trail, drawn as arcs above the line */
      let n = dest, chain = [dest];
      while (P[n]) {
        const a = X[n], c = X[P[n]], mx = (a + c) / 2;
        b += '<path d="M' + (a - 6) + ' ' + (Y - 18) + ' Q' + mx + ' ' + (Y - 70) + ' ' + (c + 6) + ' ' + (Y - 18) + '" fill="none" stroke="var(--t3)" stroke-width="2.5" marker-end="url(#' + id + ')"/>';
        b += txt(mx, Y - 50, 'p(' + n + ') = ' + P[n], 'text-anchor="middle" font-size="13" font-weight="700" font-family="var(--mono)" fill="var(--t3)"');
        n = P[n]; chain.push(n);
      }
      const hop = chain[chain.length - 2];
      b += '<line x1="' + (X.a + 18) + '" x2="' + (X[hop] - 20) + '" y1="' + (Y + 30) + '" y2="' + (Y + 30) + '" stroke="var(--accent)" stroke-width="3" marker-end="url(#' + id + 'a)"/>';
      b += txt((X.a + X[hop]) / 2, Y + 50, 'next hop: ' + hop, 'text-anchor="middle" font-size="13" font-weight="700" fill="var(--accent)"');
      Object.keys(X).forEach(k => {
        const role = k === 'a' ? 'src' : k === hop ? 'hop' : k === dest ? 'dest' : '';
        const fill = role === 'src' ? 'var(--ok)' : role === 'hop' ? 'var(--accent)' : 'var(--paper-2)';
        b += '<circle cx="' + X[k] + '" cy="' + Y + '" r="16" fill="' + fill + '" stroke="' + (role === 'dest' ? 'var(--t3)' : role ? fill : 'var(--chart-muted)') + '" stroke-width="' + (role === 'dest' ? 3.5 : 2) + '"/>';
        b += txt(X[k], Y + 5, k, 'text-anchor="middle" font-size="15" font-weight="700" fill="' + (role === 'src' ? 'var(--paper)' : role === 'hop' ? 'var(--accent-ink)' : 'var(--ink)') + '"');
      });
      const rowsD = ['b', 'c', 'd'].map(d => '<tr' + (d === dest ? ' class="cur"' : '') + '><td>' + d + '</td><td>' + COST[d] + ',' + P[d] + '</td></tr>').join('');
      const rowsF = ['b', 'c', 'd'].map(d => '<tr' + (d === dest ? ' class="cur"' : '') + '><td>' + d + '</td><td>b</td></tr>').join('');
      ui.stage.innerHTML = svg(640, 160, b, 'Path a to b to c to d with predecessor arrows traced backwards') +
        '<div class="r-pair r-tables"><div><p class="r-panel-h">Dijkstra result: D, p (p = last hop in)</p><table class="dj"><thead><tr><th>Dest.</th><th>D,p</th></tr></thead><tbody>' + rowsD + '</tbody></table></div>' +
        '<div><p class="r-panel-h">Forwarding table at a (first hop out)</p><table class="dj"><thead><tr><th>Dest.</th><th>Next hop</th></tr></thead><tbody>' + rowsF + '</tbody></table></div></div>';
      const trail = chain.slice(0, -1).map(x => 'p(' + x + ') = ' + P[x]).join(', ');
      ui.readout.textContent = 'Destination ' + dest + ': ' + trail + '. ' +
        (hop === dest ? 'The predecessor is a itself, so the least-cost path is the direct link and the next hop is ' + dest + '.'
          : 'The trail reaches a from ' + hop + ', so the first hop out of a is ' + hop + ', even though ' + dest + '\'s predecessor is ' + P[dest] + '.') +
        ' All three destinations share next hop b.';
    }
    modes(ui.modes, [['b', 'Destination b'], ['c', 'Destination c'], ['d', 'Destination d']], dest, v => { dest = v; render(); });
    render();
  }

  /* =====================================================================
     19. Distance vector: what one router actually knows
     ===================================================================== */
  function dvview(root) {
    const ui = shell(root, 'Distance vector from u\'s point of view', 'Left: the real network. Right: everything u actually knows when it computes its cost to z.');
    const NB = [['v', 45, 2, 5], ['x', 115, 1, 3], ['w', 185, 5, 3]];
    const ST = [
      'u knows only its own links: c(u,v) = 2, c(u,x) = 1, c(u,w) = 5. It has no map of the rest of the network.',
      'Each neighbour sends u its distance vector: its current best costs to every destination. For z: v reports 5, x reports 3, w reports 3.',
      'Where those numbers come from: each neighbour ran the same calculation with its own neighbours\' reports. x\'s 3, for example, is x → y → z = 1 + 2 in the real network (left).',
      'u adds its link cost to each report: via v 2 + 5 = 7, via x 1 + 3 = 4, via w 5 + 3 = 8.',
      'u takes the smallest: Du(z) = 4 with next hop x. The real path is u → x → y → z, but u never learns that. It only needed x\'s number 3.'
    ];
    let s = 0;
    const id = 'dv' + (++uid);
    function render() {
      /* left: the real network */
      const lst = { node: {}, edge: {}, tag: {} };
      Object.keys(LEC.pos).forEach(n => { lst.node[n] = 'fade'; });
      if (s >= 1 && s <= 3) ['v', 'x', 'w'].forEach(n => { lst.node[n] = ''; });
      lst.node.u = ''; lst.node.z = 'done';
      if (s === 2) { lst.edge[ek('x', 'y')] = 'upd'; lst.edge[ek('y', 'z')] = 'upd'; lst.node.x = 'upd'; lst.node.y = ''; lst.tag.x = ['Dx(z) = 1 + 2 = 3', 'upd']; }
      if (s === 4) { ['u-x', 'x-y', 'y-z'].forEach(k => { lst.edge[k] = 'path'; }); lst.node.x = 'sel'; lst.node.y = ''; }
      /* right: u's view */
      let b = arrowDefs(id, 'var(--t2)');
      NB.forEach(nb => {
        const y = nb[1], best = s === 4 && nb[0] === 'x';
        b += '<line x1="40" y1="115" x2="160" y2="' + y + '" stroke="' + (best ? 'var(--accent)' : 'var(--chart-muted)') + '" stroke-width="' + (best ? 4 : 1.8) + '"/>';
        const mx = 100, my = (115 + y) / 2;
        b += rect(mx - 9, my - 9, 18, 18, 'var(--paper-2)') + txt(mx, my + 5, String(nb[2]), 'text-anchor="middle" font-weight="700" fill="var(--ink-2)"');
        b += '<circle cx="165" cy="' + y + '" r="15" fill="' + (best ? 'var(--accent)' : 'var(--paper-2)') + '" stroke="' + (best ? 'var(--accent)' : 'var(--chart-muted)') + '" stroke-width="2"/>';
        b += txt(165, y + 5, nb[0], 'text-anchor="middle" font-size="15" font-weight="700" fill="' + (best ? 'var(--accent-ink)' : 'var(--ink)') + '"');
        if (s >= 1) {
          const label = s >= 3 ? nb[2] + ' + ' + nb[3] + ' = ' + (nb[2] + nb[3]) : 'D' + nb[0] + '(z) = ' + nb[3];
          const col = s === 4 ? (best ? 'var(--accent)' : 'var(--ink-2)') : s === 3 ? 'var(--t3)' : 'var(--t2)';
          b += rect(194, y - 14, 128, 28, 'var(--paper)', 'stroke="' + col + '" stroke-width="' + (best || s === 3 ? 2 : 1.5) + '"');
          b += txtS(258, y + 5, label, 'text-anchor="middle" font-size="13" font-weight="700" font-family="var(--mono)" fill="' + col + '"');
          if (s === 1) b += '<line x1="190" y1="' + (y + 8) + '" x2="62" y2="' + (115 + (y - 115) * 0.12 + 8) + '" stroke="var(--t2)" stroke-width="1.4" stroke-dasharray="4 3" marker-end="url(#' + id + ')" opacity="0.8"/>';
        }
      });
      b += '<circle cx="40" cy="115" r="16" fill="var(--ok)"/>' + txt(40, 120, 'u', 'text-anchor="middle" font-size="15" font-weight="700" fill="var(--paper)"');
      b += txtS(40, 150, s === 4 ? 'Du(z) = 4' : 'Du(z) = ?', 'text-anchor="middle" font-size="13" font-weight="700" font-family="var(--mono)" fill="' + (s === 4 ? 'var(--accent)' : 'var(--ink-2)') + '"');
      if (s === 4) b += txt(40, 168, 'via x', 'text-anchor="middle" font-size="13" font-weight="700" fill="var(--accent)"');
      ui.stage.innerHTML = '<div class="r-pair"><div><p class="r-panel-h">Actual network (u can\'t see this)</p>' + drawGraph(LEC, lst, 'The real network; only part of it is relevant') +
        '</div><div><p class="r-panel-h">What u knows</p>' + svg(330, 230, b, 'Router u, its three links and its neighbours\' reports') + '</div></div>';
      ui.readout.innerHTML = dsubH('Step ' + (s + 1) + ' of ' + ST.length + '. ' + ST[s]);
    }
    transport(ui.controls, () => { if (s >= ST.length - 1) return false; s++; render(); return s < ST.length - 1; }, () => { s = 0; render(); }, 2600);
    render();
  }

  /* =====================================================================
     19. Distance vector: a link-cost drop spreading (K&R Fig. 5.7a, x y z renamed A B C)
     ===================================================================== */
  function dvchange(root) {
    const ui = shell(root, 'A link-cost change spreading', 'Destination A. Only the costs to A are shown. B and C know their own links and what the other last reported.');
    /* ab: c(A,B); cHeard: what C last heard from B; bHeard: what B last heard from C */
    const ST = [
      { ab: 4, bHeard: 5, cHeard: 4, DB: 4, nB: 'A', DC: 5, nC: 'B', act: null, msg: null,
        t: 'Before the change: B reaches A directly for 4. C reaches A for 5 via B (1 + 4), not directly for 50. Nothing is being sent.' },
      { ab: 1, bHeard: 5, cHeard: 4, DB: 4, nB: 'A', DC: 5, nC: 'B', act: 'link', msg: null,
        t: 'The A–B link cost drops from 4 to 1. B notices, because it\'s B\'s own link. C has no idea yet.' },
      { ab: 1, bHeard: 5, cHeard: 4, DB: 1, nB: 'A', DC: 5, nC: 'B', act: 'B', msg: null, chB: true,
        t: 'B recomputes: direct 1 + 0 = 1, via C 1 + 5 = 6. New DB(A) = 1 (was 4). Its vector changed, so it must tell its neighbours.' },
      { ab: 1, bHeard: 5, cHeard: 1, DB: 1, nB: 'A', DC: 5, nC: 'B', act: null, msg: ['B', 'C', 'B: to A = 1'],
        t: 'B sends its new distance vector to its neighbours. C now hears "B can reach A for 1".' },
      { ab: 1, bHeard: 5, cHeard: 1, DB: 1, nB: 'A', DC: 2, nC: 'B', act: 'C', msg: null, chC: true,
        t: 'C recomputes: direct 50 + 0 = 50, via B 1 + 1 = 2. New DC(A) = 2 via B (was 5). Changed, so C notifies its neighbours.' },
      { ab: 1, bHeard: 2, cHeard: 1, DB: 1, nB: 'A', DC: 2, nC: 'B', act: null, msg: ['C', 'B', 'C: to A = 2'],
        t: 'C sends its new vector. B now hears "C can reach A for 2".' },
      { ab: 1, bHeard: 2, cHeard: 1, DB: 1, nB: 'A', DC: 2, nC: 'B', act: 'B', msg: null, quiet: true,
        t: 'B recomputes: direct 1 + 0 = 1, via C 1 + 2 = 3. Still 1, so its vector didn\'t change and it sends nothing. No more messages: the update has finished (self-stopping).' }
    ];
    const POS = { A: [55, 125], B: [235, 45], C: [235, 205] };
    let s = 0;
    const id = 'dc' + (++uid);
    function render() {
      const st = ST[s];
      let b = arrowDefs(id, 'var(--t2)');
      const line = (a, c, cost, hl) => {
        const p = POS[a], q = POS[c], mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2;
        return '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + q[0] + '" y2="' + q[1] + '" stroke="' + (hl ? 'var(--t3)' : 'var(--chart-muted)') + '" stroke-width="' + (hl ? 3.5 : 1.8) + '"/>' +
          rect(mx - 6 - 4 * cost.length, my - 10, 12 + 8 * cost.length, 20, 'var(--paper-2)') +
          txt(mx, my + 5, cost, 'text-anchor="middle" font-weight="700" fill="' + (hl ? 'var(--t3)' : 'var(--ink-2)') + '"');
      };
      b += line('A', 'B', s === 0 ? '4' : s === 1 ? '4 → 1' : '1', s === 1);
      b += line('B', 'C', '1', false) + line('A', 'C', '50', false);
      if (st.msg) {
        const p = POS[st.msg[0]], q = POS[st.msg[1]], off = 26;
        b += '<line x1="' + (p[0] + off) + '" y1="' + (p[1] + (q[1] > p[1] ? 20 : -20)) + '" x2="' + (q[0] + off) + '" y2="' + (q[1] + (q[1] > p[1] ? -20 : 20)) + '" stroke="var(--t2)" stroke-width="2.5" marker-end="url(#' + id + ')"/>';
        b += rect(268, 113, 112, 24, 'var(--paper)', 'stroke="var(--t2)" stroke-width="1.5"') + txt(324, 130, st.msg[2], 'text-anchor="middle" font-size="12.5" font-weight="700" font-family="var(--mono)" fill="var(--t2)"');
      }
      Object.keys(POS).forEach(n => {
        const p = POS[n], act = st.act === n;
        b += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="16" fill="' + (n === 'A' ? 'var(--ok)' : act ? 'var(--accent)' : 'var(--paper-2)') + '" stroke="' + (n === 'A' ? 'var(--ok)' : act ? 'var(--accent)' : 'var(--chart-muted)') + '" stroke-width="2"/>';
        b += txt(p[0], p[1] + 5, n, 'text-anchor="middle" font-size="15" font-weight="700" fill="' + (n === 'A' ? 'var(--paper)' : act ? 'var(--accent-ink)' : 'var(--ink)') + '"');
      });
      b += txt(55, 160, 'destination', 'text-anchor="middle" font-size="12" fill="var(--ink-2)"');
      b += txtS(235, 18, 'DB(A) = ' + st.DB, 'text-anchor="middle" font-size="13" font-weight="700" font-family="var(--mono)" fill="' + (st.chB ? 'var(--t3)' : 'var(--ink)') + '"');
      b += txtS(235, 242, 'DC(A) = ' + st.DC + ' via ' + st.nC, 'text-anchor="middle" font-size="13" font-weight="700" font-family="var(--mono)" fill="' + (st.chC ? 'var(--t3)' : 'var(--ink)') + '"');
      const card = (who, rows, D, ch, act) => {
        const best = Math.min(rows[0][2], rows[1][2]), stale = best !== D;
        return '<div class="dv-card' + (act ? ' act' : '') + '"><p class="r-panel-h">' + who + '\'s calculation</p>' +
          rows.map(r => '<div class="dv-row' + (!stale && r[2] === D ? ' best' : '') + '"><span>' + dsubH(r[0]) + '</span><code>' + r[1] + '</code></div>').join('') +
          '<div class="dv-row total"><span>' + dsubH('D' + who + '(A)') + (stale ? ' <em class="dv-stale">not recomputed yet</em>' : '') + '</span><code' + (ch ? ' class="chg"' : '') + '>' + D + '</code></div></div>';
      };
      const bDirect = st.ab, bVia = 1 + st.bHeard, cDirect = 50, cVia = 1 + st.cHeard;
      const side = card('B', [['direct: c(B,A) + 0', st.ab + ' + 0 = ' + bDirect, bDirect], ['via C: c(B,C) + DC(A)', '1 + ' + st.bHeard + ' = ' + bVia, bVia]], st.DB, st.chB, st.act === 'B') +
        card('C', [['direct: c(C,A) + 0', '50 + 0 = 50', cDirect], ['via B: c(C,B) + DB(A)', '1 + ' + st.cHeard + ' = ' + cVia, cVia]], st.DC, st.chC, st.act === 'C');
      ui.stage.innerHTML = '<div class="r-pair dv-pair"><div>' + svg(390, 255, b, 'Three routers A, B, C; destination A') + '</div><div class="dv-side">' + side +
        '<p class="dv-foot">' + dsubH('In B\'s card, DC(A) is the value C last sent to B (and vice versa). It stays as it was until a new vector arrives.') + '</p></div></div>';
      ui.readout.innerHTML = dsubH('Step ' + (s + 1) + ' of ' + ST.length + '. ' + st.t);
    }
    transport(ui.controls, () => { if (s >= ST.length - 1) return false; s++; render(); return s < ST.length - 1; }, () => { s = 0; render(); }, 2600);
    render();
  }

  /* =====================================================================
     19. Autonomous systems: BGP picks the gateway, OSPF reaches it
     ===================================================================== */
  function asroute(root) {
    const ui = shell(root, 'Reaching X from inside AS1', 'Routers grouped into three autonomous systems (Routing Protocols slides 43–51).');
    const P = {
      '1a': [70, 165], '1b': [70, 240], '1c': [205, 165], '1d': [205, 240],
      '2a': [270, 55], '2b': [345, 30], '2d': [345, 82], '2c': [420, 55],
      '3a': [480, 165], '3b': [585, 165], '3c': [480, 240], '3d': [585, 240]
    };
    const INTRA = [['1a', '1b'], ['1a', '1c'], ['1b', '1d'], ['1c', '1d'], ['2a', '2b'], ['2a', '2d'], ['2b', '2c'], ['2d', '2c'], ['3a', '3b'], ['3a', '3c'], ['3b', '3d'], ['3c', '3d']];
    const EBGP = [['1c', '2a'], ['1c', '3a'], ['2c', '3a']];
    const ST = [
      'Three ASes. Grey links are inside an AS: intra-AS routing (OSPF here). Blue links join gateway routers (1c, 2a, 2c, 3a) in different ASes: inter-AS routing, BGP.',
      'eBGP, between ASes: 3a advertises the path "AS3, X" to 1c. 2a advertises "AS2, AS3, X" (AS2 learned AS3, X at 2c and spread it inside AS2 with iBGP). 1c now knows two paths to X.',
      'Policy: based on AS1\'s policy, gateway 1c chooses AS3, X. BGP picks routes by reachability and policy, not purely by cost.',
      'iBGP, inside AS1: 1c tells 1a, 1b and 1d "the path to X goes through 1c". They now know which gateway to aim for, but not how to get there.',
      'OSPF, inside AS1: at 1d, intra-AS routing says 1c is reached on interface 1. So 1d\'s forwarding table sends X out on interface 1 too. (At 1a, the same reasoning gives interface 2.)'
    ];
    let s = 0;
    const id = 'as' + (++uid);
    function render() {
      let b = arrowDefs(id, 'var(--t2)') + arrowDefs(id + 'b', 'var(--accent)');
      const box = (x, y, w, h, name, low) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="14" fill="var(--paper)" stroke="var(--rule)" stroke-width="1.5"/>' + txt(x + 10, low ? y + h - 9 : y + 18, name, 'font-size="12.5" font-weight="700" fill="var(--ink-2)"');
      b += box(28, 125, 215, 150, 'AS1') + box(232, 6, 218, 100, 'AS2') + box(442, 125, 180, 150, 'AS3', true);
      b += '<rect x="640" y="150" width="34" height="30" rx="8" fill="var(--ok)"/>' + txt(657, 170, 'X', 'text-anchor="middle" font-weight="700" fill="var(--paper)"');
      b += '<line x1="600" y1="165" x2="640" y2="165" stroke="var(--chart-muted)" stroke-width="1.8"/>';
      const ln = (a, c, stroke, w, dash) => '<line x1="' + P[a][0] + '" y1="' + P[a][1] + '" x2="' + P[c][0] + '" y2="' + P[c][1] + '" stroke="' + stroke + '" stroke-width="' + w + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
      INTRA.forEach(e => { b += ln(e[0], e[1], s === 4 && ek(e[0], e[1]) === ek('1c', '1d') ? 'var(--ok)' : 'var(--chart-muted)', s === 4 && ek(e[0], e[1]) === ek('1c', '1d') ? 4 : 1.8); });
      EBGP.forEach(e => { const chosen = s >= 2 && ek(e[0], e[1]) === ek('1c', '3a'); b += ln(e[0], e[1], 'var(--accent)', chosen ? 4.5 : 2.5, s >= 2 && !chosen && e[0] === '1c' ? '6 5' : ''); });
      const ad = (x, y, t, col) => rect(x - 4.2 * t.length - 8, y - 12, 8.4 * t.length + 16, 22, 'var(--paper-2)', 'stroke="' + col + '" stroke-width="1.5"') + txt(x, y + 4, t, 'text-anchor="middle" font-size="12" font-weight="700" font-family="var(--mono)" fill="' + col + '"');
      if (s === 1) {
        /* direction of each advertisement: toward 1c */
        b += '<line x1="400" y1="182" x2="290" y2="182" stroke="var(--accent)" stroke-width="2" marker-end="url(#' + id + 'b)"/>';
        b += '<line x1="292" y1="82" x2="242" y2="160" stroke="var(--accent)" stroke-width="2" marker-end="url(#' + id + 'b)"/>';
      }
      if (s === 1 || s === 2) {
        b += ad(342, 150, 'AS3, X', 'var(--accent)');
        b += ad(195, 92, 'AS2, AS3, X', s === 2 ? 'var(--ink-2)' : 'var(--accent)');
        if (s === 2) b += txt(342, 186, 'chosen by policy', 'text-anchor="middle" font-size="12" font-weight="700" fill="var(--accent)"');
      }
      if (s === 3) {
        [['1a', -12, 0], ['1b', -10, -10], ['1d', 0, -14]].forEach(t => {
          const a = P['1c'], c = P[t[0]];
          b += '<path d="M' + (a[0] - 10) + ' ' + (a[1] + 12) + ' Q' + ((a[0] + c[0]) / 2 + t[1]) + ' ' + ((a[1] + c[1]) / 2 + 26 + t[2]) + ' ' + (c[0] + (c[0] < a[0] ? 18 : 0)) + ' ' + (c[1] - (c[1] > a[1] ? 18 : 0)) + '" fill="none" stroke="var(--t2)" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#' + id + ')"/>';
        });
        b += ad(135, 290, '"X via 1c"', 'var(--t2)');
      }
      if (s === 4) {
        b += txt(225, 205, 'if 1', 'font-size="12" font-weight="700" fill="var(--ok)"');
        b += rect(30, 280, 212, 46, 'var(--paper-2)', 'stroke="var(--ok)" stroke-width="1.5"');
        b += txt(40, 299, '1d: dest 1c → interface 1', 'font-size="12.5" font-family="var(--mono)" fill="var(--ink)"');
        b += txt(40, 318, '1d: dest X  → interface 1', 'font-size="12.5" font-weight="700" font-family="var(--mono)" fill="var(--ok)"');
      }
      Object.keys(P).forEach(n => {
        const gw = ['1c', '2a', '2c', '3a'].indexOf(n) >= 0;
        const hl = (s >= 1 && s <= 3 && n === '1c') || (s === 4 && n === '1d');
        b += '<circle cx="' + P[n][0] + '" cy="' + P[n][1] + '" r="15" fill="' + (hl ? 'var(--accent)' : 'var(--paper-2)') + '" stroke="' + (hl ? 'var(--accent)' : gw ? 'var(--accent)' : 'var(--chart-muted)') + '" stroke-width="' + (gw ? 2.5 : 1.8) + '"/>';
        b += txt(P[n][0], P[n][1] + 4.5, n, 'text-anchor="middle" font-size="12.5" font-weight="700" fill="' + (hl ? 'var(--accent-ink)' : 'var(--ink)') + '"');
      });
      ui.stage.innerHTML = svg(680, 335, b, 'Three autonomous systems with gateway routers and destination X beyond AS3');
      ui.readout.textContent = 'Step ' + (s + 1) + ' of ' + ST.length + '. ' + ST[s];
    }
    transport(ui.controls, () => { if (s >= ST.length - 1) return false; s++; render(); return s < ST.length - 1; }, () => { s = 0; render(); }, 2800);
    render();
  }

  /* =====================================================================
     19. Traceroute: sender raises the starting TTL, routers lower it
     ===================================================================== */
  function traceroute(root) {
    const ui = shell(root, 'Traceroute, one probe at a time', 'Three routers between the sender and the destination. Real traceroute sends 3 probes per TTL; one is shown.');
    const NAMES = ['Sender', 'R1', 'R2', 'R3', 'Dest.'], XS = [50, 195, 340, 485, 630], Y = 70;
    const steps = [{ k: 'start' }];
    for (let n = 1; n <= 4; n++) {
      steps.push({ k: 'send', n: n, at: 0, ttl: n });
      let ttl = n;
      for (let h = 1; h <= 4; h++) {
        if (h === 4) { steps.push({ k: 'dest', n: n, at: 4, ttl: ttl }); steps.push({ k: 'done', n: n, at: 4, ttl: ttl }); break; }
        const inT = ttl; ttl--;
        if (ttl === 0) { steps.push({ k: 'expire', n: n, at: h, inT: inT }); steps.push({ k: 'icmp', n: n, at: h, inT: inT }); break; }
        steps.push({ k: 'fwd', n: n, at: h, inT: inT, ttl: ttl });
      }
    }
    let s = 0;
    const id = 'tr' + (++uid);
    function text(st) {
      const R = NAMES[st.at];
      switch (st.k) {
        case 'start': return 'Press Step. The sender will send probes with initial TTL 1, 2, 3 … until the destination answers.';
        case 'send': return st.n === 1 ? 'The sender sends a UDP probe with initial TTL = 1.'
          : 'The sender creates a NEW probe with initial TTL = ' + st.n + ', one more than the last. Nobody resends the expired probe.';
        case 'fwd': return R + ' receives the probe with TTL ' + st.inT + ' and decrements it to ' + st.ttl + '. Still above 0, so it forwards it.';
        case 'expire': return R + ' receives the probe with TTL ' + st.inT + ' and decrements it to 0. It discards the probe and sends an ICMP TTL-expired message (type 11, code 0) back to the sender.';
        case 'icmp': return 'The ICMP message reaches the sender. Its source address identifies ' + R + ' as hop ' + st.n + '; the sender records the round-trip time.';
        case 'dest': return 'The probe reaches the destination with TTL ' + st.ttl + '. Nothing is listening on that UDP port, so the destination replies ICMP port unreachable (type 3, code 3).';
        default: return 'Port unreachable tells the sender the destination itself answered, so traceroute stops. Route found: R1, R2, R3, destination.';
      }
    }
    function render() {
      const st = steps[s];
      let b = arrowDefs(id, 'var(--accent)') + arrowDefs(id + 'm', 'var(--t2)');
      b += '<line x1="' + XS[0] + '" x2="' + XS[4] + '" y1="' + Y + '" y2="' + Y + '" stroke="var(--chart-muted)" stroke-width="2"/>';
      if (st.k !== 'start' && st.at > 0) b += '<line x1="' + XS[0] + '" x2="' + (XS[st.at] - 22) + '" y1="' + Y + '" y2="' + Y + '" stroke="var(--accent)" stroke-width="4" marker-end="url(#' + id + ')"/>';
      NAMES.forEach((nm, i) => {
        const host = i === 0 || i === 4, here = st.k !== 'start' && st.at === i;
        const dead = here && (st.k === 'expire' || st.k === 'icmp');
        const stroke = dead ? 'var(--bad)' : here ? 'var(--accent)' : 'var(--chart-muted)';
        b += host ? rect(XS[i] - 30, Y - 16, 60, 32, 'var(--paper-2)', 'stroke="' + stroke + '" stroke-width="2.5"')
          : '<circle cx="' + XS[i] + '" cy="' + Y + '" r="17" fill="var(--paper-2)" stroke="' + stroke + '" stroke-width="2.5"/>';
        b += txt(XS[i], Y + 5, nm, 'text-anchor="middle" font-size="' + (host ? 12.5 : 13) + '" font-weight="700" fill="var(--ink)"');
      });
      if (st.k !== 'start' && st.k !== 'done' && st.k !== 'icmp') {
        const label = st.k === 'send' ? 'TTL ' + st.ttl : st.k === 'dest' ? 'TTL ' + st.ttl : 'TTL ' + st.inT + ' → ' + (st.k === 'expire' ? 0 : st.ttl);
        const col = st.k === 'expire' ? 'var(--bad)' : 'var(--accent)', w = 12 + 8 * label.length;
        b += rect(XS[st.at] - w / 2, Y - 50, w, 24, col) + txt(XS[st.at], Y - 33, label, 'text-anchor="middle" font-size="12.5" font-weight="700" font-family="var(--mono)" fill="var(--paper)"');
        if (st.k === 'expire') b += txt(XS[st.at] + 22, Y - 18, '✕ discarded', 'font-size="12" font-weight="700" fill="var(--bad)"');
      }
      if (st.k === 'expire' || st.k === 'icmp' || st.k === 'dest' || st.k === 'done') {
        const from = XS[st.at], arrived = st.k === 'icmp' || st.k === 'done';
        const lab = st.k === 'expire' || st.k === 'icmp' ? 'ICMP 11/0 from ' + NAMES[st.at] : 'ICMP 3/3 from destination';
        b += '<path d="M' + (from - 6) + ' ' + (Y + 22) + ' Q' + ((from + XS[0]) / 2) + ' ' + (Y + 80) + ' ' + (XS[0] + 12) + ' ' + (Y + 22) + '" fill="none" stroke="var(--t2)" stroke-width="' + (arrived ? 3 : 2) + '"' + (arrived ? '' : ' stroke-dasharray="6 4"') + ' marker-end="url(#' + id + 'm)"/>';
        b += txt((from + XS[0]) / 2, Y + 66, lab, 'text-anchor="middle" font-size="12.5" font-weight="700" fill="var(--t2)"');
      }
      const log = steps.slice(1, s + 1).filter(x => x.k === 'icmp' || x.k === 'done')
        .map(x => '<tr><td>' + x.n + '</td><td>' + (x.k === 'done' ? 'destination' : NAMES[x.at]) + '</td><td>' + (x.k === 'done' ? '3/3 port unreachable → stop' : '11/0 TTL expired') + '</td></tr>').join('');
      ui.stage.innerHTML = svg(680, 160, b, 'Sender, three routers and destination in a row') +
        '<p class="r-panel-h">Sender\'s results</p><table class="dj tr-log"><thead><tr><th>Initial TTL</th><th>Reply from</th><th>ICMP</th></tr></thead><tbody>' +
        (log || '<tr><td colspan="3" class="muted">nothing yet</td></tr>') + '</tbody></table>';
      ui.readout.textContent = (s ? 'Step ' + s + ' of ' + (steps.length - 1) + '. ' : '') + text(st);
    }
    transport(ui.controls, () => { if (s >= steps.length - 1) return false; s++; render(); return s < steps.length - 1; }, () => { s = 0; render(); }, 1700);
    render();
  }

  const DEMOS = { rdt3, util, gbnsr, srwin, tcpRetx, ewma, rwnd, dijkstra, fwdtrace, dvview, dvchange, asroute, traceroute };
  const FIGS = { four: figFour };
  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.demo[data-demo]').forEach(el => {
      const f = DEMOS[el.getAttribute('data-demo')];
      if (f) f(el);
    });
    document.querySelectorAll('.rfig[data-fig]').forEach(el => {
      const f = FIGS[el.getAttribute('data-fig')];
      if (f) f(el);
    });
  });
  /* Exposed for checking the routing numbers outside the page. */
  window.StudyRouting = { dijkstraStates: dijkstraStates, LEC: LEC, FOUR: FOUR };
})();
