(() => {
  const search = document.getElementById("faq-query");
  const clearButton = document.getElementById("faq-clear");
  const count = document.getElementById("faq-count");
  const empty = document.getElementById("faq-empty");
  const resetButton = document.getElementById("faq-reset");
  const items = Array.from(document.querySelectorAll(".faq-item"));
  const filters = Array.from(document.querySelectorAll(".faq-filter[data-filter]"));
  let activeFilter = "all";

  function updateResults() {
    const terms = search.value.trim().toLocaleLowerCase().split(/\s+/).filter(Boolean);
    let visible = 0;

    for (const item of items) {
      const matchesCategory = activeFilter === "all" || item.dataset.category === activeFilter;
      const text = item.textContent.toLocaleLowerCase();
      const matchesSearch = terms.every((term) => text.includes(term));
      const shouldShow = matchesCategory && matchesSearch;
      item.hidden = !shouldShow;
      if (shouldShow) visible += 1;
    }

    count.textContent = visible === items.length
      ? `Showing all ${items.length} answers`
      : `Showing ${visible} of ${items.length} answers`;
    empty.hidden = visible !== 0;
    clearButton.hidden = search.value.length === 0;
  }

  function setFilter(button) {
    activeFilter = button.dataset.filter;
    for (const filter of filters) {
      const selected = filter === button;
      filter.classList.toggle("active", selected);
      filter.setAttribute("aria-pressed", String(selected));
    }
    updateResults();
  }

  search.addEventListener("input", updateResults);
  clearButton.addEventListener("click", () => {
    search.value = "";
    search.focus();
    updateResults();
  });
  for (const filter of filters) {
    filter.addEventListener("click", () => setFilter(filter));
  }
  resetButton.addEventListener("click", () => {
    search.value = "";
    setFilter(filters[0]);
    search.focus();
  });
})();
