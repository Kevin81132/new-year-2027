(() => {
  'use strict';

  window.createClockSound = function createClockSound() {
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    const floor = 0.0001;
    const playing = new Set();
    let context;
    let master;
    let noise;
    let bgmBus;
    let bgmTimer = null;
    let bgmStep = 0;
    let bgmPhase = 'idle';
    let requested = false;

    const recordings = {};
    let nextBoom = 0, lastWhistle = -1;
    const files = ['boom1','boom2','boom3','boom4','crackle','whistle'].map(name =>
      fetch('./sounds/'+name+'.mp3').then(r=>r.ok?r.arrayBuffer():null)
        .then(data=>({name,data})).catch(()=>null));

    function sample(name, start, level, speed=1) {
      if (!recordings[name]) return false;
      const source=context.createBufferSource();
      source.buffer=recordings[name];
      source.playbackRate.value=speed;
      const gain=context.createGain();
      gain.gain.value=level;
      source.connect(gain).connect(master);
      playing.add(source);
      source.onended=()=>{
        playing.delete(source);
        source.disconnect();
        gain.disconnect();
      };
      source.start(start);
      return true;
    }

    function prepare() {
      context = new AudioEngine();
      for(const file of files) file.then(async item=>{
        if(item?.data) recordings[item.name]=await context.decodeAudioData(item.data);
      }).catch(()=>{}); // Keep the synthesized fallback for unavailable clips.
      master = context.createDynamicsCompressor();
      master.threshold.value = -17;
      master.knee.value = 18;
      master.ratio.value = 5;
      master.attack.value = 0.004;
      master.release.value = 0.25;
      const output = context.createGain();
      output.gain.value = 0.72;
      master.connect(output).connect(context.destination);

      const length = Math.ceil(context.sampleRate * 2.6);
      noise = context.createBuffer(1, length, context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let index = 0; index < samples.length; index++) {
        samples[index] = Math.random() * 2 - 1;
      }

      // Warm stereo hall reverb bus for ambient New Year background music
      const sr = context.sampleRate;
      const irLen = Math.floor(sr * 2.2);
      const irBuf = context.createBuffer(2, irLen, sr);
      for (let ch = 0; ch < 2; ch++) {
        const d = irBuf.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < irLen; i++) {
          const t = i / sr;
          lp += 0.14 * ((Math.random() * 2 - 1) - lp);
          d[i] = lp * Math.exp(-t * 1.9) * 0.45;
        }
      }
      const conv = context.createConvolver();
      conv.buffer = irBuf;
      const dry = context.createGain();
      dry.gain.value = 0.72;
      const wet = context.createGain();
      wet.gain.value = 0.48;
      bgmBus = context.createGain();
      bgmBus.gain.value = 0.85;
      bgmBus.connect(dry).connect(master);
      bgmBus.connect(conv).connect(wet).connect(master);
    }

    function playFanfare() {
      if (!ready() || !bgmBus) return;
      const now = context.currentTime;
      // Triumphant C-major 9th New Year 2027 Fanfare!
      const fanfare = [130.81, 261.63, 329.63, 392.00, 523.25, 587.33, 659.25, 783.99, 1046.50];
      fanfare.forEach((freq, idx) => {
        const osc = context.createOscillator();
        const lp = context.createBiquadFilter();
        const g = context.createGain();
        osc.type = idx < 4 ? 'sawtooth' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.03);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(1600, now);
        lp.frequency.exponentialRampToValueAtTime(650, now + 3.2);
        g.gain.setValueAtTime(floor, now + idx * 0.03);
        g.gain.linearRampToValueAtTime(idx < 4 ? 0.028 : 0.022, now + idx * 0.03 + 0.08);
        g.gain.exponentialRampToValueAtTime(floor, now + 3.4);
        osc.connect(lp).connect(g).connect(bgmBus);
        osc.start(now + idx * 0.03);
        osc.stop(now + 3.5);
      });
    }

    function startBGM(phase = bgmPhase) {
      if (!context || !bgmBus) return;
      stopBGM();
      bgmPhase = phase;
      bgmStep = 0;

      const themes = {
        idle: {
          interval: 3600,
          chords: [
            [174.61, 220.00, 261.63, 329.63, 523.25], // Fmaj7
            [196.00, 246.94, 293.66, 392.00, 587.33], // G6
            [220.00, 261.63, 329.63, 392.00, 659.25], // Am9
            [164.81, 196.00, 246.94, 329.63, 493.88]  // Em7
          ],
          padVol: 0.026, arpVol: 0.018, lpHz: 780, arpStep: 520
        },
        countdown: {
          interval: 2000,
          chords: [
            [220.00, 261.63, 329.63, 440.00, 659.25], // Am (suspense)
            [174.61, 220.00, 261.63, 349.23, 523.25], // F
            [196.00, 246.94, 293.66, 392.00, 587.33], // G
            [164.81, 220.00, 246.94, 329.63, 659.25]  // E7sus4 (tension!)
          ],
          padVol: 0.036, arpVol: 0.024, lpHz: 1150, arpStep: 250
        },
        midnight: {
          interval: 2400,
          chords: [
            [261.63, 329.63, 392.00, 523.25, 783.99], // C (euphoric!)
            [196.00, 246.94, 293.66, 392.00, 783.99], // G
            [220.00, 261.63, 329.63, 440.00, 659.25], // Am
            [174.61, 220.00, 261.63, 349.23, 698.46]  // F
          ],
          padVol: 0.038, arpVol: 0.026, lpHz: 1450, arpStep: 300
        }
      };

      const playBar = () => {
        if (!ready() || !bgmBus) return;
        const cfg = themes[bgmPhase] || themes.idle;
        const now = context.currentTime;
        const ch = cfg.chords[bgmStep % cfg.chords.length];
        bgmStep++;
        const barSec = cfg.interval / 1000;

        // Warm pad swell
        ch.slice(0, 4).forEach((freq, idx) => {
          const osc = context.createOscillator();
          const lp = context.createBiquadFilter();
          const g = context.createGain();
          osc.type = idx === 0 ? 'triangle' : (bgmPhase === 'midnight' ? 'sawtooth' : 'sine');
          osc.frequency.setValueAtTime(freq, now);
          lp.type = 'lowpass';
          lp.frequency.value = cfg.lpHz;
          g.gain.setValueAtTime(floor, now);
          g.gain.linearRampToValueAtTime(idx === 0 ? cfg.padVol * 1.45 : cfg.padVol, now + barSec * 0.22);
          g.gain.exponentialRampToValueAtTime(floor, now + barSec + 0.35);
          osc.connect(lp).connect(g).connect(bgmBus);
          osc.start(now);
          osc.stop(now + barSec + 0.4);
        });

        // Countdown heartbeat pulse or Midnight joyful rhythm
        if (bgmPhase === 'countdown') {
          for (let b = 0; b < 2; b++) {
            const bt = now + b * (barSec * 0.5);
            tone('sine', 110, 42, bt, 0.28, 0.14, 0.01);
          }
        }

        // Sparkling celesta / celebration arpeggio
        const arp = [ch[1] * 2, ch[2] * 2, ch[3] * 2, ch[4] * 2, ch[3] * 2, ch[2] * 2];
        arp.forEach((freq, idx) => {
          const t = now + 0.08 + idx * (cfg.arpStep / 1000);
          if (t >= now + barSec) return;
          const osc = context.createOscillator();
          const g = context.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t);
          g.gain.setValueAtTime(floor, t);
          g.gain.linearRampToValueAtTime(cfg.arpVol, t + 0.02);
          g.gain.exponentialRampToValueAtTime(floor, t + 1.25);
          osc.connect(g).connect(bgmBus);
          osc.start(t);
          osc.stop(t + 1.3);
        });
      };
      playBar();
      bgmTimer = setInterval(playBar, (themes[bgmPhase] || themes.idle).interval);
    }

    function setPhase(nextPhase) {
      if (nextPhase === bgmPhase) return;
      bgmPhase = nextPhase;
      if (!ready()) return;
      if (nextPhase === 'midnight') playFanfare();
      startBGM(nextPhase);
    }

    function stopBGM() {
      if (bgmTimer) {
        clearInterval(bgmTimer);
        bgmTimer = null;
      }
    }

    function ready() {
      return requested && context && context.state === 'running';
    }

    function connectVoice(source, input, start, duration, level, attack, offset, filters = []) {
      const amplitude = context.createGain();
      const tail = start + duration;
      amplitude.gain.setValueAtTime(floor, start);
      amplitude.gain.linearRampToValueAtTime(level, start + attack);
      amplitude.gain.exponentialRampToValueAtTime(floor, tail);
      input.connect(amplitude).connect(master);
      playing.add(source);
      source.onended = () => {
        source.disconnect();
        filters.forEach(filter => filter.disconnect());
        amplitude.disconnect();
        playing.delete(source);
      };
      if (offset === undefined) source.start(start);
      else source.start(start, offset);
      source.stop(tail);
    }

    function texture(type, frequency, endFrequency, start, duration, level, attack, resonance = 0.7) {
      const source = context.createBufferSource();
      source.buffer = noise;
      const filter = context.createBiquadFilter();
      filter.type = type;
      filter.Q.value = resonance;
      filter.frequency.setValueAtTime(frequency, start);
      filter.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
      source.connect(filter);
      const offset = Math.random() * (noise.duration - duration - 0.01);
      connectVoice(source, filter, start, duration, level, attack, offset, [filter]);
    }

    function tone(type, frequency, endFrequency, start, duration, level, attack) {
      const source = context.createOscillator();
      source.type = type;
      source.frequency.setValueAtTime(frequency, start);
      source.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
      connectVoice(source, source, start, duration, level, attack);
    }

    function stop() {
      stopBGM();
      if (!context) return;
      const cutoff = context.currentTime + 0.018;
      for (const voice of playing) {
        try {
          voice.stop(cutoff);
        } catch {
          // A finished voice may still be awaiting its ended event.
        }
      }
    }

    async function toggle() {
      if (!AudioEngine) return false;
      requested = !requested;
      if (!requested) {
        stop();
        return false;
      }
      try {
        if (!context) prepare();
        if (context.state !== 'running') await context.resume();
        if (ready()) startBGM();
      } catch {
        requested = false;
      }
      return Boolean(ready());
    }

    function cue(seconds) {
      if (!ready() || seconds < 1 || seconds > 10) return;
      const start = context.currentTime + 0.008;
      const pitch=[0,125,1046,349,1550,83,988,554,659,740,293][seconds];
      const length=seconds===1?.18:.48;
      const voice=seconds%3===0?'sine':seconds%2?'triangle':'sine';
      tone(voice,pitch,pitch*(seconds%2?.46:1.55),start,length,.18,.011);
      if(seconds===4||seconds===7)texture('highpass',4200,610,start,.27,.3,.003);
      if(seconds===8||seconds===6||seconds===9)tone('sine',pitch*1.5,pitch*2,start+.085,.43,.075,.016);
      if([10,5,3].includes(seconds))tone('sine',118,33,start,.57,.45,.008);
      if(seconds===1)tone('sine',144,1330,start+.56,.43,.12,.27);
    }

    function launch() {
      if (!ready()) return;
      const start = context.currentTime + 0.008;
      if(start-lastWhistle<.36)return;
      lastWhistle=start;
      if(sample('whistle',start,.27,1+Math.random()*.1))return;
      texture('bandpass', 470, 2400, start, 0.63, 0.22, 0.13, 1.7);
      const pitch = 420 + Math.random() * 160;
      tone('sine', pitch, pitch * 3.2, start + 0.045, 0.52, 0.055, 0.11);
    }

    function burst(strength = 1) {
      if (!ready()) return;
      const force = Number.isFinite(strength) ? Math.min(1.3, Math.max(0.35, strength)) : 1;
      const start = context.currentTime + 0.006;
      if(sample('boom'+(1+nextBoom++%4),start,.8*force,.95+.1*Math.random())){
        if(nextBoom%3===0||force>1)sample('crackle',start+.19,.28*force,1.08);
        return;
      }
      texture('lowpass', 1150, 80, start, 1.24, 0.66 * force, 0.017);
      texture('highpass', 750, 350, start, 0.26, 0.35 * force, 0.004);
      tone('sine', 102, 41, start, 0.94, 0.5 * force, 0.021);

      for (let spark = 0; spark < 7; spark++) {
        const delay = 0.055 + spark * 0.079 + Math.random() * 0.065;
        const frequency = 1900 + Math.random() * 2900;
        const level = (0.18 - spark * 0.016) * force;
        texture('bandpass', frequency, frequency * 0.62, start + delay, 0.1, level, 0.002, 1.15);
      }

      texture('lowpass', 720, 140, start + 0.23, 1.31, 0.17 * force, 0.095);
    }

    function unlock(){
      if(!AudioEngine)return;
      if(!context)prepare();
      context.resume().catch(()=>{});
    }
    return { toggle, cue, launch, burst, stop, unlock, setPhase };
  };
})();
