"use strict";

(() => {
  const arena = document.querySelector("#arena");
  const canvas = document.querySelector("#game-canvas");
  const ctx = canvas.getContext("2d");
  const backdrop = document.createElement("canvas");
  const backdropContext = backdrop.getContext("2d");
  // 그림과 같은 손 모양을 변환 없는 좌표계에서 충돌 검사에 사용합니다.
  const hitContext = document.createElement("canvas").getContext("2d");
  hitContext.lineJoin = "round";

  const intro = document.querySelector("#intro");
  const result = document.querySelector("#result");
  const resultTitle = document.querySelector("#result-title");
  const resultNote = document.querySelector("#result-note");
  const recordLabel = document.querySelector("#new-best");
  const clock = document.querySelector("#clock");
  const bestClock = document.querySelector("#best");
  const finalClock = document.querySelector("#final-time");
  const finalBest = document.querySelector("#final-best");
  const compactIntro = matchMedia("(max-width: 700px) and (min-height: 461px)");
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");

  const BEST_KEY = "aeng.best.centiseconds.v1";
  const STEP_MS = 1000 / 120;
  const MAX_FRAME_GAP_MS = 1000;
  const MOSQUITO_SIZE = 0.53;
  const MOSQUITO_MARGIN = 31;
  const HAND_EXTENT = 76;
  const EDGE_POSITIONS = [0.07, 0.25, 0.5, 0.75, 0.93];

  let width = 1;
  let height = 1;
  let scale = 1;
  let frameId = 0;
  let round = null;
  let touch = null;
  let phase = "ready";
  let best = readBest();

  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const format = centiseconds => (centiseconds / 100).toFixed(2);

  function readBest() {
    try {
      const stored = Number(localStorage.getItem(BEST_KEY));
      return Number.isSafeInteger(stored) && stored >= 0 ? stored : 0;
    } catch {
      return 0;
    }
  }

  function updateBest(centiseconds) {
    best = Math.max(best, readBest());
    const newRecord = centiseconds > best;
    if (newRecord) {
      best = centiseconds;
      try {
        localStorage.setItem(BEST_KEY, String(best));
      } catch {
        // 저장을 막는 브라우저에서도 이번 페이지에서는 기록을 유지합니다.
      }
    }
    bestClock.textContent = format(best);
    return newRecord;
  }

  function setPhase(next) {
    phase = next;
    arena.dataset.state = next;
    intro.hidden = next !== "ready";
    result.hidden = next !== "finished";
  }

  function keepInside(point) {
    const marginX = Math.min(width / 2, MOSQUITO_MARGIN * scale);
    const marginY = Math.min(height / 2, MOSQUITO_MARGIN * scale);
    point.x = clamp(point.x, marginX, width - marginX);
    point.y = clamp(point.y, marginY, height - marginY);
  }

  function resize() {
    const nextWidth = canvas.clientWidth;
    const nextHeight = canvas.clientHeight;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    if (!nextWidth || !nextHeight) return;

    if (round) {
      const points = [round.player, round.target, ...round.hands];
      for (const point of points) {
        point.x *= nextWidth / width;
        point.y *= nextHeight / height;
      }
    }
    width = nextWidth;
    height = nextHeight;
    // 화면 면적에 맞춰 크기와 속도를 함께 조정합니다.
    scale = Math.sqrt(width * height) / 600;
    canvas.width = backdrop.width = Math.max(1, Math.round(width * ratio));
    canvas.height = backdrop.height = Math.max(1, Math.round(height * ratio));

    if (round) {
      keepInside(round.player);
      keepInside(round.target);
    }
    prepareBackdrop();
    draw(performance.now());
  }

  function prepareBackdrop() {
    backdropContext.setTransform(backdrop.width / width, 0, 0, backdrop.height / height, 0, 0);
    Art.drawBackground(backdropContext, width, height, phase === "ready");
  }

  function startRound() {
    if (phase === "playing" || document.hidden) return;

    const now = performance.now();
    const player = { x: width / 2, y: height / 2, angle: -0.38 };
    round = {
      start: now,
      simulated: now,
      player,
      target: { x: player.x, y: player.y },
      hands: [],
      nextSpawn: 0,
    };
    clock.textContent = format(0);
    touch = null;
    setPhase("playing");
    canvas.focus({ preventScroll: true });
    prepareBackdrop();
    draw(now);
    queueFrame();
  }

  function finishRound(reason) {
    if (phase !== "playing") return;

    const centiseconds = Math.floor((round.simulated - round.start) / 10);
    const caught = reason === "caught";
    const newRecord = caught && updateBest(centiseconds);
    clock.textContent = format(centiseconds);
    finalClock.textContent = format(centiseconds);
    finalBest.textContent = format(best);
    recordLabel.hidden = !newRecord;
    resultTitle.textContent = caught ? "잡혔어요!" : "게임이 중단됐어요";
    resultNote.hidden = caught;
    if (!caught) {
      resultNote.textContent = reason === "hidden"
        ? "게임 화면을 벗어나 이번 판의 기록이 저장되지 않았어요."
        : "화면이 오래 멈춰 이번 판의 기록이 저장되지 않았어요.";
    }

    const pointerId = touch?.id;
    touch = null;
    if (pointerId !== undefined && canvas.hasPointerCapture(pointerId)) {
      canvas.releasePointerCapture(pointerId);
    }
    setPhase("finished");
    if (frameId) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
    if (!document.hidden) resultTitle.focus({ preventScroll: true });
  }

  function spawnHand(elapsed) {
    const { player, hands } = round;
    const handSize = SETTINGS.hands.size * scale;
    const outside = HAND_EXTENT * handSize;
    const candidates = EDGE_POSITIONS.flatMap(fraction => [
      { x: width * fraction, y: -outside },
      { x: width + outside, y: height * fraction },
      { x: width * fraction, y: height + outside },
      { x: -outside, y: height * fraction },
    ]);
    const distanceFromPlayer = point => Math.hypot(point.x - player.x, point.y - player.y);
    const safe = candidates.filter(point => distanceFromPlayer(point) >= SETTINGS.hands.spawnDistance * scale);
    if (!safe.length) return;

    const open = safe.filter(point => hands.every(hand => Math.hypot(point.x - hand.x, point.y - hand.y) > 105 * handSize));
    const choices = open.length ? open : safe;
    const point = choices[Math.floor(Math.random() * choices.length)];
    hands.push({
      ...point,
      angle: Math.atan2(player.x - point.x, point.y - player.y),
      pace: 1 + (Math.random() * 2 - 1) * SETTINGS.hands.speedVariation,
    });
    round.nextSpawn = elapsed + SETTINGS.hands.spawnGap;
  }

  function movePlayer(seconds) {
    const { player, target } = round;
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const remaining = Math.hypot(dx, dy);
    if (remaining < 0.01) return;

    const progress = Math.min(1, SETTINGS.mosquito.speed * scale * seconds / remaining);
    player.x += dx * progress;
    player.y += dy * progress;

    const direction = Math.atan2(dy, dx);
    const turn = Math.atan2(Math.sin(direction - player.angle), Math.cos(direction - player.angle));
    player.angle += turn * Math.min(1, seconds * 20);
  }

  function hitsBody(hand, x, y, radius, handSize) {
    const dx = x - hand.x;
    const dy = y - hand.y;
    if (Math.hypot(dx, dy) > HAND_EXTENT * handSize + radius) return false;

    // 손 그림의 회전을 되돌린 뒤 몸통 원이 손의 안쪽이나 윤곽에 닿는지 확인합니다.
    const cos = Math.cos(hand.angle);
    const sin = Math.sin(hand.angle);
    const localX = (cos * dx + sin * dy) / handSize;
    const localY = (-sin * dx + cos * dy) / handSize;
    hitContext.lineWidth = Art.handOutline + 2 * radius / handSize;
    return hitContext.isPointInPath(Art.handShape, localX, localY)
      || hitContext.isPointInStroke(Art.handShape, localX, localY);
  }

  function tick(seconds, elapsed) {
    const { hands, player } = round;
    let handCount = 0;
    for (const [time, count] of SETTINGS.hands.countByTime) {
      if (elapsed < time) break;
      handCount = count;
    }
    if (hands.length < handCount && elapsed >= round.nextSpawn) spawnHand(elapsed);
    movePlayer(seconds);

    const handSize = SETTINGS.hands.size * scale;
    const handSpeed = SETTINGS.hands.initialSpeed + SETTINGS.hands.speedGain * elapsed;
    const radius = SETTINGS.mosquito.radius * scale;
    const headingX = Math.cos(player.angle) * scale;
    const headingY = Math.sin(player.angle) * scale;

    for (const hand of hands) {
      const dx = player.x - hand.x;
      const dy = player.y - hand.y;
      const remaining = Math.hypot(dx, dy);
      if (remaining > 0) {
        const distance = Math.min(SETTINGS.hands.maxSpeed, handSpeed * hand.pace) * scale * seconds;
        const progress = Math.min(1, distance / remaining);
        hand.x += dx * progress;
        hand.y += dy * progress;
        hand.angle = Math.atan2(dx, -dy);
      }

      if (hitsBody(hand, player.x + 6 * headingX, player.y + 6 * headingY, radius, handSize)
        || hitsBody(hand, player.x - 13 * headingX, player.y - 13 * headingY, radius * 0.68, handSize)) {
        finishRound("caught");
        return;
      }
    }
  }

  function advance(now) {
    if (now - round.simulated > MAX_FRAME_GAP_MS) {
      finishRound("stalled");
      return;
    }

    // 느린 프레임에서도 작은 단위로 이동하여 손바닥을 통과하는 일을 줄입니다.
    while (phase === "playing" && round.simulated < now) {
      const next = Math.min(now, round.simulated + STEP_MS);
      const seconds = (next - round.simulated) / 1000;
      round.simulated = next;
      tick(seconds, (next - round.start) / 1000);
    }
    if (phase === "playing") {
      const time = format(Math.floor((round.simulated - round.start) / 10));
      if (clock.textContent !== time) clock.textContent = time;
    }
  }

  function draw(now) {
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.drawImage(backdrop, 0, 0, width, height);

    if (phase === "ready") {
      Art.drawIntro(ctx, width, height, compactIntro.matches, reduceMotion.matches ? 0 : now / 1000);
      return;
    }

    const { player, hands } = round;
    for (const hand of hands) {
      Art.drawHand(ctx, hand.x, hand.y, hand.angle, SETTINGS.hands.size * scale);
    }
    const elapsed = (round.simulated - round.start) / 1000;
    Art.drawMosquito(ctx, player.x, player.y, player.angle, MOSQUITO_SIZE * scale, reduceMotion.matches ? 0 : Math.sin(elapsed * 60));
  }

  function queueFrame() {
    if (!frameId && !document.hidden && (phase === "playing" || (phase === "ready" && !reduceMotion.matches))) {
      frameId = requestAnimationFrame(frame);
    }
  }

  function frame() {
    frameId = 0;
    const now = performance.now();
    if (phase === "playing") {
      if (document.hidden) finishRound("hidden");
      else advance(now);
    }
    draw(now);
    queueFrame();
  }

  function canvasPoint(event, rect) {
    return {
      x: (event.clientX - rect.left) * width / rect.width,
      y: (event.clientY - rect.top) * height / rect.height,
    };
  }

  function aim(event, offset = 0, rect = canvas.getBoundingClientRect()) {
    const point = canvasPoint(event, rect);
    point.y += offset;
    keepInside(point);
    round.target = point;
  }

  function beginTouch(event) {
    if (phase !== "playing" || event.pointerType === "mouse" || touch || event.button !== 0) return;

    const rect = canvas.getBoundingClientRect();
    const finger = canvasPoint(event, rect);
    const offset = Math.min(SETTINGS.mosquito.touchOffset, height / 4);
    touch = {
      id: event.pointerId,
      // 위쪽 가장자리에서 시작한 드래그만 손가락 아래에 모기를 둡니다.
      offset: finger.y < MOSQUITO_MARGIN * scale + offset ? offset : -offset,
    };
    canvas.setPointerCapture(event.pointerId);
    aim(event, touch.offset, rect);
  }

  function endTouch(event) {
    if (event.pointerId === touch?.id) touch = null;
  }

  function interrupt() {
    if (phase !== "playing") return;
    finishRound("hidden");
    draw(performance.now());
  }

  document.querySelector("#start").addEventListener("click", startRound);
  document.querySelector("#restart").addEventListener("click", startRound);
  canvas.addEventListener("pointerdown", beginTouch);
  canvas.addEventListener("lostpointercapture", endTouch);
  window.addEventListener("pointerup", endTouch);
  window.addEventListener("pointercancel", endTouch);
  window.addEventListener("pointermove", event => {
    if (phase !== "playing") return;
    if (event.pointerType === "mouse" && !touch) aim(event);
    if (event.pointerId === touch?.id) aim(event, touch.offset);
  }, { passive: true });

  window.addEventListener("pagehide", interrupt);
  window.addEventListener("blur", interrupt);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) interrupt();
    else queueFrame();
  });
  window.addEventListener("storage", event => {
    if (event.key !== BEST_KEY) return;
    best = Math.max(best, readBest());
    bestClock.textContent = format(best);
    finalBest.textContent = format(best);
  });

  new ResizeObserver(resize).observe(canvas);
  window.addEventListener("resize", resize);
  compactIntro.addEventListener("change", resize);
  reduceMotion.addEventListener("change", () => {
    draw(performance.now());
    queueFrame();
  });

  const logo = document.querySelector("#brand-icon").getContext("2d");
  Art.drawMosquito(logo, 37, 40, -0.43, 0.62, 0);
  bestClock.textContent = format(best);
  resize();
  queueFrame();
})();