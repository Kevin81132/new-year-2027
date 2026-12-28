    const state = {
      currentScene: 0,
      targetScene: 0,
      morphProgress: 1.0,
      isMorphing: false,
      morphDuration: 2.35,
      morphElapsed: 0,
      swipeDir: new THREE.Vector3(1, 0.15, 0),
      autoShow: true,
      autoTimer: 0,
      autoInterval: 11.5,
      soundEnabled: false,
      uiHidden: false,
      time: 0,
      shockwaveTime: -10,
      shockwaveOrigin: new THREE.Vector3(0, 0, 0),
      universeScale: 1.0,
      targetScale: 1.0,
      cameraTargetRotX: 0,
      cameraTargetRotY: 0,
      cameraRotX: 0,
      cameraRotY: 0,
      // Pointer / Mouse fallback
      pointerActive: false,
      pointerDown: false,
      pointerHoldTime: 0,
      pointerWorld: new THREE.Vector3(0, 0, 0),
      pointerPrevWorld: new THREE.Vector3(0, 0, 0),
      pointerVel: new THREE.Vector3(0, 0, 0),
      // Hand tracking state (supports up to 2 hands!)
      handTrackingActive: false,
      handsCount: 0,
      hands: [
        { active: false, pos: new THREE.Vector3(), prevPos: new THREE.Vector3(), vel: new THREE.Vector3(), indexTip: new THREE.Vector3(), gesture: 'NONE', prevGesture: 'NONE', pinchStrength: 0, fistStrength: 0, swipeHistory: [] },
        { active: false, pos: new THREE.Vector3(), prevPos: new THREE.Vector3(), vel: new THREE.Vector3(), indexTip: new THREE.Vector3(), gesture: 'NONE', prevGesture: 'NONE', pinchStrength: 0, fistStrength: 0, swipeHistory: [] }
      ],
      lastSwipeAt: 0,
      lastClapAt: 0,
      lastPeaceAt: 0,
      prevTwoHandDist: 0,
      twoHandHistory: [],
      chromaBoost: 0
    };

    // DOM refs
    const container = document.getElementById('canvas-container');
    const particleCountPill = document.getElementById('particle-count-pill');
    const fpsPill = document.getElementById('fps-pill');
    const modePill = document.getElementById('mode-pill');
    const toastEl = document.getElementById('toast');
    const handPip = document.getElementById('hand-pip');
    const gestureLabel = document.getElementById('gesture-label');
    const handBtn = document.getElementById('hand-btn');
    const handBtnLabel = document.getElementById('hand-btn-label');
    const handDot = document.getElementById('hand-dot');
    const webcamVideo = document.getElementById('webcam-video');
    const handOverlay = document.getElementById('hand-overlay');
    const handCtx = handOverlay.getContext('2d');

    let toastTimeout = null;
    function showToast(msg, duration = 4000) {
      toastEl.textContent = msg;
      toastEl.classList.add('show');
      clearTimeout(toastTimeout);
      toastTimeout = setTimeout(() => toastEl.classList.remove('show'), duration);
    }

    function showBanner() {
      // Removed center text banners per user preference
    }

    let mpHands = null;
    let webcamStream = null;
    let handLoopRunning = false;
    let isProcessingHandFrame = false;

    const HAND_CONNECTIONS = [
      [0,1],[1,2],[2,3],[3,4],
      [0,5],[5,6],[6,7],[7,8],
      [5,9],[9,10],[10,11],[11,12],
      [9,13],[13,14],[14,15],[15,16],
      [13,17],[17,18],[18,19],[19,20],[0,17]
    ];

    function dist2D(a, b) {
      const dx = a.x - b.x;
      const dy = a.y - b.y;
      return Math.hypot(dx, dy);
    }

    function classifyGesture(lm) {
      const wrist = lm[0];
      const palmSize = Math.max(0.04, dist2D(wrist, lm[9]));
      const thumbIndex = dist2D(lm[4], lm[8]) / palmSize;

      const idxExt = dist2D(wrist, lm[8])  > dist2D(wrist, lm[6])  * 1.12;
      const midExt = dist2D(wrist, lm[12]) > dist2D(wrist, lm[10]) * 1.12;
      const rngExt = dist2D(wrist, lm[16]) > dist2D(wrist, lm[14]) * 1.10;
      const pnkExt = dist2D(wrist, lm[20]) > dist2D(wrist, lm[18]) * 1.08;
      const extCount = (idxExt ? 1 : 0) + (midExt ? 1 : 0) + (rngExt ? 1 : 0) + (pnkExt ? 1 : 0);

      if (thumbIndex < 0.36 && extCount >= 1) return 'PINCH';
      if (extCount === 0) return 'FIST';
      if (idxExt && !midExt && !rngExt && !pnkExt) return 'POINT';
      if (idxExt && midExt && !rngExt && !pnkExt) return 'PEACE';
      if (extCount >= 3) return 'OPEN';
      return 'OPEN';
    }

    function landmarkToWorld(lm) {
      // Mirror X so moving hand right moves 3D light right
      const ndcX = (1.0 - lm.x) * 2.0 - 1.0;
      const ndcY = -(lm.y * 2.0 - 1.0);
      const aspect = window.innerWidth / window.innerHeight;
      const halfH = Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5)) * camera.position.z;
      const halfW = halfH * aspect;
      const z = THREE.MathUtils.clamp(-(lm.z || 0) * 65.0, -14, 14);
      return new THREE.Vector3(ndcX * halfW * 0.88, ndcY * halfH * 0.88, z);
    }

    function drawHandOverlay(results) {
      handCtx.clearRect(0, 0, handOverlay.width, handOverlay.height);
      if (!results.multiHandLandmarks) return;
      const w = handOverlay.width;
      const h = handOverlay.height;

      results.multiHandLandmarks.forEach((lm, idx) => {
        const stroke = idx === 0 ? '#00f5ff' : '#ffd97d';
        handCtx.strokeStyle = stroke;
        handCtx.lineWidth = 1.7;
        handCtx.beginPath();
        for (const [a, b] of HAND_CONNECTIONS) {
          handCtx.moveTo((1 - lm[a].x) * w, lm[a].y * h);
          handCtx.lineTo((1 - lm[b].x) * w, lm[b].y * h);
        }
        handCtx.stroke();

        for (let i = 0; i < lm.length; i++) {
          const isTip = (i === 4 || i === 8 || i === 12 || i === 16 || i === 20);
          handCtx.fillStyle = isTip ? '#ffd97d' : '#ffffff';
          handCtx.beginPath();
          handCtx.arc((1 - lm[i].x) * w, lm[i].y * h, isTip ? 3.2 : 1.8, 0, Math.PI * 2);
          handCtx.fill();
        }
      });
    }

    function onHandResults(results) {
      drawHandOverlay(results);
      const detected = results.multiHandLandmarks || [];
      state.handsCount = detected.length;
      const nowMs = performance.now();

      for (let hIdx = 0; hIdx < 2; hIdx++) {
        const hState = state.hands[hIdx];
        const lm = detected[hIdx];
        if (!lm) {
          // If pinching hand just disappeared/released, pop firework
          if (hState.active && hState.gesture === 'PINCH') {
            detonateFirework(hState.pos.x, hState.pos.y, hState.pos.z, 1.15);
          }
          hState.active = false;
          hState.gesture = 'NONE';
          hState.swipeHistory.length = 0;
          continue;
        }

        // Palm center (average of wrist + MCP knuckles)
        const palmLm = {
          x: (lm[0].x + lm[5].x + lm[9].x + lm[13].x + lm[17].x) / 5,
          y: (lm[0].y + lm[5].y + lm[9].y + lm[13].y + lm[17].y) / 5,
          z: (lm[0].z + lm[9].z) * 0.5
        };
        const worldPos = landmarkToWorld(palmLm);
        const tipPos = landmarkToWorld(lm[8]);

        if (!hState.active) {
          hState.pos.copy(worldPos);
          hState.prevPos.copy(worldPos);
          hState.vel.set(0, 0, 0);
        } else {
          hState.prevPos.copy(hState.pos);
          hState.pos.lerp(worldPos, 0.42);
          hState.vel.subVectors(hState.pos, hState.prevPos);
        }
        hState.indexTip.lerp(tipPos, 0.55);
        hState.active = true;

        hState.prevGesture = hState.gesture;
        hState.gesture = classifyGesture(lm);

        // Record short motion window for reliable swipe-to-transfer detection
        hState.swipeHistory.push({ x: 1.0 - palmLm.x, y: palmLm.y, t: nowMs });
        while (hState.swipeHistory.length > 0 && nowMs - hState.swipeHistory[0].t > 180) {
          hState.swipeHistory.shift();
        }

        // Primary hand gestures & transfers
        if (hIdx === 0) {
          // 1. SWIPE LEFT/RIGHT -> QUANTUM TRANSFER!
          if (hState.swipeHistory.length >= 4 && nowMs - state.lastSwipeAt > 1150) {
            const oldest = hState.swipeHistory[0];
            const newest = hState.swipeHistory[hState.swipeHistory.length - 1];
            const dx = newest.x - oldest.x;
            const dy = newest.y - oldest.y;
            const dtSec = Math.max(0.03, (newest.t - oldest.t) / 1000);
            const speedX = dx / dtSec;
            if (Math.abs(speedX) > 1.75 && Math.abs(dx) > 0.21 && Math.abs(dx) > Math.abs(dy) * 1.4) {
              state.lastSwipeAt = nowMs;
              const step = speedX > 0 ? 1 : -1;
              triggerTransfer(state.targetScene + step, new THREE.Vector3(step, -dy * 1.5, 0.1));
              emitSparkler(hState.pos.x, hState.pos.y, hState.pos.z, step * 18, 2, 0, 65, 'cyan');
            }
          }

          // 2. PINCH -> RELEASE: Detonate custom 3D firework at your fingertips!
          if (hState.prevGesture === 'PINCH' && hState.gesture !== 'PINCH') {
            detonateFirework(hState.indexTip.x, hState.indexTip.y, hState.indexTip.z, 1.25);
          }

          // 3. FIST -> OPEN PALM: 2027 Supernova Shockwave + Barrage!
          if (hState.prevGesture === 'FIST' && hState.gesture === 'OPEN') {
            state.shockwaveTime = state.time;
            state.shockwaveOrigin.copy(hState.pos);
            state.chromaBoost = 1.2;
            detonateFirework(hState.pos.x, hState.pos.y, hState.pos.z, 1.45, 'chrysanthemum');
            audio.playTransferChime();
            showBanner('HAND SUPERNOVA', '2027 SHOCKWAVE');
          }

          // 4. PEACE SIGN (✌️): Instant transfer to 2027 Monument!
          if (hState.gesture === 'PEACE' && nowMs - state.lastPeaceAt > 2400) {
            state.lastPeaceAt = nowMs;
            if (state.targetScene !== 0) {
              triggerTransfer(0, new THREE.Vector3(0, 1, 0));
            } else {
              triggerFinaleBarrage();
            }
          }

          // 5. POINT (1 Finger): Continuous New Year Sparkler Wand!
          if (hState.gesture === 'POINT') {
            emitSparkler(
              hState.indexTip.x, hState.indexTip.y, hState.indexTip.z,
              hState.vel.x * 16, hState.vel.y * 16 + 3, hState.vel.z * 12,
              28, 'gold'
            );
            if (Math.random() < 0.06) {
              detonateFirework(hState.indexTip.x, hState.indexTip.y, hState.indexTip.z, 0.72);
            }
          } else if (hState.gesture === 'OPEN' && hState.vel.length() > 0.35) {
            emitSparkler(
              hState.pos.x, hState.pos.y, hState.pos.z,
              hState.vel.x * 14, hState.vel.y * 14, hState.vel.z * 10,
              14, 'cyan'
            );
          } else if (hState.gesture === 'PINCH') {
            emitSparkler(hState.indexTip.x, hState.indexTip.y, hState.indexTip.z, 0, 0, 0, 12, 'plasma');
          }
        }
      }

      // BIMANUAL TWO-HAND MAGIC: Responsive Clap Detection for Grand Finale!
      if (state.handsCount === 2) {
        const lm0 = detected[0];
        const lm1 = detected[1];
        const p0 = { x: (lm0[0].x + lm0[9].x) * 0.5, y: (lm0[0].y + lm0[9].y) * 0.5 };
        const p1 = { x: (lm1[0].x + lm1[9].x) * 0.5, y: (lm1[0].y + lm1[9].y) * 0.5 };
        const rawDist = dist2D(p0, p1);

        state.twoHandHistory.push({ d: rawDist, t: nowMs });
        while (state.twoHandHistory.length > 0 && nowMs - state.twoHandHistory[0].t > 550) {
          state.twoHandHistory.shift();
        }
        let maxRecentDist = rawDist;
        for (let k = 0; k < state.twoHandHistory.length; k++) {
          if (state.twoHandHistory[k].d > maxRecentDist) maxRecentDist = state.twoHandHistory[k].d;
        }

        // Fire clap when hands come close (<0.21) after being apart (>0.26) within the last 550ms
        const closedEnough = rawDist < 0.21 && (maxRecentDist - rawDist) > 0.08 && maxRecentDist > 0.26;
        if (closedEnough && nowMs - state.lastClapAt > 1300) {
          state.lastClapAt = nowMs;
          state.twoHandHistory.length = 0;
          state.shockwaveTime = state.time;
          state.shockwaveOrigin.addVectors(state.hands[0].pos, state.hands[1].pos).multiplyScalar(0.5);
          emitSparkler(state.shockwaveOrigin.x, state.shockwaveOrigin.y, state.shockwaveOrigin.z, 0, 8, 0, 70, 'gold');
          triggerTransfer(state.targetScene + 1, new THREE.Vector3(0, 1, 0));
          triggerFinaleBarrage();
        }
        state.prevTwoHandDist = rawDist;
        gestureLabel.textContent = '2 HANDS · CLAP FINALE';
      } else {
        // Also catch claps where hands briefly overlap/occlude into 1 detected hand right on impact!
        if (state.handsCount === 1 && state.twoHandHistory.length >= 2 && nowMs - state.lastClapAt > 1300) {
          const lastEntry = state.twoHandHistory[state.twoHandHistory.length - 1];
          let maxRecentDist = 0;
          for (let k = 0; k < state.twoHandHistory.length; k++) {
            if (state.twoHandHistory[k].d > maxRecentDist) maxRecentDist = state.twoHandHistory[k].d;
          }
          if (nowMs - lastEntry.t < 200 && lastEntry.d < 0.25 && maxRecentDist > 0.30 && (maxRecentDist - lastEntry.d) > 0.08) {
            state.lastClapAt = nowMs;
            state.twoHandHistory.length = 0;
            state.shockwaveTime = state.time;
            state.shockwaveOrigin.copy(state.hands[0].pos);
            emitSparkler(state.shockwaveOrigin.x, state.shockwaveOrigin.y, state.shockwaveOrigin.z, 0, 8, 0, 70, 'gold');
            triggerTransfer(state.targetScene + 1, new THREE.Vector3(0, 1, 0));
            triggerFinaleBarrage();
          }
        }
        while (state.twoHandHistory.length > 0 && nowMs - state.twoHandHistory[0].t > 350) {
          state.twoHandHistory.shift();
        }

        if (state.handsCount === 1) {
          const g = state.hands[0].gesture;
          const labels = {
            OPEN: 'OPEN PALM · FIELD',
            PINCH: 'PINCH · CHARGE FIREWORK',
            FIST: 'FIST · IMPLODE CORE',
            POINT: 'POINT · SPARKLER WAND',
            PEACE: 'PEACE · 2027 SALUTE'
          };
          gestureLabel.textContent = labels[g] || 'TRACKING HAND';
        } else {
          gestureLabel.textContent = 'SHOW HAND TO CAMERA';
        }
      }
    }

    async function toggleHandTracking() {
      if (state.handTrackingActive) {
        stopHandTracking();
        return;
      }

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        showToast('Webcam access requires a modern browser on localhost or HTTPS.');
        return;
      }
      if (typeof window.Hands === 'undefined') {
        showToast('MediaPipe Hands failed to load from CDN. Check your internet connection.');
        return;
      }

      handBtnLabel.textContent = '⏳ Starting Camera...';
      handPip.classList.add('visible');
      gestureLabel.textContent = 'STARTING CAMERA...';
      try {
        webcamStream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' },
          audio: false
        });
        webcamVideo.srcObject = webcamStream;
        await webcamVideo.play();
        gestureLabel.textContent = 'LOADING HAND MODEL...';

        if (!mpHands) {
          mpHands = new window.Hands({
            locateFile: (file) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`
          });
          mpHands.setOptions({
            maxNumHands: 2,
            modelComplexity: 1,
            minDetectionConfidence: 0.62,
            minTrackingConfidence: 0.58
          });
          mpHands.onResults(onHandResults);
        }

        state.handTrackingActive = true;
        handLoopRunning = true;
        handDot.style.display = 'inline-block';
        handBtnLabel.textContent = 'Hand Tracking Live';
        handBtn.classList.add('active');
        showToast('Hand Tracking Active! Swipe to transfer, pinch & release for fireworks, or make a fist → open for a 2027 Supernova.');

        const pumpFrame = async () => {
          if (!handLoopRunning) return;
          if (!isProcessingHandFrame && webcamVideo.readyState >= 2) {
            isProcessingHandFrame = true;
            try {
              await mpHands.send({ image: webcamVideo });
            } catch (err) {
              console.warn('MediaPipe frame warning:', err);
            }
            isProcessingHandFrame = false;
          }
          requestAnimationFrame(pumpFrame);
        };
        requestAnimationFrame(pumpFrame);
      } catch (err) {
        console.error(err);
        handPip.classList.remove('visible');
        handBtnLabel.textContent = '✋ Enable Hand Tracking';
        const reason = err && err.name ? `${err.name}: ${err.message || ''}` : 'Camera permission denied or unavailable.';
        showToast(`Webcam error (${reason}). Check browser camera permission on localhost!`, 5500);
      }
    }

    function stopHandTracking() {
      handLoopRunning = false;
      state.handTrackingActive = false;
      state.handsCount = 0;
      state.hands[0].active = false;
      state.hands[1].active = false;
      state.targetScale = 1.0;
      if (webcamStream) {
        webcamStream.getTracks().forEach(t => t.stop());
        webcamStream = null;
      }
      webcamVideo.srcObject = null;
      handPip.classList.remove('visible');
      handDot.style.display = 'none';
      handBtnLabel.textContent = '✋ Enable Hand Tracking';
      handBtn.classList.remove('active');
    }

    handBtn.addEventListener('click', toggleHandTracking);
