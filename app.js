const map = L.map("map").setView([48.55, -2.85], 9);

const osm = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: "© OpenStreetMap"
}).addTo(map);

// Fond IGN Géoplateforme (à ajuster selon la couche publiée / clé éventuelle)
const ignPlan = L.tileLayer(
  "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/png&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}",
  { maxZoom: 18, attribution: "© IGN Géoplateforme" }
);

L.control.layers({ "OpenStreetMap": osm, "Plan IGN": ignPlan }).addTo(map);

let rawData = null;
let geojsonLayer = null;

function getCount(props, year) {
  if (year === "all") return props.total ?? 0;
  return props.par_annee?.[year] ?? 0;
}

function getColor(n) {
  if (n >= 9) return "#b71c1c";
  if (n >= 5) return "#ef6c00";
  if (n >= 2) return "#f9a825";
  return "#2e7d32";
}

function renderLayer() {
  if (!rawData) return;
  const year = document.getElementById("year-select").value;
  const onlySevere = document.getElementById("only-severe").checked;

  if (geojsonLayer) map.removeLayer(geojsonLayer);

  geojsonLayer = L.geoJSON(rawData, {
    filter: (feature) => {
      const p = feature.properties || {};
      if (!onlySevere) return true;
      return (p.graves ?? 0) > 0 || (p.tues ?? 0) > 0;
    },
    style: (feature) => {
      const n = getCount(feature.properties || {}, year);
      return {
        color: getColor(n),
        weight: Math.min(10, 4 + n * 0.6),
        opacity: 0.9
      };
    },
    onEachFeature: (feature, layer) => {
      const p = feature.properties || {};
      const n = getCount(p, year);
      layer.bindPopup(
        `<strong>${p.nom || "Tronçon"}</strong><br/>` +
        `Accidents (${year === "all" ? "cumul" : year}) : <strong>${n}</strong><br/>` +
        `Graves : ${p.graves ?? 0} — Mortels : ${p.tues ?? 0}`
      );
    }
  }).addTo(map);
}

fetch("data/troncons_22.geojson")
  .then((r) => {
    if (!r.ok) throw new Error("Chargement GeoJSON impossible");
    return r.json();
  })
  .then((data) => {
    rawData = data;
    renderLayer();
  })
  .catch((err) => {
    console.error(err);
    alert("Erreur lors du chargement de data/troncons_22.geojson");
  });

document.getElementById("year-select").addEventListener("change", renderLayer);
document.getElementById("only-severe").addEventListener("change", renderLayer);
