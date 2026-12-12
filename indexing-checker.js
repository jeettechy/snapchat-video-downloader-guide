(() => {
  const baseUrl = new URL(".", window.location.href);
  const sitemapUrl = new URL("sitemap.xml", baseUrl);
  const robotsUrl = new URL("/robots.txt", window.location.origin);
  const runButton = document.getElementById("run-check");
  const copySitemapButton = document.getElementById("copy-sitemap");
  const copyPagesButton = document.getElementById("copy-pages");
  const progressFill = document.getElementById("progress-fill");
  const summaryDot = document.getElementById("summary-dot");
  const summaryText = document.getElementById("summary-text");
  const checkList = document.getElementById("check-list");
  const copyStatus = document.getElementById("copy-status");
  let publishedUrls = [];

  const checkRows = ["robots", "sitemap", "pages"].map((name) =>
    checkList.querySelector(`[data-check="${name}"]`)
  );

  function setCheck(name, status, message) {
    const row = checkList.querySelector(`[data-check="${name}"]`);
    row.dataset.status = status;
    row.querySelector(".check-state").textContent = message;
  }

  function setSummary(status, message) {
    summaryDot.className = `summary-dot ${status}`;
    summaryText.textContent = message;
  }

  async function fetchResponse(url) {
    const response = await fetch(url, {
      cache: "no-store",
      credentials: "same-origin",
      headers: { Accept: "text/html,application/xml,text/plain,*/*" }
    });
    if (!response.ok) {
      throw new Error(`Request returned HTTP ${response.status}`);
    }
    return response;
  }

  function parseSitemap(xmlText) {
    const document = new DOMParser().parseFromString(xmlText, "application/xml");
    if (document.querySelector("parsererror")) {
      throw new Error("The sitemap response is not valid XML.");
    }
    const root = document.documentElement;
    if (root.localName !== "urlset") {
      throw new Error("Expected a standard XML sitemap urlset.");
    }

    const locs = Array.from(document.getElementsByTagNameNS("*", "loc"))
      .map((node) => node.textContent.trim())
      .filter(Boolean);

    if (locs.length === 0) {
      throw new Error("The sitemap contains no page URLs.");
    }

    const uniqueUrls = [...new Set(locs)];
    for (const value of uniqueUrls) {
      const url = new URL(value);
      if (url.origin !== window.location.origin || !url.pathname.startsWith(baseUrl.pathname)) {
        throw new Error(`Sitemap URL is outside this site: ${value}`);
      }
    }
    return uniqueUrls;
  }

  function inspectPage(html, pageUrl) {
    const document = new DOMParser().parseFromString(html, "text/html");
    const canonicalTag = document.querySelector('link[rel="canonical"]');
    const robotsTag = document.querySelector('meta[name="robots"]');
    const title = document.querySelector("title")?.textContent.trim();
    const description = document.querySelector('meta[name="description"]')?.content.trim();
    const canonical = canonicalTag ? new URL(canonicalTag.href, pageUrl).href : "";
    const robots = robotsTag?.content.toLowerCase() || "";

    if (!title) return `${pageUrl.pathname}: missing title`;
    if (!description) return `${pageUrl.pathname}: missing description`;
    if (!canonical || canonical !== pageUrl.href) return `${pageUrl.pathname}: canonical does not match URL`;
    if (/(^|,)\s*noindex(\s|,|$)/.test(robots)) return `${pageUrl.pathname}: marked noindex`;
    return null;
  }

  async function checkRobots() {
    const response = await fetchResponse(robotsUrl);
    const text = await response.text();
    if (!text.trim()) throw new Error("The host-level robots.txt is empty.");
    return `Available at ${robotsUrl.pathname}. Review its rules for this site path.`;
  }

  async function checkSitemap() {
    const response = await fetchResponse(sitemapUrl);
    const urls = parseSitemap(await response.text());
    publishedUrls = urls;
    return `${urls.length} unique page URLs found.`;
  }

  async function checkPages() {
    if (publishedUrls.length === 0) {
      throw new Error("No page URLs were loaded. Fix the sitemap check first.");
    }

    const results = await Promise.all(publishedUrls.map(async (value) => {
      const url = new URL(value);
      try {
        const response = await fetchResponse(url);
        const issue = inspectPage(await response.text(), url);
        return issue ? { ok: false, issue } : { ok: true };
      } catch (error) {
        return { ok: false, issue: `${url.pathname}: ${error.message}` };
      }
    }));

    const issues = results.filter((result) => !result.ok).map((result) => result.issue);
    if (issues.length) throw new Error(issues.slice(0, 3).join("; "));
    return `${results.length} pages responded with matching canonicals and indexable metadata.`;
  }

  async function runCheck() {
    runButton.disabled = true;
    publishedUrls = [];
    checkList.setAttribute("aria-busy", "true");
    progressFill.style.width = "0";
    setSummary("running", "Checking published site…");
    checkRows.forEach((row) => {
      delete row.dataset.status;
      row.querySelector(".check-state").textContent = "Waiting";
    });

    const checks = [
      ["robots", checkRobots],
      ["sitemap", checkSitemap],
      ["pages", checkPages]
    ];
    let passed = 0;
    let warnings = 0;

    for (let index = 0; index < checks.length; index += 1) {
      const [name, check] = checks[index];
      setCheck(name, "running", "Checking…");
      try {
        const message = await check();
        setCheck(name, "pass", message);
        passed += 1;
      } catch (error) {
        const isRobots = name === "robots";
        setCheck(name, isRobots ? "warn" : "fail", error.message);
        if (isRobots) warnings += 1;
      }
      progressFill.style.width = `${Math.round(((index + 1) / checks.length) * 100)}%`;
    }

    const failures = checks.length - passed - warnings;
    const status = failures ? "error" : warnings ? "warning" : "success";
    const statusText = failures
      ? `${passed} of ${checks.length} checks passed`
      : warnings
        ? `${passed} passed · ${warnings} needs review`
        : `All ${checks.length} checks passed`;
    setSummary(status, statusText);
    checkList.setAttribute("aria-busy", "false");
    runButton.disabled = false;
  }

  async function copyText(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      copyStatus.textContent = `${label} copied to clipboard.`;
    } catch (error) {
      copyStatus.textContent = `Clipboard access was unavailable. Copy this manually: ${text}`;
    }
  }

  runButton.addEventListener("click", runCheck);
  copySitemapButton.addEventListener("click", () => copyText(sitemapUrl.href, "Sitemap URL"));
  copyPagesButton.addEventListener("click", async () => {
    if (publishedUrls.length === 0) {
      copyStatus.textContent = "Run the site check first to load page URLs from the sitemap.";
      return;
    }
    await copyText(publishedUrls.join("\n"), "Page URLs");
  });
})();
