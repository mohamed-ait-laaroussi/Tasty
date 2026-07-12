/* ==================================================================
   AutoPièces Pro — script.js
   Logique JavaScript pure (Vanilla JS) : navigation, catalogue,
   panier, filtres par catégorie, recherche, formulaire de contact.
   ================================================================== */

/* ------------------------------------------------------------------
   0. PRELOADER — s'affiche au chargement, puis disparaît en fondu
   ------------------------------------------------------------------ */
function initPreloader() {
  const preloader = document.getElementById("preloader");
  const bar = document.getElementById("preloaderBar");
  if (!preloader || !bar) return;

  // Anime la barre de progression jusqu'à 100%
  requestAnimationFrame(() => { bar.style.width = "100%"; });

  // Laisse un minimum de temps d'affichage (effet visuel), puis fondu
  window.addEventListener("load", () => {
    setTimeout(() => {
      preloader.classList.add("preloader-hidden");
      // Retire complètement l'élément du DOM une fois le fondu terminé
      setTimeout(() => preloader.remove(), 600);
    }, 700);
  });

  // Filet de sécurité : si "load" ne se déclenche pas rapidement (ex: images lentes),
  // on masque quand même le preloader après 3s pour ne jamais bloquer l'utilisateur.
  setTimeout(() => {
    if (document.body.contains(preloader)) {
      preloader.classList.add("preloader-hidden");
      setTimeout(() => preloader.remove(), 600);
    }
  }, 3000);
}

/* ------------------------------------------------------------------
   0bis. THÈME CLAIR / SOMBRE
   ------------------------------------------------------------------ */
function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  byId("iconMoon").classList.toggle("hidden", theme === "light");
  byId("iconSun").classList.toggle("hidden", theme === "dark");
}

function initTheme() {
  // Thème sombre par défaut (identité "atelier auto"). Pas de persistance
  // entre visites ici (pas de localStorage) — facile à ajouter si besoin
  // une fois le site hébergé en dehors de l'aperçu Claude.
  applyTheme("dark");

  byId("themeToggle").addEventListener("click", () => {
    const current = document.documentElement.getAttribute("data-theme");
    applyTheme(current === "dark" ? "light" : "dark");
  });
}

/* ------------------------------------------------------------------
   1. DONNÉES PRODUITS
   Remplace ce tableau par les vraies pièces de ton magasin,
   ou branche-le sur ton API / base de données.
   ------------------------------------------------------------------ */
const CATEGORIES = [
  { name: "Moteur",      icon: "engine" },
  { name: "Freinage",    icon: "brake" },
  { name: "Filtration",  icon: "filter" },
  { name: "Éclairage",   icon: "light" },
  { name: "Suspension",  icon: "suspension" },
  { name: "Huile & Fluides", icon: "oil" },
  { name: "Accessoires", icon: "accessory" }
];

// Référentiel véhicules utilisé pour le filtre "par véhicule" (marque / modèle)
const VEHICLES = {
  "Renault":    ["Clio", "Mégane", "Captur", "Scénic"],
  "Peugeot":    ["208", "308", "3008", "5008"],
  "Volkswagen": ["Golf", "Polo", "Tiguan", "Passat"],
  "BMW":        ["Série 1", "Série 3", "X1", "X3"],
  "Toyota":     ["Yaris", "Corolla", "RAV4", "C-HR"],
  "Dacia":      ["Logan", "Sandero", "Duster"],
  "Hyundai":    ["i10", "i20", "Tucson"]
};

/* ------------------------------------------------------------------
   1bis. GÉNÉRATEUR DE CATALOGUE (200+ produits)
   Plutôt que de saisir 200 lignes à la main, on génère le catalogue
   à partir de combinaisons (pièce x marque équipementier x véhicule).
   -> Pour brancher ta vraie base de données / API, remplace simplement
      la constante PRODUCTS par le résultat de ton appel serveur ;
      le reste du site (rendu, panier, filtres, fiche produit) ne
      dépend que de la forme de chaque objet produit ci-dessous.
   ------------------------------------------------------------------ */

// Modèles de pièces par catégorie : [nom de la pièce, liste de marques équipementier]
const PART_TEMPLATES = {
  "Moteur": {
    parts: ["Courroie de distribution", "Pompe à eau", "Joint de culasse", "Kit d'embrayage", "Capteur PMH", "Support moteur"],
    brands: ["Gates", "SKF", "Elring", "Valeo", "Bosch", "LuK"],
    priceRange: [110, 480],
    image: "https://images.unsplash.com/photo-1621361365424-06f0e1eb0f13?w=600&q=80"
  },
  "Freinage": {
    parts: ["Disque de frein avant", "Disque de frein arrière", "Plaquettes de frein avant", "Plaquettes de frein arrière", "Étrier de frein", "Flexible de frein"],
    brands: ["Brembo", "ATE", "Textar", "Bosch", "TRW"],
    priceRange: [150, 520],
    image: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=600&q=80"
  },
  "Filtration": {
    parts: ["Filtre à huile", "Filtre à air", "Filtre habitacle", "Filtre à carburant"],
    brands: ["Mann-Filter", "Bosch", "Mahle", "K&N"],
    priceRange: [60, 190],
    image: "https://images.unsplash.com/photo-1635784063504-1fc4d97c8027?w=600&q=80"
  },
  "Éclairage": {
    parts: ["Ampoule H7", "Ampoule H4", "Phare avant droit", "Phare avant gauche", "Feu arrière", "Ampoule LED"],
    brands: ["Philips", "Hella", "Osram", "Valeo"],
    priceRange: [90, 1600],
    image: "https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=600&q=80"
  },
  "Suspension": {
    parts: ["Amortisseur avant", "Amortisseur arrière", "Ressort de suspension", "Rotule de direction", "Silent-bloc", "Biellette de barre stabilisatrice"],
    brands: ["Sachs", "KYB", "Monroe", "Lemförder"],
    priceRange: [180, 560],
    image: "https://images.unsplash.com/photo-1541443131876-44b03de101c5?w=600&q=80"
  },
  "Huile & Fluides": {
    parts: ["Huile moteur 5W30", "Huile moteur 5W40", "Huile moteur 10W40", "Huile moteur 0W20", "Liquide de refroidissement", "Liquide de frein DOT4"],
    brands: ["Total", "Motul", "Castrol", "Elf", "Mobil 1", "Shell Helix"],
    priceRange: [70, 260],
    image: "https://images.unsplash.com/photo-1635784063504-1fc4d97c8027?w=600&q=80",
    universal: true // vendu pour toutes marques, pas de compatibilité véhicule stricte
  },
  "Accessoires": {
    parts: ["Tapis de sol 3D", "Housse de siège", "Balai d'essuie-glace", "Support téléphone", "Barres de toit", "Chargeur allume-cigare"],
    brands: ["3D MAXpider", "WeatherTech", "Bosch", "Valeo"],
    priceRange: [80, 420],
    image: "https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=600&q=80",
    universal: true
  }
};

// Génère un identifiant de référence pièce (ex: "BR-4821")
function makeOem(category, index) {
  const prefix = category.slice(0, 2).toUpperCase();
  return `${prefix}-${1000 + index}`;
}

// Nombre de compatibilités véhicule générées par pièce (évite un produit cartésien
// démesuré : 6 pièces x 7 véhicules x 5 catégories ≈ 210 références, + universelles).
const COMBOS_PER_PART = 7;

function generateCatalog() {
  const catalog = [];
  let index = 0;

  // Liste à plat de toutes les combinaisons marque/modèle du référentiel VEHICLES
  const allVehicleCombos = Object.entries(VEHICLES).flatMap(([brand, models]) => models.map(model => ({ brand, model })));

  Object.entries(PART_TEMPLATES).forEach(([category, tpl]) => {
    tpl.parts.forEach((partName, partIdx) => {
      // Pour les pièces "universelles" (huiles, accessoires) : un seul produit générique.
      // Pour les autres : un sous-ensemble tournant de véhicules compatibles (pas le produit cartésien complet).
      const vehicleCombos = tpl.universal
        ? [{ brand: "Toutes marques", model: "" }]
        : Array.from({ length: COMBOS_PER_PART }, (_, k) => allVehicleCombos[(partIdx * COMBOS_PER_PART + k) % allVehicleCombos.length]);

      vehicleCombos.forEach((combo, comboIdx) => {
        const brand = tpl.brands[(partIdx + comboIdx) % tpl.brands.length];
        const [min, max] = tpl.priceRange;
        // Prix déterministe (pas de Math.random) pour un catalogue stable entre rechargements
        const price = min + ((index * 37 + comboIdx * 19) % (max - min));

        const name = tpl.universal
          ? `${partName} ${brand}`
          : `${partName} ${brand}`;

        const compatLabel = tpl.universal
          ? "Compatible toutes marques"
          : `Pour ${combo.brand} ${combo.model}`;

        catalog.push({
          id: `p${index + 1}`,
          name,
          brand,
          oem: makeOem(category, index),
          category,
          compatBrand: combo.brand,
          compatModel: combo.model,
          compat: compatLabel,
          price: Math.round(price),
          stock: 5 + ((index * 13) % 60),
          image: tpl.image,
          description: `${name}, référence ${makeOem(category, index)}. ${compatLabel}. Pièce contrôlée avant expédition, garantie selon les conditions du fabricant.`,
          featured: index % 27 === 0 // ~1 produit sur 27 mis en avant sur l'accueil
        });

        index++;
      });
    });
  });

  return catalog;
}

// Catalogue complet généré au chargement du script (200+ références)
const PRODUCTS = generateCatalog();

/* ------------------------------------------------------------------
   2. ICÔNES SVG (catégories) — un petit dictionnaire réutilisable
   ------------------------------------------------------------------ */
const CATEGORY_ICONS = {
  engine: `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 21V8l8-5 8 5v13M9 21v-6h6v6"/></svg>`,
  brake: `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/></svg>`,
  filter: `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 4h16l-6 8v6l-4 2v-8L4 4z"/></svg>`,
  light: `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.4c.6.6 1 1.4 1 2.2v.4h6v-.4c0-.8.4-1.6 1-2.2A6 6 0 0 0 12 3z"/></svg>`,
  suspension: `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M7 3v4M7 17v4M17 3v4M17 17v4M7 7l10 4M17 7 7 11M7 13l10 4M17 13 7 17"/></svg>`,
  accessory: `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18v3h3l6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2-2z"/></svg>`,
  oil: `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 3v2M9 5h6l1.5 4.5a5 5 0 1 1-9 0L9 5z"/></svg>`
};

/* ------------------------------------------------------------------
   3. ÉTAT DE L'APPLICATION
   ------------------------------------------------------------------ */
let cart = [];                 // tableau d'articles { id, name, price, image, qty }
let activeCategory = "Tous";   // filtre catégorie actif sur la page Boutique
let searchQuery = "";          // texte de recherche actif
let vehicleFilter = { brand: "", model: "" }; // filtre "par véhicule" actif
const PAGE_SIZE = 15;          // nombre de produits affichés par page (catalogue de 200+ réf.)
let visibleCount = PAGE_SIZE;  // nombre de produits actuellement affichés (bouton "Charger plus")

/* ------------------------------------------------------------------
   4. UTILITAIRES
   ------------------------------------------------------------------ */
const eur = (n) => `${n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} DH`;
const byId = (id) => document.getElementById(id);

/* ------------------------------------------------------------------
   5. RENDU : CARTE PRODUIT (réutilisée sur Accueil et Boutique)
   ------------------------------------------------------------------ */
function productCardHTML(product) {
  return `
    <div class="bg-base2 border border-base3 rounded-xl overflow-hidden flex flex-col hover:border-racing/60 transition-colors">
      <button class="view-product-btn text-left" data-id="${product.id}">
        <div class="aspect-[4/3] bg-base3/40">
          <img src="${product.image}" alt="${product.name}" class="w-full h-full object-cover">
        </div>
      </button>
      <div class="p-4 flex flex-col gap-1.5 flex-1">
        <span class="text-[11px] font-semibold uppercase tracking-wide text-racing">${product.category}</span>
        <button class="view-product-btn text-left" data-id="${product.id}">
          <p class="font-semibold text-sm text-white leading-snug hover:text-racing transition-colors">${product.name}</p>
        </button>
        <p class="text-xs text-slate-400">${product.compat}</p>
        <div class="mt-auto pt-3 flex items-center justify-between">
          <span class="font-heading font-bold text-white">${eur(product.price)}</span>
          <button
            class="add-to-cart-btn text-xs font-semibold uppercase tracking-wide px-3 py-2 rounded-lg bg-racing hover:bg-racing2 text-white transition-colors flex items-center gap-1"
            data-id="${product.id}"
          >
            <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" d="M12 5v14M5 12h14"/></svg>
            Ajouter
          </button>
        </div>
      </div>
    </div>
  `;
}

/* ------------------------------------------------------------------
   6. RENDU : PAGE ACCUEIL (catégories + produits à la une)
   ------------------------------------------------------------------ */
function renderCategoryGrid() {
  const grid = byId("categoryGrid");
  grid.innerHTML = CATEGORIES.map(cat => `
    <a href="#" data-page="shop" data-category="${cat.name}" class="nav-link cat-link group flex flex-col items-center gap-2 bg-base2 border border-base3 rounded-xl p-4 hover:border-racing/60 transition-colors">
      <div class="w-11 h-11 rounded-full bg-racing/10 text-racing flex items-center justify-center group-hover:bg-racing group-hover:text-white transition-colors">
        ${CATEGORY_ICONS[cat.icon]}
      </div>
      <span class="text-xs sm:text-sm font-medium text-slate-200 text-center">${cat.name}</span>
    </a>
  `).join("");
}

function renderFeaturedGrid() {
  const grid = byId("featuredGrid");
  const featured = PRODUCTS.filter(p => p.featured);
  grid.innerHTML = featured.map(productCardHTML).join("");
}

/* ------------------------------------------------------------------
   7. RENDU : PAGE BOUTIQUE (filtres + catalogue complet)
   ------------------------------------------------------------------ */
function renderFilterBar() {
  const bar = byId("filterBar");
  const allCategories = ["Tous", ...CATEGORIES.map(c => c.name)];
  bar.innerHTML = allCategories.map(cat => `
    <button
      class="filter-btn shrink-0 text-sm font-semibold px-4 py-2 rounded-full border transition-colors ${
        activeCategory === cat ? "bg-racing border-racing text-white" : "border-base3 text-slate-300 hover:border-racing/60"
      }"
      data-category="${cat}"
    >${cat}</button>
  `).join("");
}

// Remplit les listes déroulantes Marque / Modèle du filtre "par véhicule"
function renderVehicleSelect() {
  const brandSelect = byId("vehicleBrand");
  const modelSelect = byId("vehicleModel");

  brandSelect.innerHTML = `<option value="">Marque</option>` +
    Object.keys(VEHICLES).map(b => `<option value="${b}" ${vehicleFilter.brand === b ? "selected" : ""}>${b}</option>`).join("");

  const models = vehicleFilter.brand ? VEHICLES[vehicleFilter.brand] : [];
  modelSelect.innerHTML = `<option value="">Modèle</option>` +
    models.map(m => `<option value="${m}" ${vehicleFilter.model === m ? "selected" : ""}>${m}</option>`).join("");
  modelSelect.disabled = !vehicleFilter.brand;
}

function renderShopGrid() {
  const grid = byId("shopGrid");
  const noResults = byId("noResults");
  const resultsCount = byId("resultsCount");
  const loadMoreWrap = byId("loadMoreWrap");

  const allFiltered = PRODUCTS.filter(p => {
    const matchCategory = activeCategory === "Tous" || p.category === activeCategory;
    const q = searchQuery.toLowerCase();
    const matchSearch = p.name.toLowerCase().includes(q) || p.category.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q);
    const matchVehicle = !vehicleFilter.brand
      ? true
      : (p.compatBrand === "Toutes marques" || (p.compatBrand === vehicleFilter.brand && (!vehicleFilter.model || p.compatModel === vehicleFilter.model)));
    return matchCategory && matchSearch && matchVehicle;
  });

  resultsCount.textContent = `${allFiltered.length} pièce${allFiltered.length > 1 ? "s" : ""} trouvée${allFiltered.length > 1 ? "s" : ""}`;

  // Pagination : on n'affiche que les "visibleCount" premiers résultats,
  // indispensable avec un catalogue de 200+ références.
  const toShow = allFiltered.slice(0, visibleCount);

  if (allFiltered.length === 0) {
    grid.innerHTML = "";
    noResults.classList.remove("hidden");
    loadMoreWrap.classList.add("hidden");
  } else {
    noResults.classList.add("hidden");
    grid.innerHTML = toShow.map(productCardHTML).join("");
    // Le bouton "Charger plus" ne s'affiche que s'il reste des produits à montrer
    loadMoreWrap.classList.toggle("hidden", visibleCount >= allFiltered.length);
  }
}

// Réinitialise la pagination (à appeler à chaque changement de filtre/recherche/véhicule)
function resetPagination() {
  visibleCount = PAGE_SIZE;
}

/* ------------------------------------------------------------------
   7bis. RENDU : FICHE PRODUIT (page détail)
   ------------------------------------------------------------------ */
function renderProductDetail(productId) {
  const product = PRODUCTS.find(p => p.id === productId);
  if (!product) return;

  byId("productDetailContent").innerHTML = `
    <div class="grid md:grid-cols-2 gap-8">
      <div class="aspect-square md:aspect-auto rounded-xl overflow-hidden bg-base3/40">
        <img src="${product.image}" alt="${product.name}" class="w-full h-full object-cover">
      </div>
      <div class="flex flex-col">
        <span class="text-[11px] font-semibold uppercase tracking-wide text-racing">${product.brand} · ${product.category}</span>
        <h1 class="font-heading font-bold text-2xl sm:text-3xl text-white mt-1 leading-tight">${product.name}</h1>

        <p class="text-sm text-slate-400 mt-3 font-mono">Référence : ${product.oem}</p>

        <div class="mt-3 inline-flex items-center gap-2 text-sm font-medium px-3 py-2 rounded-lg bg-racing/10 text-racing w-fit">
          ${product.compat}
        </div>

        <p class="text-sm text-slate-300 mt-4 leading-relaxed">${product.description}</p>

        <table class="w-full text-sm mt-5 border-t border-base3">
          <tbody>
            <tr class="border-b border-base3">
              <td class="py-2 text-slate-400">Marque</td>
              <td class="py-2 text-right font-medium text-white">${product.brand}</td>
            </tr>
            <tr class="border-b border-base3">
              <td class="py-2 text-slate-400">Référence OEM</td>
              <td class="py-2 text-right font-medium text-white font-mono">${product.oem}</td>
            </tr>
            <tr class="border-b border-base3">
              <td class="py-2 text-slate-400">Stock</td>
              <td class="py-2 text-right font-medium text-white">${product.stock > 0 ? product.stock + " unités disponibles" : "Rupture de stock"}</td>
            </tr>
          </tbody>
        </table>

        <div class="mt-auto pt-6 flex items-center gap-3">
          <span class="font-heading font-bold text-2xl text-white">${eur(product.price)}</span>
          <button
            class="add-to-cart-btn ml-auto bg-racing hover:bg-racing2 text-white font-semibold text-sm px-6 py-3 rounded-lg transition-colors flex items-center gap-2"
            data-id="${product.id}"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" d="M12 5v14M5 12h14"/></svg>
            Ajouter au panier
          </button>
        </div>
      </div>
    </div>
  `;

  // Produits similaires : même catégorie, produit courant exclu, 4 max
  const related = PRODUCTS.filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);
  byId("relatedProductsGrid").innerHTML = related.map(productCardHTML).join("");
}

function goToProduct(productId) {
  renderProductDetail(productId);
  goToPage("product");
}

function initProductDetail() {
  // Délégation d'événement globale : toutes les zones cliquables "voir le produit"
  // (image + titre) présentes sur les cartes de l'Accueil, de la Boutique et des produits similaires
  document.body.addEventListener("click", (e) => {
    const btn = e.target.closest(".view-product-btn");
    if (btn) goToProduct(btn.dataset.id);
  });
}

/* ------------------------------------------------------------------
   8. NAVIGATION ENTRE PAGES (simulée en JS, sans rechargement)
   ------------------------------------------------------------------ */


function goToPage(pageId) {
  document.querySelectorAll(".page-section").forEach(section => section.classList.remove("active"));
  byId(`page-${pageId}`).classList.add("active");
  window.scrollTo({ top: 0, behavior: "smooth" });
  // Ferme le menu mobile si ouvert
  byId("mobileMenu").classList.add("hidden");
}

function initNavigation() {
  document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      const pageId = link.dataset.page;

      // Si le lien porte une catégorie (ex: depuis la grille catégories ou la bannière promo),
      // on pré-sélectionne le filtre correspondant avant d'aller sur la Boutique.
      if (link.dataset.category) {
        activeCategory = link.dataset.category;
        resetPagination();
      }

      goToPage(pageId);

      if (pageId === "shop") {
        resetPagination();
        renderFilterBar();
        renderVehicleSelect();
        renderShopGrid();
      }
    });
  });

  // Menu mobile (hamburger)
  byId("mobileMenuBtn").addEventListener("click", () => {
    byId("mobileMenu").classList.toggle("hidden");
  });
}

/* ------------------------------------------------------------------
   9. FILTRE PAR CATÉGORIE (boutons sur la page Boutique)
   ------------------------------------------------------------------ */
function initCategoryFilter() {
  // Délégation d'événement : les boutons sont recréés à chaque rendu du filtre
  byId("filterBar").addEventListener("click", (e) => {
    const btn = e.target.closest(".filter-btn");
    if (!btn) return;
    activeCategory = btn.dataset.category;
    resetPagination();
    renderFilterBar();
    renderShopGrid();
  });
}

/* ------------------------------------------------------------------
   9bis. FILTRE PAR VÉHICULE (marque / modèle = immatriculation)
   ------------------------------------------------------------------ */
function initVehicleFilter() {
  byId("vehicleBrand").addEventListener("change", (e) => {
    vehicleFilter = { brand: e.target.value, model: "" };
    resetPagination();
    renderVehicleSelect();
    renderShopGrid();
  });

  byId("vehicleModel").addEventListener("change", (e) => {
    vehicleFilter.model = e.target.value;
    resetPagination();
    renderShopGrid();
  });

  byId("vehicleReset").addEventListener("click", () => {
    vehicleFilter = { brand: "", model: "" };
    resetPagination();
    renderVehicleSelect();
    renderShopGrid();
  });
}

/* ------------------------------------------------------------------
   9ter. PAGINATION — bouton "Charger plus" (catalogue de 200+ réf.)
   ------------------------------------------------------------------ */
function initLoadMore() {
  byId("loadMoreBtn").addEventListener("click", () => {
    visibleCount += PAGE_SIZE;
    renderShopGrid();
  });
}

/* ------------------------------------------------------------------
   10. RECHERCHE (synchronisée entre barre desktop et mobile)
   ------------------------------------------------------------------ */
function initSearch() {
  const inputs = [byId("searchInput"), byId("searchInputMobile")];

  inputs.forEach(input => {
    input.addEventListener("input", (e) => {
      searchQuery = e.target.value;
      // Synchronise l'autre champ de recherche
      inputs.forEach(other => { if (other !== e.target) other.value = searchQuery; });

      // Si on tape une recherche, on bascule automatiquement sur la Boutique
      goToPage("shop");
      activeCategory = "Tous";
      resetPagination();
      renderFilterBar();
      renderShopGrid();
    });
  });
}

/* ------------------------------------------------------------------
   11. PANIER — logique complète (ajout, quantité, suppression, total)
   ------------------------------------------------------------------ */
function addToCart(productId) {
  const product = PRODUCTS.find(p => p.id === productId);
  if (!product) return;

  const existing = cart.find(item => item.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id: product.id, name: product.name, price: product.price, image: product.image, qty: 1 });
  }
  renderCart();
  openCart();
}

function updateQty(productId, delta) {
  const item = cart.find(i => i.id === productId);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter(i => i.id !== productId);
  }
  renderCart();
}

function removeFromCart(productId) {
  cart = cart.filter(i => i.id !== productId);
  renderCart();
}

function cartItemHTML(item) {
  return `
    <div class="flex gap-3">
      <div class="w-16 h-16 rounded-lg bg-base3/40 overflow-hidden shrink-0">
        <img src="${item.image}" alt="${item.name}" class="w-full h-full object-cover">
      </div>
      <div class="flex-1 min-w-0">
        <p class="text-sm font-medium text-white leading-tight truncate">${item.name}</p>
        <p class="text-xs text-slate-400 mt-0.5">${eur(item.price)}</p>
        <div class="flex items-center gap-2 mt-2">
          <div class="flex items-center border border-base3 rounded-full">
            <button class="qty-btn p-1 text-slate-300 hover:text-white" data-id="${item.id}" data-delta="-1" aria-label="Diminuer la quantité">
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" d="M5 12h14"/></svg>
            </button>
            <span class="w-6 text-center text-xs text-white">${item.qty}</span>
            <button class="qty-btn p-1 text-slate-300 hover:text-white" data-id="${item.id}" data-delta="1" aria-label="Augmenter la quantité">
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" d="M12 5v14M5 12h14"/></svg>
            </button>
          </div>
          <button class="remove-btn text-slate-500 hover:text-racing ml-1" data-id="${item.id}" aria-label="Supprimer l'article">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 7h16M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2m2 0-1 13a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 7"/></svg>
          </button>
        </div>
      </div>
      <span class="text-sm font-semibold text-white">${eur(item.price * item.qty)}</span>
    </div>
  `;
}

function renderCart() {
  const container = byId("cartItems");
  const emptyState = byId("cartEmpty");
  const totalCount = cart.reduce((sum, i) => sum + i.qty, 0);
  const totalPrice = cart.reduce((sum, i) => sum + i.qty * i.price, 0);

  // Badge du panier (icône header)
  const badge = byId("cartBadge");
  if (totalCount > 0) {
    badge.textContent = totalCount;
    badge.classList.remove("hidden");
  } else {
    badge.classList.add("hidden");
  }

  // Liste des articles / état vide
  if (cart.length === 0) {
    container.classList.add("hidden");
    emptyState.classList.remove("hidden");
  } else {
    container.classList.remove("hidden");
    emptyState.classList.add("hidden");
    container.innerHTML = cart.map(cartItemHTML).join("");
  }

  // Total + bouton de validation
  byId("cartTotal").textContent = eur(totalPrice);
  byId("checkoutBtn").disabled = cart.length === 0;
}

function openCart() {
  byId("cartSidebar").classList.remove("translate-x-full");
  byId("cartOverlay").classList.remove("hidden");
}

function closeCart() {
  byId("cartSidebar").classList.add("translate-x-full");
  byId("cartOverlay").classList.add("hidden");
}

function initCart() {
  byId("cartBtn").addEventListener("click", openCart);
  byId("cartCloseBtn").addEventListener("click", closeCart);
  byId("cartOverlay").addEventListener("click", closeCart);

  // Délégation d'événement : boutons +/- et suppression (créés dynamiquement)
  byId("cartItems").addEventListener("click", (e) => {
    const qtyBtn = e.target.closest(".qty-btn");
    const removeBtn = e.target.closest(".remove-btn");
    if (qtyBtn) updateQty(qtyBtn.dataset.id, parseInt(qtyBtn.dataset.delta, 10));
    if (removeBtn) removeFromCart(removeBtn.dataset.id);
  });

  // Validation de commande (simulation : à brancher sur un vrai paiement / backend)
  byId("checkoutBtn").addEventListener("click", () => {
    if (cart.length === 0) return;
    alert("Commande validée ! Total : " + byId("cartTotal").textContent + "\n(Ceci est une démonstration — branche ce bouton sur ton système de paiement.)");
    cart = [];
    renderCart();
    closeCart();
  });

  // Délégation d'événement globale : tous les boutons "Ajouter au panier"
  // (présents sur la page Accueil ET la page Boutique, créés dynamiquement)
  document.body.addEventListener("click", (e) => {
    const btn = e.target.closest(".add-to-cart-btn");
    if (btn) addToCart(btn.dataset.id);
  });
}

/* ------------------------------------------------------------------
   12. FORMULAIRE DE CONTACT (validation + confirmation visuelle)
   ------------------------------------------------------------------ */
function initContactForm() {
  const form = byId("contactForm");
  const successMsg = byId("contactSuccess");

  form.addEventListener("submit", (e) => {
    e.preventDefault(); // empêche le rechargement de page

    // Validation simple : champs obligatoires déjà gérés par "required" (HTML5)
    // Ici on simule un envoi réussi (à remplacer par un vrai appel API / mailto / fetch)
    successMsg.classList.remove("hidden");
    form.reset();

    // Masque le message de succès après quelques secondes
    setTimeout(() => successMsg.classList.add("hidden"), 4000);
  });
}

/* ------------------------------------------------------------------
   13. INITIALISATION GÉNÉRALE
   ------------------------------------------------------------------ */
document.addEventListener("DOMContentLoaded", () => {
  initPreloader();
  initTheme();

  renderCategoryGrid();
  renderFeaturedGrid();
  renderFilterBar();
  renderVehicleSelect();
  renderShopGrid();
  renderCart();

  initNavigation();
  initCategoryFilter();
  initVehicleFilter();
  initLoadMore();
  initProductDetail();
  initSearch();
  initCart();
  initContactForm();
});




















