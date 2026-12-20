const stages = [
  {
    key: "received",
    label: "Заявка получена",
    title: "Заявка принята в работу",
    description: "Дальше проверим список и начнём искать товары у поставщиков. От вас пока ничего не требуется.",
    icon: "clock",
  },
  {
    key: "matching",
    label: "Подбор товаров",
    title: "Подбираем товары",
    description: "Уточняем наличие и цену последней позиции. Когда предложение будет готово, попросим проверить его. Пока от вас ничего не требуется.",
    icon: "clock",
  },
  {
    key: "offer",
    label: "Предложение готово",
    title: "Проверьте предложение",
    description: "Предлагаем согласовать 9 подобранных позиций. Десятая пока в подборе и в предложение не входит.",
    icon: "list",
  },
  {
    key: "invoice",
    label: "Счёт выставлен",
    title: "Счёт можно скачать",
    description: "Счёт выставлен на 9 согласованных позиций. Документ учебный и не предназначен для оплаты.",
    icon: "file",
  },
];

const icons = {
  package: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z"/><path d="m4 7.5 8 4.5 8-4.5M12 12v9M8 5.25l8 4.5"/>',
  layout: '<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9h17m-11 0v10.5"/>',
  list: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8m-8 3h8m-8 3h5"/>',
  file: '<path d="M7 3.5h7l4 4v13H7a1 1 0 0 1-1-1v-15a1 1 0 0 1 1-1Z"/><path d="M14 3.5v4h4m-9 5h6m-6 3.5h6"/>',
  building: '<path d="M4 20h16M6 20V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15m-8 0v-4h4v4M9 8h1m4 0h1m-6 4h1m4 0h1"/>',
  "arrow-right": '<path d="M4.5 12h14m-5-5 5 5-5 5"/>',
  "chevron-down": '<path d="m7 10 5 5 5-5"/>',
  check: '<path d="m6 12 4 4 8-8"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  download: '<path d="M12 4v11m-4-4 4 4 4-4m-11 5v4h14v-4"/>',
};

function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}

const get = (id) => document.getElementById(id);
const setText = (id, value) => { get(id).textContent = value; };

const money = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const rubles = (kopecks) => money.format(kopecks / 100);
const lineTotal = (item) => item.quantity * item.unitPriceKopecks;

let order;
let stage;
let filter = "all";

function stageFromUrl() {
  const key = new URL(location.href).searchParams.get("stage");
  return stages.find((item) => item.key === key) ?? stages[1];
}

function setStage(key) {
  const url = new URL(location.href);
  url.searchParams.set("stage", key);
  history.pushState(null, "", url);
  renderStage();
}

function documentUrl() {
  return new URL(`./${order.invoice.filename}`, import.meta.url);
}

function addButton(container, label, iconName, action) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "button";
  button.textContent = label;
  button.insertAdjacentHTML("beforeend", icon(iconName));
  button.addEventListener("click", action);
  container.append(button);
  return button;
}

function downloadLink(primary = true) {
  const link = document.createElement("a");
  link.className = primary ? "button" : "text-link";
  link.href = documentUrl();
  link.download = order.invoice.filename;
  link.innerHTML = icon("download");
  link.append("Скачать счёт PDF");
  return link;
}

function renderTimeline(activeIndex) {
  const timeline = get("timeline");
  timeline.replaceChildren();
  stages.forEach((item, index) => {
    const step = document.createElement("li");
    step.className = "timeline-step";
    const marker = document.createElement("span");
    marker.className = "step-marker";
    marker.setAttribute("aria-hidden", "true");
    if (index < activeIndex) {
      step.classList.add("is-done");
      marker.innerHTML = icon("check");
      const completed = document.createElement("span");
      completed.className = "visually-hidden";
      completed.textContent = "Пройден: ";
      step.append(completed);
    } else {
      marker.textContent = index + 1;
    }
    if (index === activeIndex) step.setAttribute("aria-current", "step");

    const label = document.createElement("span");
    label.className = "step-label";
    label.textContent = item.label;
    step.append(marker, label);
    timeline.append(step);
  });
}

function renderStatus(activeIndex) {
  renderTimeline(activeIndex);
  setText("stage-indicator", `Этап ${activeIndex + 1} из ${stages.length}`);
  get("next-icon").innerHTML = icon(stage.icon);
  setText("stage-title", stage.title);
  setText("stage-description", stage.description);
  setText("status-announcement", stage.label);
  get("stage-title").parentElement.querySelector(".stage-action")?.remove();
  if (stage.key !== "offer" && stage.key !== "invoice") return;

  const action = document.createElement("div");
  action.className = "stage-action";
  if (stage.key === "offer") {
    addButton(action, "Согласовать 9 позиций", "arrow-right", () => {
      setStage("invoice");
      document.querySelector(".stage-action .button").focus();
    });
  } else {
    action.append(downloadLink());
  }
  get("stage-title").parentElement.append(action);
}

function isMatched(item) {
  return stage.key !== "received" && item.status === "matched";
}

function renderSummary(matchedItems) {
  const total = matchedItems.reduce((sum, item) => sum + lineTotal(item), 0);
  const count = matchedItems.length;
  const fullCount = order.items.length;
  const isInvoice = stage.key === "invoice";
  const amount = count ? rubles(total) : "Пока нет оценки";
  get("summary-amount").classList.toggle("awaiting", !count);
  setText("summary-heading", isInvoice ? "К оплате по счёту" : "Стоимость заявки");
  setText("summary-amount", amount);
  setText("amount-label", count ? (isInvoice ? "За 9 согласованных позиций" : "По подобранным позициям") : "Рассчитаем после подбора");
  setText("matched-count", `Подобрано ${count}`);
  setText("total-count", `из ${fullCount} позиций`);
  const progress = get("match-progress");
  progress.setAttribute("aria-valuemax", fullCount);
  progress.setAttribute("aria-valuenow", count);
  get("match-fill").style.width = `${100 * count / fullCount}%`;
  setText("summary-note", isInvoice
    ? "Одна позиция остаётся в подборе и в счёт не включена."
    : count ? "Одна позиция в подборе. Итог может измениться." : "Цены и сроки появятся вместе с предложениями.");
  setText("table-total-label", isInvoice ? "Сумма по счёту" : "Итого по оценённым позициям");
  setText("table-total-note", count ? `Оценено ${count} из ${fullCount} позиций` : "Оценённых позиций пока нет");
  setText("table-total-amount", count ? amount : "—");
}

function renderRows() {
  const rows = get("position-rows");
  const template = get("row-template");
  const visibleItems = filter === "all" ? order.items : order.items.filter((item) => !isMatched(item));
  rows.replaceChildren();

  for (const item of visibleItems) {
    const matched = isMatched(item);
    const row = template.content.firstElementChild.cloneNode(true);
    row.classList.toggle("pending-row", !matched && stage.key !== "received");

    row.querySelector(".row-index").textContent = item.id;
    row.querySelector(".client-cell strong").textContent = item.clientName;
    const supplier = row.querySelector(".supplier-name");
    supplier.textContent = matched ? item.supplierName : stage.key === "received" ? "Ожидает обработки" : "Ожидает подбора";
    const sku = row.querySelector(".sku");
    sku.textContent = matched ? item.supplierSku : "";
    sku.hidden = !matched || !item.supplierSku;
    row.querySelector(".quantity-cell .value").textContent = `${item.quantity} ${item.unit}`;
    row.querySelector(".price-cell .value").textContent = matched ? rubles(item.unitPriceKopecks) : "—";
    row.querySelector(".total-cell .value").textContent = matched ? rubles(lineTotal(item)) : "—";

    const shipping = row.querySelector(".shipping-cell .value");
    if (matched && item.shippingEta?.includes(" после оплаты")) {
      const [leadTime] = item.shippingEta.split(" после оплаты");
      const detail = document.createElement("small");
      detail.className = "shipping-detail";
      detail.textContent = "после оплаты";
      shipping.append(leadTime.replace("-", "–"), detail);
    } else {
      shipping.textContent = (matched && item.shippingEta) || "Уточняется";
    }
    rows.append(row);
  }
  document.querySelectorAll(".filter").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.filter === filter));
  });
}

function renderPayer() {
  document.querySelectorAll("[data-payer]").forEach((element) => { element.textContent = order.payer.name; });
  const details = get("payer-details");
  const fields = [
    ["Организация", order.payer.name],
    ["ИНН", order.payer.inn],
    ["КПП", order.payer.kpp],
    ["Адрес", order.payer.address],
    ["Электронная почта", order.payer.email],
  ];
  for (const [label, value] of fields) {
    const term = document.createElement("dt");
    term.textContent = label;
    const description = document.createElement("dd");
    description.textContent = value;
    details.append(term, description);
  }
}

function renderInvoice() {
  const content = get("invoice-content");
  content.replaceChildren();
  const note = document.createElement("p");
  note.className = "invoice-note";
  if (stage.key !== "invoice") {
    note.textContent = stage.key === "offer"
      ? "Счёт появится, когда вы согласуете состав предложения."
      : "Счёт появится после подбора и согласования товаров.";
    content.append(note);
    return;
  }
  const meta = document.createElement("div");
  meta.className = "invoice-meta";
  const number = document.createElement("strong");
  number.textContent = `№ ${order.invoice.number}`;
  meta.append(number);
  if (order.paymentStatus === "unpaid") {
    const payment = document.createElement("span");
    payment.className = "payment-status";
    payment.textContent = "Ожидает оплаты";
    meta.append(payment);
  }
  note.textContent = "Учебный счёт. Не предназначен для оплаты.";
  content.append(meta, note, downloadLink(false));
}

function renderStage() {
  stage = stageFromUrl();
  filter = "all";
  get("demo-stage").value = stage.key;
  const matchedItems = order.items.filter(isMatched);
  setText("pending-count", order.items.length - matchedItems.length);
  setText("pending-filter-label", stage.key === "received" ? "Ожидают" : "В подборе");
  renderStatus(stages.indexOf(stage));
  renderSummary(matchedItems);
  renderRows();
  renderInvoice();
}

function markSection() {
  const hash = location.hash || "#overview";
  document.querySelectorAll(".nav a").forEach((link) => {
    if (link.hash === hash) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

async function start() {
  const response = await fetch(new URL("./order.json", import.meta.url));
  if (!response.ok) throw new Error(`Заявка: HTTP ${response.status}`);
  order = await response.json();

  document.querySelectorAll("[data-icon]").forEach((element) => { element.innerHTML = icon(element.dataset.icon); });
  setText("order-number", order.number);
  document.title = `Заявка № ${order.number} · Кабинет покупателя`;
  setText("position-count", order.items.length);
  setText("all-count", order.items.length);
  renderPayer();
  renderStage();
  markSection();
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();

  get("demo-stage").addEventListener("change", (event) => setStage(event.target.value));
  addEventListener("popstate", () => {
    if (stage !== stageFromUrl()) renderStage();
    markSection();
  });
  document.querySelectorAll(".filter").forEach((button) => {
    button.addEventListener("click", () => {
      filter = button.dataset.filter;
      renderRows();
    });
  });
}

start().catch((error) => {
  console.error(error);
  const message = document.createElement("p");
  message.className = "error-message";
  message.setAttribute("role", "alert");
  message.textContent = "Не удалось загрузить заявку. Обновите страницу, чтобы повторить.";
  document.querySelector(".content").replaceChildren(message);
});
