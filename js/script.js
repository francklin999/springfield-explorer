"use strict";

const API_BASE = "https://thesimpsonsapi.com/api";
const CDN_BASE = "https://cdn.thesimpsonsapi.com/500";
const VALID_SECTIONS = ["personagens", "episodios", "locais"];

const sectionConfig = {
  personagens: { endpoint: "characters", eyebrow: "QUEM É QUEM", title: "Personagens", description: "Conheça os moradores que dão vida a Springfield.", countLabel: "personagens" },
  episodios: { endpoint: "episodes", eyebrow: "GUIA DE EPISÓDIOS", title: "Episódios", description: "Relembre histórias de todas as temporadas da série.", countLabel: "episódios" },
  locais: { endpoint: "locations", eyebrow: "PELAS RUAS", title: "Locais", description: "Visite casas, empresas e pontos históricos de Springfield.", countLabel: "locais" },
};

const elements = {
  views: document.querySelectorAll(".view"), home: document.querySelector("#home-view"), catalog: document.querySelector("#catalog-view"), favorites: document.querySelector("#favorites-view"),
  nav: document.querySelector("#main-nav"), menu: document.querySelector("#menu-button"), catalogEyebrow: document.querySelector("#catalog-eyebrow"), catalogTitle: document.querySelector("#catalog-title"), catalogDescription: document.querySelector("#catalog-description"),
  grid: document.querySelector("#catalog-grid"), search: document.querySelector("#search-input"), summary: document.querySelector("#result-summary"), empty: document.querySelector("#empty-state"), pagination: document.querySelector("#pagination"), previous: document.querySelector("#previous-page"), next: document.querySelector("#next-page"), pageIndicator: document.querySelector("#page-indicator"),
  favoritesGrid: document.querySelector("#favorites-grid"), favoritesEmpty: document.querySelector("#favorites-empty"), favoriteCount: document.querySelector("#favorite-count"), dialog: document.querySelector("#detail-dialog"), detail: document.querySelector("#detail-content"), toast: document.querySelector("#toast"),
};

const state = {
  section: "inicio", page: 1, payload: null, controller: null, cache: new Map(),
  favorites: JSON.parse(localStorage.getItem("springfield-favorites") || "[]"),
};

const create = (tag, className, text) => { const node = document.createElement(tag); if (className) node.className = className; if (text !== undefined) node.textContent = text; return node; };
const imageUrl = (path) => path ? `${CDN_BASE}${path.startsWith("/") ? path : `/${path}`}` : "";
const favoriteKey = (type, id) => `${type}:${id}`;
const isFavorite = (type, id) => state.favorites.some((item) => item.key === favoriteKey(type, id));
const formatDate = (date) => date ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date)) : "Não informada";

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("visible");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => elements.toast.classList.remove("visible"), 2200);
}

function saveFavorites() {
  localStorage.setItem("springfield-favorites", JSON.stringify(state.favorites));
  elements.favoriteCount.textContent = state.favorites.length;
}

function toggleFavorite(type, item, button) {
  const key = favoriteKey(type, item.id);
  const index = state.favorites.findIndex((favorite) => favorite.key === key);
  if (index >= 0) { state.favorites.splice(index, 1); showToast("Removido dos favoritos"); }
  else { state.favorites.push({ key, type, item }); showToast("Adicionado aos favoritos"); }
  saveFavorites();
  if (button) { button.classList.toggle("active", index < 0); button.textContent = index < 0 ? "♥" : "♡"; button.setAttribute("aria-pressed", String(index < 0)); }
  if (state.section === "favoritos") renderFavorites();
}

function favoriteButton(type, item) {
  const active = isFavorite(type, item.id);
  const button = create("button", `favorite-button${active ? " active" : ""}`, active ? "♥" : "♡");
  button.type = "button"; button.setAttribute("aria-label", active ? "Remover dos favoritos" : "Adicionar aos favoritos"); button.setAttribute("aria-pressed", String(active));
  button.addEventListener("click", () => toggleFavorite(type, item, button));
  return button;
}

function safeImage(path, alt) {
  const image = create("img"); image.src = imageUrl(path); image.alt = alt; image.loading = "lazy"; image.decoding = "async";
  image.addEventListener("error", () => { image.removeAttribute("src"); image.alt = `${alt} — imagem indisponível`; });
  return image;
}

function cardShell(type, item, modifier = "") {
  const card = create("article", `catalog-card ${modifier}`.trim());
  card.append(favoriteButton(type, item));
  return card;
}

function characterCard(item) {
  const card = cardShell("personagens", item, "character-card");
  const media = create("div", "card-image"); media.append(safeImage(item.portrait_path, item.name)); media.addEventListener("click", () => openDetail("personagens", item));
  const body = create("div", "card-body"); body.append(create("span", "card-kicker", item.occupation || "Morador de Springfield"), create("h2", "", item.name), create("p", "", item.phrases?.[0] ? `“${item.phrases[0]}”` : "Sem frase cadastrada."));
  const meta = create("div", "card-meta"); const status = create("span", `status${item.status === "Deceased" ? " deceased" : ""}`, item.status === "Deceased" ? "Falecido" : item.status || "Desconhecido"); const details = create("button", "detail-button", "Ver perfil →"); details.type = "button"; details.addEventListener("click", () => openDetail("personagens", item)); meta.append(status, details); body.append(meta); card.append(media, body); return card;
}

function episodeCard(item) {
  const card = cardShell("episodios", item, "episode-card"); const media = create("div", "card-image"); media.append(safeImage(item.image_path, item.name)); media.addEventListener("click", () => openDetail("episodios", item));
  const body = create("div", "card-body"); body.append(create("span", "card-kicker", `TEMPORADA ${item.season} · EP. ${item.episode_number}`), create("h2", "", item.name), create("p", "", item.synopsis || "Sinopse não cadastrada."));
  const meta = create("div", "card-meta"); meta.append(create("span", "", formatDate(item.airdate)), detailButton("episodios", item)); body.append(meta); card.append(media, body); return card;
}

function locationCard(item) {
  const card = cardShell("locais", item, "location-card"); const media = create("div", "card-image"); media.append(safeImage(item.image_path, item.name)); media.addEventListener("click", () => openDetail("locais", item));
  const body = create("div", "card-body"); body.append(create("span", "card-kicker", item.use || "PONTO DE SPRINGFIELD"), create("h2", "", item.name), create("p", "", item.town || "Localidade não informada"));
  const meta = create("div", "card-meta"); meta.append(create("span", "", "📍 Guia de locais"), detailButton("locais", item)); body.append(meta); card.append(media, body); return card;
}

function detailButton(type, item) { const button = create("button", "detail-button", "Ver detalhes →"); button.type = "button"; button.addEventListener("click", () => openDetail(type, item)); return button; }
function renderCard(type, item) { return type === "personagens" ? characterCard(item) : type === "episodios" ? episodeCard(item) : locationCard(item); }

function detailData(label, value) { const box = create("div"); box.append(create("small", "", label), create("strong", "", value || "Não informado")); return box; }

function openDetail(type, item) {
  elements.detail.replaceChildren(); const layout = create("div", `detail-layout${type !== "personagens" ? " wide-media" : ""}`); const media = create("div", "detail-media"); media.append(safeImage(item.portrait_path || item.image_path, item.name)); const copy = create("div", "detail-copy");
  copy.append(create("p", "eyebrow", type === "personagens" ? "PERFIL DO PERSONAGEM" : type === "episodios" ? `TEMPORADA ${item.season}` : "GUIA DE SPRINGFIELD"), create("h2", "", item.name));
  const data = create("div", "detail-data");
  if (type === "personagens") { copy.append(create("p", "", item.occupation || "Ocupação não informada.")); data.append(detailData("Idade", item.age ? `${item.age} anos` : null), detailData("Gênero", item.gender), detailData("Nascimento", formatDate(item.birthdate)), detailData("Status", item.status === "Deceased" ? "Falecido" : item.status)); if (item.phrases?.length) copy.append(create("blockquote", "quote", `“${item.phrases[Math.floor(Math.random() * item.phrases.length)]}”`)); }
  if (type === "episodios") { copy.append(create("p", "", item.synopsis || "Sinopse não cadastrada.")); data.append(detailData("Temporada", String(item.season)), detailData("Episódio geral", String(item.episode_number)), detailData("Exibição", formatDate(item.airdate)), detailData("ID", `#${item.id}`)); }
  if (type === "locais") { copy.append(create("p", "", `Um dos muitos pontos catalogados no universo de Springfield.`)); data.append(detailData("Cidade", item.town), detailData("Tipo de uso", item.use), detailData("ID", `#${item.id}`)); }
  copy.append(data); layout.append(media, copy); elements.detail.append(layout); elements.dialog.showModal(); document.body.classList.add("modal-open");
}

function setView(name) {
  elements.views.forEach((view) => { view.hidden = true; });
  if (name === "inicio") elements.home.hidden = false; else if (name === "favoritos") { elements.favorites.hidden = false; renderFavorites(); } else elements.catalog.hidden = false;
  document.querySelectorAll("[data-route]").forEach((link) => link.classList.toggle("active", link.dataset.route === name));
  elements.nav.classList.remove("open"); elements.menu.setAttribute("aria-expanded", "false");
}

function skeletons() { elements.grid.replaceChildren(...Array.from({ length: 8 }, () => create("div", "skeleton"))); }

async function loadSection(section, page = 1) {
  state.section = section; state.page = page; state.payload = null; setView(section); const config = sectionConfig[section]; elements.catalogEyebrow.textContent = config.eyebrow; elements.catalogTitle.textContent = config.title; elements.catalogDescription.textContent = config.description; elements.search.value = ""; elements.empty.hidden = true; elements.pagination.hidden = true; skeletons();
  const key = `${section}:${page}`;
  try {
    let payload = state.cache.get(key);
    if (!payload) { state.controller?.abort(); state.controller = new AbortController(); const response = await fetch(`${API_BASE}/${config.endpoint}?page=${page}`, { signal: state.controller.signal }); if (!response.ok) throw new Error("Falha ao consultar a API"); payload = await response.json(); state.cache.set(key, payload); }
    state.payload = payload; renderCatalog(payload.results); elements.summary.textContent = `${payload.count.toLocaleString("pt-BR")} ${config.countLabel} catalogados`; elements.pageIndicator.textContent = `Página ${page} de ${payload.pages}`; elements.previous.disabled = !payload.prev; elements.next.disabled = !payload.next; elements.pagination.hidden = false;
  } catch (error) { if (error.name === "AbortError") return; elements.grid.replaceChildren(); elements.empty.hidden = false; elements.empty.querySelector("h2").textContent = "Springfield está fora do ar"; elements.empty.querySelector("p").textContent = "Não foi possível carregar os dados. Tente novamente."; }
}

function renderCatalog(items) { elements.grid.replaceChildren(...items.map((item) => renderCard(state.section, item))); elements.empty.hidden = Boolean(items.length); }
function filterCatalog() { if (!state.payload) return; const query = elements.search.value.toLocaleLowerCase("pt-BR").trim(); const filtered = state.payload.results.filter((item) => Object.values(item).some((value) => typeof value === "string" && value.toLocaleLowerCase("pt-BR").includes(query))); renderCatalog(filtered); elements.summary.textContent = query ? `${filtered.length} resultado(s) nesta página` : `${state.payload.count.toLocaleString("pt-BR")} ${sectionConfig[state.section].countLabel} catalogados`; }

function renderFavorites() {
  elements.favoritesGrid.replaceChildren(...state.favorites.map(({ type, item }) => renderCard(type, item)));
  elements.favoritesEmpty.hidden = state.favorites.length > 0;
}

function route() {
  const [requested, id] = location.hash.slice(1).split("/"); const section = requested || "inicio"; state.section = VALID_SECTIONS.includes(section) || ["inicio", "favoritos"].includes(section) ? section : "inicio"; state.page = 1;
  if (VALID_SECTIONS.includes(state.section)) loadSection(state.section); else setView(state.section);
  if (id && VALID_SECTIONS.includes(state.section)) fetch(`${API_BASE}/${sectionConfig[state.section].endpoint}/${id}`).then((response) => response.ok ? response.json() : Promise.reject()).then((item) => openDetail(state.section, item)).catch(() => showToast("Item não encontrado"));
  window.scrollTo({ top: 0, behavior: "smooth" });
}

elements.search.addEventListener("input", filterCatalog);
elements.previous.addEventListener("click", () => loadSection(state.section, state.page - 1));
elements.next.addEventListener("click", () => loadSection(state.section, state.page + 1));
document.querySelector("#random-item").addEventListener("click", () => { if (state.payload?.results.length) openDetail(state.section, state.payload.results[Math.floor(Math.random() * state.payload.results.length)]); });
document.querySelector("#surprise-button").addEventListener("click", () => { const options = VALID_SECTIONS; location.hash = options[Math.floor(Math.random() * options.length)]; });
elements.menu.addEventListener("click", () => { const open = elements.nav.classList.toggle("open"); elements.menu.setAttribute("aria-expanded", String(open)); });
document.querySelector("#close-detail").addEventListener("click", () => elements.dialog.close());
elements.dialog.addEventListener("click", (event) => { if (event.target === elements.dialog) elements.dialog.close(); });
elements.dialog.addEventListener("close", () => document.body.classList.remove("modal-open"));
window.addEventListener("hashchange", route);
saveFavorites(); route();
