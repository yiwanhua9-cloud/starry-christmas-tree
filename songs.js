// Christmas carols as a small music box. All melodies are traditional or 19th century and in the public domain.
// "note:beats", bars split by |, one or two chords per bar.
const Songs = [
  {id: 'jingle', name: '铃儿响叮当', bpm: 176, beat: 4, bells: 1, mel: 'E5 E5 E5:2|E5 E5 E5:2|E5 G5 C5:1.5 D5:.5|E5:4|F5 F5 F5:1.5 F5:.5|F5 E5 E5 E5:.5 E5:.5|E5 D5 D5 E5|D5:2 G5:2|E5 E5 E5:2|E5 E5 E5:2|E5 G5 C5:1.5 D5:.5|E5:4|F5 F5 F5:1.5 F5:.5|F5 E5 E5 E5:.5 E5:.5|G5 G5 F5 D5|C5:4|G4 E5 D5 C5|G4:3 G4:.5 G4:.5|G4 E5 D5 C5|A4:4|A4 F5 E5 D5|B4:4|G5 G5 F5 D5|E5:4|G4 E5 D5 C5|G4:4|G4 E5 D5 C5|A4:3 A4|A4 F5 E5 D5|G5 G5 G5 G5|A5 G5 F5 D5|C5:2 G5:2',
    ch: 'C|C|C|C|F|C|D7|G|C|C|C|C|F|C|G7|C|C|C|C|F|F|G|G7|C|C|C|C|F|F|C|G7|C'},
  {id: 'silent', name: '平安夜', bpm: 88, beat: 3, mel: 'G4:1.5 A4:.5 G4|E4:3|G4:1.5 A4:.5 G4|E4:3|D5:2 D5|B4:3|C5:2 C5|G4:3|A4:2 A4|C5:1.5 B4:.5 A4|G4:1.5 A4:.5 G4|E4:3|A4:2 A4|C5:1.5 B4:.5 A4|G4:1.5 A4:.5 G4|E4:3|D5:2 D5|F5:1.5 D5:.5 B4|C5:3|E5:3|C5 G4 E4|G4:1.5 F4:.5 D4|C4:3|R:3',
    ch: 'C|C|C|C|G|G7|C|C|F|F|C|C|F|F|C|C|G|G7|C|C|C|G7|C|C'},
  {id: 'tannen', name: '圣诞树之歌', bpm: 104, beat: 3, mel: 'R:2.5 G4:.5|C5:.75 C5:.25 C5 D5|E5:.75 E5:.25 E5:1.5 E5:.5|D5:.5 E5:.5 F5 B4|D5 C5 R:.5 G4:.5|C5:.75 C5:.25 C5 D5|E5:.75 E5:.25 E5:1.5 E5:.5|D5:.5 E5:.5 F5 B4|D5 C5 R:.5 G5:.5|G5:.5 E5:.5 A5:1.5 G5:.5|G5:.5 F5:.5 F5:1.5 F5:.5|F5:.5 D5:.5 G5:1.5 F5:.5|F5:.5 E5:.5 E5 R:.5 G4:.5|C5:.75 C5:.25 C5 D5|E5:.75 E5:.25 E5:1.5 E5:.5|D5:.5 E5:.5 F5 B4|D5 C5:2',
    ch: 'C|C|C|G7|C|C|C|G7|C|C|Dm|G7|C|C|C|G7|C'},
  {id: 'wish', name: '祝你圣诞快乐', bpm: 160, beat: 3, bells: 1, mel: 'R:2 G4|C5 C5:.5 D5:.5 C5:.5 B4:.5|A4 A4 A4|D5 D5:.5 E5:.5 D5:.5 C5:.5|B4 G4 G4|E5 E5:.5 F5:.5 E5:.5 D5:.5|C5 A4 G4:.5 G4:.5|A4 D5 B4|C5:2 G4|C5 C5 C5|B4:2 B4|C5 B4 A4|G4:2 D5|E5 D5 C5|G5 G4 G4:.5 G4:.5|A4 D5 B4|C5:3',
    ch: 'C|C|F|D7|G|C|F|G7|C|C|G|D7|G|C|C|G7|C'},
  {id: 'deck', name: '装饰大厅', bpm: 168, beat: 4, bells: 1, mel: 'G5:1.5 F5:.5 E5 D5|C5 D5 E5 C5|D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5|C5 B4 C5:2|G5:1.5 F5:.5 E5 D5|C5 D5 E5 C5|D5:.5 E5:.5 F5:.5 D5:.5 E5:1.5 D5:.5|C5 B4 C5:2|D5:1.5 E5:.5 F5 D5|E5:1.5 F5:.5 G5 D5|E5:.5 F#5:.5 G5 A5:.5 B5:.5 C6|B5 A5 G5:2|G5:1.5 F5:.5 E5 D5|C5 D5 E5 C5|A5:.5 A5:.5 A5:.5 A5:.5 G5:1.5 F5:.5|E5 D5 C5:2',
    ch: 'C|C|G7 C|G7 C|C|C|G7 C|G7 C|G7|C G|C D7|D7 G|C|C|F C|G7 C'},
  {id: 'joy', name: '普世欢腾', bpm: 112, beat: 2, mel: 'C6 B5:.75 A5:.25|G5:1.5 F5:.5|E5 D5|C5:1.5 G5:.5|A5:1.5 A5:.5|B5:1.5 B5:.5|C6:1.5 C6:.5|C6:.5 B5:.5 A5:.5 G5:.5|G5:.75 F5:.25 E5:.5 C6:.5|C6:.5 B5:.5 A5:.5 G5:.5|G5:.75 F5:.25 E5:.5 E5:.5|E5:.5 E5:.5 E5:.5 E5:.25 F5:.25|G5:1.5 F5:.25 E5:.25|D5:.5 D5:.5 D5:.5 D5:.25 E5:.25|F5:1.5 E5:.25 D5:.25|C5:.5 C6 A5:.5|G5:.75 F5:.25 E5:.5 F5:.5|E5 D5|C5:2',
    ch: 'C|C|G|C|F|G|C|C|C|C|C|C|C|G|G7|F|C|G7|C'},
];
const CHORD = {C: [48, 52, 55], F: [53, 57, 60], G: [43, 47, 50], G7: [43, 53, 59], D7: [50, 54, 60], Dm: [50, 53, 57]};
const noteNo = s => {const m = /^([A-G])(#?)(\d)$/.exec(s); return {C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11}[m[1]] + (m[2] ? 1 : 0) + 12 * (+m[3] + 1);};
for (const s of Songs){ // expand to timed events, in beats
  s.ev = []; let bar = 0; const ch = s.ch.split('|');
  s.mel.split('|').forEach((b, i) => {let t = bar; for (const n of b.split(' ')){const [p, d] = n.split(':'), len = d ? +d : 1; if (p !== 'R')s.ev.push({t, d: len, n: noteNo(p), k: 'mel'}); t += len;}
    if (Math.abs(t - bar - s.beat) > 1e-6)console.error('bar length', s.id, i + 1, t - bar);
    const cs = ch[i].split(' '); for (let q = 0; q < s.beat; q++){const c = CHORD[cs[Math.min(cs.length - 1, Math.floor(q / s.beat * cs.length))]]; s.ev.push({t: bar + q, d: 1, n: s.beat === 2 ? c[q ? 1 : 0] + 0 : q === 0 ? c[0] : c[1 + (q - 1) % 2] + 0, k: q === 0 ? 'bass' : 'arp', c}); if (s.bells)s.ev.push({t: bar + q, d: .2, k: 'bell'});} bar += s.beat;});
  if (ch.length !== s.mel.split('|').length)console.error('chord count', s.id);
  s.len = bar; s.ev.sort((a, b) => a.t - b.t);
}
const Music = {
  cur: null, i: 0, t0: 0, loop: 0, flash: [], hum: null,
  play(id){const c = Snd.wake(true); if (!c)return; this.stop(true); this.cur = Songs.find(s => s.id === id) || Songs[0]; this.i = 0; this.t0 = c.currentTime + .18; this.loop = 0; this.timer = setInterval(() => this.feed(), 90); this.feed(); this.show();},
  stop(quiet){clearInterval(this.timer); this.cur = null; this.flash = []; if (this.bus && Snd.c){const g = this.bus.gain, t = Snd.c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + .12); this.bus = null;} if (!quiet)this.show();},
  next(){const k = Songs.indexOf(this.cur); this.play(Songs[(k + 1) % Songs.length].id);},
  feed(){const s = this.cur, c = Snd.c; if (!s || !c)return; const sp = 60 / s.bpm; if (!this.bus){this.bus = c.createGain(); this.bus.gain.value = 1; this.bus.connect(Snd.out());}
    for (;;){if (this.i >= s.ev.length){if (++this.loop >= 2){if (c.currentTime > this.t0 + s.len * sp + 1.2)this.next(); return;} this.t0 += s.len * sp; this.i = 0;}
      const e = s.ev[this.i], at = this.t0 + e.t * sp; if (at > c.currentTime + .45)return; this.i++; if (at < c.currentTime - .1)continue; this.voice(e, at, sp);}},
  voice(e, at, sp){const c = Snd.c, f = 440 * Math.pow(2, (e.n - 69) / 12), b = this.bus;
    if (e.k === 'mel'){Snd.ring(f, at, .15, Math.max(1.1, e.d * sp * 1.5), [[1, 1], [2, .3], [3.01, .16], [5.4, .07]], 'sine', b); this.flash.push([at, e.n]); this.hum = e.c;}
    else if (e.k === 'bell'){const n = c.createBufferSource(), h = c.createBiquadFilter(), g = c.createGain(); n.buffer = Snd.noise(); h.type = 'highpass'; h.frequency.value = 7200; g.gain.setValueAtTime(.028, at); g.gain.exponentialRampToValueAtTime(.0001, at + .11); n.connect(h); h.connect(g); g.connect(b); n.start(at); n.stop(at + .13);}
    else{Snd.ring(f, at, e.k === 'bass' ? .11 : .055, e.k === 'bass' ? 1.5 : .8, [[1, 1], [2, .25]], 'triangle', b); this.hum = e.c;}},
  // called every frame: a bauble lights up on each melody note
  tick(){const c = Snd.c; while (this.flash.length && c && this.flash[0][0] <= c.currentTime){const [, n] = this.flash.shift(), S = scene.balls, i = (n * 7 + (this.k = (this.k || 0) + 1) * 5) % S.length, q = S[i]; q.fl = 1; q.v += (i & 1 ? 1 : -1) * 2.6;}},
  show(){const p = !!this.cur, b = $('song'); b.setAttribute('aria-pressed', p); b.textContent = p ? '停：' + this.cur.name : '放圣诞歌'; for (const s of Songs)$('song-' + s.id).setAttribute('aria-pressed', s === this.cur);},
};
