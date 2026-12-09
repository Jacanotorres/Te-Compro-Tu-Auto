/* =========================================================
   Te Compro Tu Auto — configuración del sitio
   El inventario, el equipo y los clientes felices viven en Supabase
   (ver assets/js/db.js) y se administran desde panel.html. Aquí solo
   queda la configuración fija del sitio (contacto, redes) y los
   helpers que usan varias páginas.
   ========================================================= */

const WHATSAPP_NUMBER = "573054411478";
const CONTACT_PHONE_DISPLAY = "+57 305 441 1478";

/* WhatsApp propio de la sección de inmuebles (inmuebles.html, inmueble.html y sus botones) */
const INMUEBLES_WHATSAPP_NUMBER = "573113442280";
const INMUEBLES_PHONE_DISPLAY = "+57 311 344 2280";
const CONTACT_EMAIL = "administracion@tecomprotuauto.com.co";
const CONTACT_ADDRESS = "Cra. 70 #14 - 02, Comuna 17, Cali, Valle del Cauca — Colombia";
const CONTACT_HOURS = "Lunes a sábado, 8:00 a.m. – 6:00 p.m.";
const MAP_EMBED_URL = "https://www.google.com/maps?q=Te+Compro+Tu+Auto,Cali&output=embed";

/* Parámetros del simulador de financiación (financiacion.html) */
const FINANCE_RATE_EA = 0.22;              /* tasa efectiva anual (22 %) */
const FINANCE_TERMS = [12, 24, 36, 48, 60, 72];   /* plazos en meses */
const FINANCE_MAX_INITIAL = 70;            /* cuota inicial máxima (% del valor) */

const SOCIAL_LINKS = {
  instagram: "https://www.instagram.com/tecomprotuautosas?stkn=ZTJ3OWthcmJ4dnBn&utm_source=qr",
  tiktok: "https://www.tiktok.com/@tecomprotuautosas?_r=1&_t=ZS-99iW32dKwr2",
  facebook: "https://www.facebook.com/share/1BvgVUPRqM/?mibextid=wwXIfr",
  maps: "https://maps.app.goo.gl/CbG1gnEozWtFhTAd6"
};

function waLink(message){
  return "https://wa.me/" + WHATSAPP_NUMBER + "?text=" + encodeURIComponent(message);
}

/* Igual que waLink(), pero a un número específico (por ejemplo, el
   WhatsApp directo de un asesor en particular). */
function waLinkTo(number, message){
  return "https://wa.me/" + number + "?text=" + encodeURIComponent(message);
}

function formatPrice(n){
  return "$" + n.toLocaleString("es-CO");
}
function formatKm(n){
  return n.toLocaleString("es-CO") + " km";
}

/* SOAT y tecnomecánica. El panel guarda una fecha ("AAAA-MM-DD"; los datos viejos
   usan "AAAA/MM/DD"), "VENCIDO" (sin fecha) o "N/A" (no aplica).
   daysUntil() cuenta los días que faltan desde hoy (negativo si ya venció). */
function parseISODate(value){
  const m = /^(\d{4})[-\/](\d{1,2})[-\/](\d{1,2})$/.exec(String(value || "").trim());
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
}
function daysUntil(value){
  const d = parseISODate(value);
  if(!d) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  return Math.round((d - today) / 86400000);
}
function formatDateLong(value){
  const d = parseISODate(value);
  return d ? d.toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" }) : "";
}
/* Estado para el color: "ok" (más de 30 días), "pronto" (30 o menos), "vencido",
   "na" (no aplica) o "" (sin dato) */
function vigenciaEstado(value){
  const text = String(value || "").trim().toUpperCase();
  if(text === "N/A") return "na";
  if(text === "VENCIDO") return "vencido";
  const n = daysUntil(value);
  if(n === null) return "";
  return n < 0 ? "vencido" : (n <= 30 ? "pronto" : "ok");
}
/* Texto corto: "Faltan 140 días", "Vence hoy", "Vencido hace 3 días", "Vencido", "No aplica" */
function vigenciaTexto(value){
  const estado = vigenciaEstado(value);
  if(estado === "na") return "No aplica";
  const n = daysUntil(value);
  if(n === null) return estado === "vencido" ? "Vencido" : "";
  if(n > 1) return "Faltan " + n + " días";
  if(n === 1) return "Falta 1 día";
  if(n === 0) return "Vence hoy";
  return "Vencido hace " + (-n) + (n === -1 ? " día" : " días");
}

/* Logos de marca (assets/img/marcas/, en blanco). Se busca por el nombre de la
   marca sin tildes, espacios ni guiones ("Mercedes-Benz" -> "mercedesbenz").
   Para agregar una marca nueva: guarda su logo en esa carpeta y súmalo aquí.
   Las marcas sin logo se muestran con un emblema de sus iniciales. */
const BRAND_LOGO_FILES = ["acura.svg", "alfaromeo.svg", "astonmartin.svg", "audi.svg", "bentley.svg", "bmw.svg", "byd.png", "cadillac.svg", "chevrolet.svg", "citroen.svg", "dacia.svg", "ferrari.svg", "fiat.svg", "ford.svg", "honda.svg", "hyundai.svg", "infiniti.svg", "jaguar.svg", "jeep.svg", "kia.svg", "lamborghini.svg", "landrover.svg", "mahindra.svg", "maserati.svg", "mazda.svg", "mclaren.svg", "mercedes.svg", "mg.svg", "mini.svg", "mitsubishi.svg", "nissan.svg", "opel.svg", "peugeot.svg", "polestar.svg", "porsche.svg", "ram.svg", "renault.svg", "rollsroyce.svg", "seat.svg", "skoda.svg", "smart.svg", "subaru.svg", "suzuki.svg", "tata.svg", "tesla.svg", "toyota.svg", "vauxhall.svg", "volkswagen.svg", "volvo.svg"];
const BRAND_ALIASES = {
  mercedesbenz: "mercedes", mercedes: "mercedes", vw: "volkswagen", chevy: "chevrolet",
  rangerover: "landrover", ssangyong: "ssangyong", kiamotors: "kia", alfa: "alfaromeo"
};
function brandKey(marca){
  return String(marca).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
}
function brandLogoUrl(marca){
  const key = brandKey(marca);
  const slug = BRAND_ALIASES[key] || key;
  const file = BRAND_LOGO_FILES.find(function(f){ return f.split(".")[0] === slug; });
  return file ? "assets/img/marcas/" + file : "";
}
