/* =========================================================
   Te Compro Tu Auto — ficha individual de vehículo
   ========================================================= */

function specRow(label, value){
  if(value === undefined || value === null || value === "") return "";
  return "<tr><td>" + label + "</td><td>" + value + "</td></tr>";
}

/* Apartado de SOAT y tecnomecánica: cuántos días faltan (se calcula el día en
   que se ve la página), en verde, amarillo (30 días o menos) o rojo si venció. */
function documentosHTML(v){
  const docs = [
    { nombre: "SOAT", valor: v.soatVence },
    { nombre: "Tecnomecánica", valor: v.tecnoVence }
  ].filter(function(d){ return vigenciaEstado(d.valor) !== ""; });
  if(!docs.length) return "";

  return '<div class="veh-block">' +
    '<h2>SOAT y tecnomecánica</h2>' +
    '<div class="doc-grid">' + docs.map(function(d){
      const estado = vigenciaEstado(d.valor);
      const n = daysUntil(d.valor);
      let big, label, date;
      if(estado === "na"){
        big = "N/A"; label = "no aplica"; date = "Este vehículo no requiere este documento.";
      } else if(n === null){
        big = "Vencido"; label = ""; date = "Sin fecha registrada.";
      } else {
        big = String(Math.abs(n));
        label = n > 0 ? (n === 1 ? "día restante" : "días restantes") : (n === 0 ? "vence hoy" : (n === -1 ? "día vencido" : "días vencido"));
        date = (n < 0 ? "Venció el " : "Vence el ") + formatDateLong(d.valor);
      }
      return '<div class="doc-card doc-' + estado + '">' +
        '<p class="doc-name">' + d.nombre + '</p>' +
        '<p class="doc-days"><strong>' + big + '</strong>' + (label ? '<span>' + label + '</span>' : '') + '</p>' +
        '<p class="doc-date">' + date + '</p>' +
      '</div>';
    }).join("") + '</div>' +
  '</div>';
}

async function renderVehicleDetail(){
  const root = document.getElementById("vehicle-detail");
  if(!root) return;

  root.innerHTML = '<div class="empty-state">Cargando vehículo...</div>';

  const params = new URLSearchParams(window.location.search);
  const id = params.get("id");
  const v = id ? await fetchVehicleById(id) : null;

  if(!v){
    root.innerHTML =
      '<div class="empty-state">' +
        '<h2 style="margin-bottom:10px;">No encontramos este vehículo</h2>' +
        '<p style="margin-bottom:20px;">Puede que ya no esté disponible. Explora el resto de nuestro inventario.</p>' +
        '<a class="btn btn-primary" href="inventario.html">Ver inventario</a>' +
      '</div>';
    return;
  }

  document.title = v.marca + " " + v.linea + " — Te Compro Tu Auto";

  const fotos = v.fotos || [];
  const galleryHTML = fotos.length > 0
    ? '<div class="veh-gallery-main"><img id="veh-main-photo" src="' + fotos[0] + '" alt="' + v.marca + ' ' + v.linea + '"></div>' +
      (fotos.length > 1
        ? '<div class="veh-gallery-thumbs">' + fotos.map(function(src, i){
            return '<div class="' + (i === 0 ? "active" : "") + '" data-src="' + src + '"><img src="' + src + '" alt="' + v.marca + ' ' + v.linea + ' foto ' + (i + 1) + '" loading="lazy"></div>';
          }).join("") + '</div>'
        : "")
    : '<div class="veh-gallery-main">' + carIconSVG() + '</div>' +
      '<div class="veh-gallery-thumbs">' + Array.from({length:6}).map(function(){ return "<div>" + carIconSVG() + "</div>"; }).join("") + '</div>' +
      '<p class="placeholder-note" style="margin-top:14px;">Fotografías de ejemplo. Aquí irán las fotos reales del vehículo.</p>';

  const oldPriceHTML = (v.oportunidad && v.precioAnterior)
    ? '<span class="old">' + formatPrice(v.precioAnterior) + '</span>'
    : "";

  let badges = "";
  if(v.oportunidad) badges += '<span class="tag tag-oportunidad">Oportunidad</span>';
  if(v.destacado) badges += '<span class="tag tag-nuevo">Recién llegado</span>';

  const waText = "Hola, quiero más información del " + v.marca + " " + v.linea + " " + v.modelo;

  root.innerHTML =
    '<div class="veh-detail">' +
      '<div>' +
        galleryHTML +

        '<div class="veh-mobile-summary">' +
          '<div class="veh-badges">' + badges + '</div>' +
          '<p class="veh-mobile-title">' + v.marca + ' ' + v.linea + '</p>' +
          '<div class="veh-quick-specs">' +
            '<span>' + v.modelo + '</span>' +
            '<span>' + formatKm(v.km) + '</span>' +
            '<span>' + v.combustible + '</span>' +
            '<span>' + v.color + '</span>' +
          '</div>' +
          '<div class="veh-price-wrap">' + oldPriceHTML + '<span class="veh-price">' + formatPrice(v.precio) + '</span></div>' +
        '</div>' +

        '<div class="veh-block">' +
          '<h2>Información del vehículo</h2>' +
          '<table class="spec-table">' +
            specRow("Marca", v.marca) +
            specRow("Línea", v.linea) +
            specRow("Versión", v.version) +
            specRow("Año", v.modelo) +
            specRow("Kilometraje", formatKm(v.km)) +
            specRow("Combustible", v.combustible) +
            specRow("Color", v.color) +
            specRow("Cilindraje", v.cilindraje) +
            specRow("Transmisión", v.transmision) +
            specRow("Último dígito de la placa", v.placa ? String(v.placa).trim().slice(-1) : "") +
          '</table>' +
        '</div>' +

        documentosHTML(v) +

        /* La descripción (accesorios y demás) va al final, después de los datos */
        (v.descripcion
          ? '<div class="veh-block"><h2>Accesorios y descripción</h2><p class="veh-desc" id="veh-desc"></p></div>'
          : "") +
      '</div>' +

      '<aside class="veh-sidebar">' +
        '<div class="veh-badges">' + badges + '</div>' +
        '<h1 style="font-size:20px;margin-bottom:6px;">' + v.marca + ' ' + v.linea + '</h1>' +
        '<div class="veh-quick-specs">' +
          '<span>' + v.modelo + '</span>' +
          '<span>' + formatKm(v.km) + '</span>' +
          '<span>' + v.combustible + '</span>' +
          '<span>' + v.color + '</span>' +
        '</div>' +
        '<div class="veh-price-wrap">' + oldPriceHTML + '<span class="veh-price">' + formatPrice(v.precio) + '</span></div>' +
        '<p class="veh-cta-line">¿Te interesa este vehículo? Escríbenos ahora.</p>' +
        '<a class="btn btn-green" href="' + waLink(waText) + '" target="_blank" rel="noopener">Hablar por WhatsApp</a>' +
        '<a class="btn btn-ghost" href="' + waLink("Hola, quiero programar una visita para ver el " + v.marca + " " + v.linea) + '" target="_blank" rel="noopener">Programar visita</a>' +
        '<a class="btn btn-ghost" href="financiacion.html?vehiculo=' + encodeURIComponent(v.id) + '">Simular financiación</a>' +
        '<p style="margin-top:16px;margin-bottom:0;font-size:13.5px;">Uno de nuestros asesores puede darte más información, enviarte fotos adicionales o ayudarte a programar una visita.</p>' +
      '</aside>' +
    '</div>';

  /* La descripción es texto libre del panel: se pone como texto, no como HTML */
  const desc = document.getElementById("veh-desc");
  if(desc) desc.textContent = v.descripcion;

  if(fotos.length > 1){
    const mainPhoto = document.getElementById("veh-main-photo");
    const thumbs = Array.from(root.querySelectorAll(".veh-gallery-thumbs div"));
    let current = 0;

    function goTo(i){
      current = (i + fotos.length) % fotos.length;
      mainPhoto.src = fotos[current];
      thumbs.forEach(function(t, idx){ t.classList.toggle("active", idx === current); });
      thumbs[current].scrollIntoView({ block: "nearest", inline: "center", behavior: "smooth" });
    }

    thumbs.forEach(function(thumb, idx){
      thumb.addEventListener("click", function(){ goTo(idx); });
    });

    /* En celular: deslizar la foto principal a izquierda o derecha */
    const stage = root.querySelector(".veh-gallery-main");
    let startX = null;
    stage.addEventListener("touchstart", function(e){ startX = e.touches[0].clientX; }, { passive: true });
    stage.addEventListener("touchend", function(e){
      if(startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      startX = null;
      if(Math.abs(dx) > 40) goTo(current + (dx < 0 ? 1 : -1));
    });
  }

  /* Barra fija abajo en celular: precio + WhatsApp siempre a la mano */
  const sticky = document.createElement("div");
  sticky.className = "veh-sticky-cta";
  sticky.innerHTML =
    '<div class="veh-sticky-price"><small>' + v.marca + ' ' + v.linea + '</small><strong>' + formatPrice(v.precio) + '</strong></div>' +
    '<a class="btn btn-green" href="' + waLink(waText) + '" target="_blank" rel="noopener">WhatsApp</a>';
  document.body.appendChild(sticky);
  document.body.classList.add("has-sticky-cta");
}

document.addEventListener("DOMContentLoaded", renderVehicleDetail);
