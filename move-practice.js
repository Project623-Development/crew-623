(() => {
  "use strict";
  const $ = id => document.getElementById(id);
  const demo = $("demoDialog"), camera = $("practiceDialog");
  const start = $("practiceStart"), stop = $("practiceStop"), live = $("practiceLive");
  const view = $("practicePreview"), download = $("practiceDownload"), discard = $("practiceDiscard");
  const status = $("practiceStatus"), indicator = $("practiceIndicator");
  let stream, recorder, clipUrl, timer, moveId, take = 0, pendingCamera = false;
  function release() {
    clearTimeout(timer);
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = undefined;
    live.srcObject = null;
    live.hidden = true;
    indicator.hidden = true;
    stop.hidden = true;
  }
  function clearClip() {
    view.removeAttribute("src");
    view.load();
    if (clipUrl) URL.revokeObjectURL(clipUrl);
    clipUrl = undefined;
    download.removeAttribute("href");
    download.hidden = view.hidden = discard.hidden = true;
  }
  function closePractice() {
    ++take;
    pendingCamera = false;
    if (recorder && recorder.state !== "inactive") recorder.stop();
    recorder = undefined;
    release();
    clearClip();
  }
  function openPractice(move) {
    closePractice();
    moveId = move.id;
    $("practiceTitle").textContent = "Record yourself: " + move.name;
    status.textContent = "";
    start.textContent = "Start recording";
    start.disabled = false;
    camera.showModal();
  }
  function watch(move) {
    $("demoTitle").textContent = "Watch demo: " + move.name;
    const link = $("demoLink"), tutorial = move.tutorial;
    let url;
    try {
      const parsed = new URL(tutorial?.url);
      if (parsed.protocol === "https:" && !parsed.username && !parsed.password && tutorial.publisher) url = parsed.href;
    } catch { /* A missing or malformed tutorial is not a playable demo. */ }
    link.hidden = !url;
    if (url) {
      link.href = url;
      link.textContent = "Open demo video on " + tutorial.publisher;
    } else link.removeAttribute("href");
    $("demoStatus").textContent = url ? "Opens the publisher’s demonstration in another tab." : "No verified demo is available for this move yet.";
    demo.showModal();
  }
  function stopRecording() {
    clearTimeout(timer);
    if (recorder && recorder.state !== "inactive") {
      indicator.hidden = true;
      stop.hidden = true;
      recorder.stop();
      status.textContent = "Preparing your preview…";
    }
  }
  start.onclick = async () => {
    if (document.hidden || !camera.open || start.disabled) return;
    clearClip();
    if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
      status.textContent = "Recording isn’t available in this browser. Try opening CREW in Safari or another browser that supports camera recording.";
      return;
    }
    const request = ++take;
    pendingCamera = true;
    start.disabled = true;
    status.textContent = "Waiting for camera permission…";
    try {
      const obtained = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false
      });
      if (request !== take || !camera.open || document.hidden) {
        obtained.getTracks().forEach(track => track.stop());
        if (request === take) cancelPendingCamera();
        return;
      }
      pendingCamera = false;
      stream = obtained;
      live.hidden = false;
      live.srcObject = stream;
      const selectedMime = ["video/mp4", "video/webm"].find(m => MediaRecorder.isTypeSupported?.(m));
      const recording = selectedMime ? new MediaRecorder(stream, { mimeType: selectedMime }) : new MediaRecorder(stream);
      recorder = recording;
      const chunks = [];
      recording.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      recording.onstop = () => {
        if (request !== take) return;
        release();
        recorder = undefined;
        start.disabled = false;
        if (!chunks.length) {
          status.textContent = "No video was captured. Try recording again.";
          return;
        }
        const type = recording.mimeType || chunks[0].type;
        const blob = new Blob(chunks, { type });
        clipUrl = URL.createObjectURL(blob);
        view.src = clipUrl;
        view.hidden = download.hidden = discard.hidden = false;
        download.href = clipUrl;
        download.download = "crew-623-" + moveId.replace(/[^a-z0-9-]/gi, "-") + (type.includes("mp4") ? ".mp4" : type.includes("webm") ? ".webm" : "");
        start.textContent = "Record again";
        status.textContent = "Preview your take. Download it before closing if you want to keep it. Nothing was uploaded.";
      };
      recording.onerror = () => {
        if (request !== take) return;
        ++take;
        if (recording.state !== "inactive") recording.stop();
        release();
        recorder = undefined;
        start.disabled = false;
        status.textContent = "The recording stopped unexpectedly. Try again.";
      };
      recording.start();
      status.textContent = "Recording a silent practice clip.";
      indicator.hidden = stop.hidden = false;
      timer = setTimeout(stopRecording, 60_000);
    } catch {
      if (request !== take) return;
      pendingCamera = false;
      release();
      recorder = undefined;
      start.disabled = false;
      status.textContent = "Camera unavailable. Check this browser’s camera permission and try again.";
    }
  };
  stop.onclick = stopRecording;
  discard.onclick = () => {
    clearClip();
    status.textContent = "Recording discarded.";
    start.textContent = "Start recording";
  };
  camera.addEventListener("close", closePractice);
  function cancelPendingCamera() {
    ++take;
    pendingCamera = false;
    start.disabled = false;
    status.textContent = "Camera request canceled. Tap Start recording again when you’re ready.";
  }
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) return;
    if (pendingCamera) cancelPendingCamera();
    else if (recorder?.state === "recording") stopRecording();
  });
  window.addEventListener("pagehide", closePractice);
  window.crewMoveActions = move => {
    const row = document.createElement("div");
    row.className = "move-actions";
    const watchBtn = document.createElement("button"), recordBtn = document.createElement("button");
    watchBtn.type = recordBtn.type = "button";
    watchBtn.textContent = "Watch Demo";
    recordBtn.textContent = "Record Yourself";
    watchBtn.setAttribute("aria-label", "Watch demo: " + move.name);
    recordBtn.setAttribute("aria-label", "Record yourself: " + move.name);
    watchBtn.onclick = () => watch(move);
    recordBtn.onclick = () => openPractice(move);
    row.append(watchBtn, recordBtn);
    return row;
  };
})();
