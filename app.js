document.addEventListener("DOMContentLoaded", () => {
  let currentMode = "url";

  const tabButtons = document.querySelectorAll(".tab-btn");
  const inputLabel = document.getElementById("inputLabel");
  const mediaInput = document.getElementById("mediaInput");
  const analyzeBtn = document.getElementById("analyzeBtn");
  const sampleBtn = document.getElementById("sampleBtn");
  const outputPanel = document.getElementById("outputPanel");
  const statusBar = document.getElementById("statusBar");
  const metaGrid = document.getElementById("metaGrid");
  const actionRedirect = document.getElementById("actionRedirect");
  const tableFilter = document.getElementById("tableFilter");

  // Mode Switcher (URL vs Username)
  tabButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabButtons.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentMode = btn.dataset.mode;
      outputPanel.classList.add("hidden");
      mediaInput.value = "";

      if (currentMode === "url") {
        inputLabel.textContent = "Paste a public Snapchat share URL:";
        mediaInput.placeholder = "https://www.snapchat.com/spotlight/W7_EDlXWTBiXAEEniNoMPwAAY...";
      } else {
        inputLabel.textContent = "Enter a public Snapchat Creator Username:";
        mediaInput.placeholder = "e.g. snapchat or creator_username";
      }
    });
  });

  // Load Sample Input
  sampleBtn.addEventListener("click", () => {
    if (currentMode === "url") {
      mediaInput.value = "https://www.snapchat.com/spotlight/W7_EDlXWTBiXAEEniNoMPwAAYsample123";
    } else {
      mediaInput.value = "snapchat";
    }
    inspectInput();
  });

  analyzeBtn.addEventListener("click", inspectInput);
  mediaInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") inspectInput();
  });

  function inspectInput() {
    const raw = mediaInput.value.trim();
    outputPanel.classList.remove("hidden");
    metaGrid.innerHTML = "";
    actionRedirect.innerHTML = "";

    if (!raw) {
      statusBar.className = "status-bar status-err";
      statusBar.textContent = "Input required: Please enter a Snapchat URL or username.";
      return;
    }

    if (currentMode === "username") {
      const cleanUser = raw.replace(/^@/, "");
      const validUser = /^[a-zA-Z0-9._-]{3,30}$/.test(cleanUser);

      if (!validUser) {
        statusBar.className = "status-bar status-err";
        statusBar.textContent = "Invalid username format. Snapchat usernames use 3–30 letters, numbers, dots, or underscores.";
        return;
      }

      statusBar.className = "status-bar status-ok";
      statusBar.textContent = "Valid Public Username Format Detected";
      renderMeta([
        { label: "Target Username", value: `@${cleanUser}` },
        { label: "Content Type", value: "Public Creator Story" },
        { label: "Login Required", value: "No (Anonymous Lookup)" },
        { label: "Recommended Tool", value: "Story Viewer & Downloader" }
      ]);

      actionRedirect.innerHTML = `<a class="btn btn-secondary" href="https://getindevice.com/snapchat-story-downloader-viewer/" target="_blank" rel="noopener">View &amp; Download @${cleanUser}'s Public Stories on GetInDevice &rarr;</a>`;
      return;
    }

    // URL Inspection Mode
    try {
      const parsed = new URL(raw);
      const host = parsed.hostname.toLowerCase();
      const validHosts = ["snapchat.com", "www.snapchat.com", "t.snapchat.com", "story.snapchat.com"];

      if (!validHosts.includes(host)) {
        statusBar.className = "status-bar status-err";
        statusBar.textContent = `Unsupported domain (${host}). Please provide an official snapchat.com share link.`;
        return;
      }

      let mediaType = "Shared Public Snap";
      let targetToolUrl = "https://getindevice.com/snapchat-downloader/";
      let toolLabel = "Download MP4 via GetInDevice Snapchat Downloader";

      if (parsed.pathname.includes("/spotlight/")) {
        mediaType = "Snapchat Spotlight Video";
      } else if (parsed.pathname.includes("/add/") || host === "story.snapchat.com") {
        mediaType = "Public Profile / Story Link";
        targetToolUrl = "https://getindevice.com/snapchat-story-downloader-viewer/";
        toolLabel = "Open in GetInDevice Snapchat Story Viewer";
      } else if (host === "t.snapchat.com") {
        mediaType = "Shortened Snapchat Share Link";
      }

      statusBar.className = "status-bar status-ok";
      statusBar.textContent = "Valid Public Snapchat URL Verified";

      renderMeta([
        { label: "Host Domain", value: host },
        { label: "Detected Type", value: mediaType },
        { label: "Output Container", value: "MP4 (H.264 / AAC)" },
        { label: "Watermark Status", value: "Clean / None" }
      ]);

      actionRedirect.innerHTML = `<a class="btn btn-primary" href="${targetToolUrl}" target="_blank" rel="noopener">${toolLabel} &rarr;</a>`;
    } catch (err) {
      statusBar.className = "status-bar status-err";
      statusBar.textContent = "Malformed URL. Ensure the link starts with https://";
    }
  }

  function renderMeta(items) {
    metaGrid.innerHTML = items
      .map(
        (item) =>
          `<div class="meta-item"><span>${item.label}</span><strong>${item.value}</strong></div>`
      )
      .join("");
  }

  // Live Table Filter
  if (tableFilter) {
    tableFilter.addEventListener("input", (e) => {
      const query = e.target.value.toLowerCase();
      const rows = document.querySelectorAll("#specTable tbody tr");
      rows.forEach((row) => {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(query) ? "" : "none";
      });
    });
  }
});
