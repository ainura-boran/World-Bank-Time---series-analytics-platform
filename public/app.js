let chart;

function showError(msg) {
  const box = document.getElementById("errorBox");
  box.textContent = msg;
}

function clearError() {
  const box = document.getElementById("errorBox");
  box.textContent = "";
}

async function fetchJSON(url) {
  const r = await fetch(url);
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || `Request failed: ${r.status}`);
  return data;
}

function renderChart(type, labels, values) {
  const ctx = document.getElementById("chart");
  if (chart) chart.destroy();

  chart = new Chart(ctx, {
  type,
  data: {
    labels,
    datasets: [{
      label: "Value",
      data: values,
      backgroundColor: "rgba(99, 102, 241, 0.6)",
      borderColor: "rgba(99, 102, 241, 1)",
      borderWidth: 1,
      barThickness: 20
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false
  }
});
}

function setMetrics(m) {
  document.getElementById("mAvg").textContent = m?.avg ?? "—";
  document.getElementById("mMin").textContent = m?.min ?? "—";
  document.getElementById("mMax").textContent = m?.max ?? "—";
  document.getElementById("mStd").textContent = m?.stdDev ?? "—";
}

document.getElementById("quickBtn").addEventListener("click", () => {
  document.getElementById("start").value = "2000-01-01";
  document.getElementById("end").value = "2022-01-01";
});

document.getElementById("controls").addEventListener("submit", async (e) => {
  e.preventDefault();
  clearError();

  const field = document.getElementById("field").value;
  const chartType = document.getElementById("chartType").value;
  const start = document.getElementById("start").value;
  const end = document.getElementById("end").value;

  if (!start || !end) {
    showError("Please select both Start date and End date.");
    return;
  }

  if (new Date(start) > new Date(end)) {
    showError("Start date must be earlier than End date.");
    return;
  }

  try {
    const qs = new URLSearchParams({ field, start_date: start, end_date: end });

    const series = await fetchJSON(`/api/measurements?${qs.toString()}`);

    const labels = series.data.map(x => new Date(x.timestamp).toISOString().slice(0, 10));
    const values = series.data.map(x => x[field]);

    renderChart(chartType, labels, values);

    const metrics = await fetchJSON(`/api/measurements/metrics?${qs.toString()}`);
    setMetrics(metrics);
  } catch (err) {
    showError(err.message);
    setMetrics(null);
    if (chart) chart.destroy();
  }
});