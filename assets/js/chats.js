/* =========================================================
   Te Compro Tu Auto — pestaña "Chats" del panel (bot de WhatsApp).

   Lee las conversaciones con la sesión del asesor y manda cada acción
   (responder, aprobar retoma, tomar el chat) a la función
   "whatsapp-panel". Todo texto de clientes se pinta con textContent.
   ========================================================= */
function initChats(opts){
  const db = opts.client;
  const root = opts.root;
  const badge = opts.badge;
  const REFRESCO = opts.refresco || 10000;
  const VENTANA = 24 * 3600 * 1000;
  const MOTIVOS = { asesor: "Pide un asesor", solicitud: "Quiere vender su carro", mensaje: "Mensaje sin responder", error: "El bot falló" };
  const tituloBase = document.title;

  let chats = [];
  let cotizaciones = [];   // retomas pendientes de todos los chats
  let abierto = null;      // wa_id del chat abierto
  let conocidos = null;    // pendientes ya avisados
  const borradores = {};   // texto sin enviar, por chat
  const tarjetas = {};     // tarjetas de retoma ya creadas (para no borrar lo que se está escribiendo)
  let firmaMensajes = "";
  let enviando = false;

  function el(tag, clase, texto){
    const e = document.createElement(tag);
    if(clase) e.className = clase;
    if(texto != null) e.textContent = texto;
    return e;
  }
  function boton(texto, clase, accion){
    const b = el("button", "btn btn-sm " + clase, texto);
    b.type = "button";
    b.addEventListener("click", function(){ accion(b); });
    return b;
  }
  const pesos = function(n){ return n == null ? "—" : "$" + Number(n).toLocaleString("es-CO"); };
  const hora = function(iso){
    return new Date(iso).toLocaleString("es-CO", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
  };
  const nombreDe = function(c){ return c.nombre || "+" + c.wa_id; };
  const pendientesDe = function(waId){ return cotizaciones.filter(function(q){ return q.wa_id === waId; }); };
  const requiereAtencion = function(c){ return !!c.pendiente || pendientesDe(c.wa_id).length > 0; };

  /* ---------- Estructura fija ---------- */
  root.textContent = "";
  const barra = el("div", "chat-bar");
  const estado = el("p", "form-note chat-status");
  const btnAvisos = boton("Activar avisos", "btn-ghost", async function(){
    await Notification.requestPermission();
    pintarAvisos();
  });
  barra.append(estado, btnAvisos);

  const layout = el("div", "chat-layout");
  const lista = el("div", "chat-list");
  const detalle = el("div", "chat-detail");
  const vacio = el("p", "panel-empty chat-empty", "Elige un chat para ver la conversación.");
  const vista = el("div", "chat-view");
  vista.hidden = true;

  const cabecera = el("div", "chat-head");
  const retomas = el("div", "chat-quotes");
  const mensajes = el("div", "chat-messages");
  const aviso = el("p", "form-note chat-window");
  const form = el("form", "chat-reply");
  const caja = el("textarea");
  caja.rows = 2;
  caja.placeholder = "Escribe como asesor…";
  caja.setAttribute("aria-label", "Respuesta para el cliente");
  const btnEnviar = el("button", "btn btn-sm btn-primary", "Enviar");
  btnEnviar.type = "submit";
  form.append(caja, btnEnviar);
  vista.append(cabecera, retomas, mensajes, aviso, form);
  detalle.append(vacio, vista);
  layout.append(lista, detalle);
  root.append(barra, layout);

  caja.addEventListener("input", function(){ if(abierto) borradores[abierto] = caja.value; });
  form.addEventListener("submit", async function(e){
    e.preventDefault();
    const waId = abierto;
    const texto = caja.value.trim();
    if(!waId || !texto || enviando) return;
    enviando = true; // el refresco automático no debe reactivar el botón a medio envío
    if(await accion({ accion: "responder", wa_id: waId, texto: texto }, btnEnviar)){
      delete borradores[waId];
      if(abierto === waId) caja.value = "";
    }
    enviando = false;
    pintarAbierto();
  });

  function pintarAvisos(){
    btnAvisos.hidden = !("Notification" in window) || Notification.permission !== "default";
  }

  /* ---------- Acciones ---------- */
  async function accion(body, btn){
    btn.disabled = true;
    let mensaje = "";
    try{
      const { error } = await db.functions.invoke("whatsapp-panel", { body: body });
      if(error){
        const detalleError = error.context && error.context.json ? await error.context.json().catch(function(){ return null; }) : null;
        mensaje = (detalleError && detalleError.error) || "No se pudo completar la acción.";
      }
    }catch(err){
      mensaje = "No hay conexión. Inténtalo de nuevo.";
    }
    btn.disabled = false;
    if(mensaje) alert(mensaje);
    await refrescar();
    return !mensaje;
  }

  /* ---------- Lista ---------- */
  function pintarLista(){
    const orden = chats.slice().sort(function(a, b){
      return (requiereAtencion(b) - requiereAtencion(a)) || (Date.parse(b.updated_at) - Date.parse(a.updated_at));
    });
    lista.textContent = "";
    if(!orden.length) lista.append(el("p", "panel-empty", "Todavía no ha escrito nadie."));
    orden.forEach(function(c){
      const item = el("button", "chat-item" + (c.wa_id === abierto ? " active" : "") + (requiereAtencion(c) ? " alerta" : ""));
      item.type = "button";
      const arriba = el("span", "chat-item-top");
      arriba.append(el("strong", null, nombreDe(c)), el("span", "chat-time", hora(c.updated_at)));
      const abajo = el("span", "chat-item-tags");
      if(pendientesDe(c.wa_id).length) abajo.append(el("span", "chat-tag alerta", "Aprobar retoma"));
      if(c.pendiente) abajo.append(el("span", "chat-tag alerta", MOTIVOS[c.pendiente] || c.pendiente));
      abajo.append(el("span", "chat-tag", c.modo === "humano" ? "Atiende una persona" : "Atiende el bot"));
      item.append(arriba, abajo);
      item.addEventListener("click", function(){ abrir(c.wa_id); });
      lista.append(item);
    });
  }

  /* ---------- Conversación ---------- */
  function pintarCabecera(c){
    cabecera.textContent = "";
    const info = el("div", "chat-head-info");
    info.append(el("strong", null, nombreDe(c)), el("span", "chat-time", "+" + c.wa_id));
    if(c.pendiente === "asesor" && c.motivo) info.append(el("span", "chat-reason", "Motivo: " + c.motivo));
    const acciones = el("div", "panel-actions");
    const volver = boton("← Chats", "btn-ghost chat-back", cerrar);
    acciones.append(volver);
    if(c.modo === "humano"){
      acciones.append(boton("Devolver al bot", "btn-primary", function(b){ accion({ accion: "devolver", wa_id: c.wa_id }, b); }));
    }else{
      acciones.append(boton("Tomar el chat", "btn-primary", function(b){ accion({ accion: "tomar", wa_id: c.wa_id }, b); }));
    }
    if(c.pendiente) acciones.append(boton("Marcar atendido", "btn-ghost", function(b){ accion({ accion: "atendido", wa_id: c.wa_id }, b); }));
    cabecera.append(info, acciones);

    const cerrada = !c.ultimo_cliente_at || Date.now() - Date.parse(c.ultimo_cliente_at) > VENTANA;
    aviso.textContent = cerrada
      ? "Pasaron más de 24 horas desde su último mensaje: WhatsApp no deja escribirle hasta que vuelva a escribir."
      : (c.modo === "humano" ? "El bot está callado en este chat." : "El bot está contestando este chat. Si escribes tú, deja de hacerlo.");
    caja.disabled = cerrada;
    btnEnviar.disabled = cerrada || enviando;
  }

  function crearTarjeta(q){
    const card = el("div", "chat-quote");
    card.append(el("strong", null, "Retoma por aprobar: " + [q.marca, q.linea, q.version, q.modelo].filter(Boolean).join(" ")));
    const datos = [];
    if(q.kilometraje != null) datos.push(Number(q.kilometraje).toLocaleString("es-CO") + " km");
    if(q.observaciones) datos.push("Estado: " + q.observaciones);
    if(datos.length) card.append(el("p", null, datos.join(" · ")));
    card.append(el("p", "chat-calc", q.precio_nuevo == null
      ? "No hay precio de carro nuevo cargado: escribe tú el valor."
      : "0 km: " + pesos(q.precio_nuevo) + " · Fórmula: " + pesos(q.valor_retoma)));

    const campos = el("div", "chat-quote-fields");
    function campo(texto, valor){
      const label = el("label", null, texto);
      const input = el("input");
      input.type = "number";
      input.inputMode = "numeric";
      input.step = "100000";
      if(valor != null) input.value = valor;
      label.append(input);
      campos.append(label);
      return input;
    }
    const desde = campo("Desde", q.rango_desde);
    const hasta = campo("Hasta", q.rango_hasta);
    const botones = el("div", "panel-actions");
    botones.append(
      boton("Aprobar y enviar", "btn-primary", function(b){
        const d = Number(desde.value), h = Number(hasta.value);
        if(!d || !h){ alert("Escribe los dos valores."); return; }
        if(!confirm("Se le enviará al cliente: " + pesos(d) + " a " + pesos(h) + ". ¿Continuar?")) return;
        accion({ accion: "aprobar_retoma", cotizacion_id: q.id, desde: d, hasta: h }, b);
      }),
      boton("Descartar", "btn-ghost", function(b){
        if(!confirm("¿Descartar esta cotización? Al cliente no se le envía nada.")) return;
        accion({ accion: "descartar_retoma", cotizacion_id: q.id }, b);
      })
    );
    card.append(campos, botones);
    return card;
  }

  function pintarRetomas(){
    const mias = pendientesDe(abierto);
    const nodos = mias.map(function(q){ return tarjetas[q.id] || (tarjetas[q.id] = crearTarjeta(q)); });
    const igual = nodos.length === retomas.children.length &&
      nodos.every(function(n, i){ return retomas.children[i] === n; });
    if(!igual) retomas.replaceChildren.apply(retomas, nodos);
  }

  function pintarMensajes(filas){
    const firma = abierto + ":" + filas.length + ":" + (filas.length ? filas[filas.length - 1].id : "");
    if(firma === firmaMensajes) return;
    firmaMensajes = firma;
    mensajes.textContent = "";
    filas.forEach(function(m){
      const quien = m.role === "user" ? "cliente" : (m.autor === "asesor" ? "asesor" : "bot");
      const burbuja = el("div", "chat-msg " + quien);
      const autor = quien === "cliente" ? "Cliente" : (quien === "bot" ? "Bot" : (m.enviado_por || "Asesor"));
      burbuja.append(el("span", "chat-msg-meta", autor + " · " + hora(m.created_at)));
      (m.fotos || []).forEach(function(url){
        const img = el("img");
        img.src = url;
        img.alt = "Foto enviada por el bot";
        img.loading = "lazy";
        burbuja.append(img);
      });
      burbuja.append(el("span", "chat-msg-text", m.content));
      mensajes.append(burbuja);
    });
    mensajes.scrollTop = mensajes.scrollHeight;
  }

  async function cargarMensajes(){
    const waId = abierto;
    if(!waId) return;
    const { data, error } = await db.from("whatsapp_messages")
      .select("id,role,autor,enviado_por,content,fotos,created_at")
      .eq("wa_id", waId)
      .order("id", { ascending: false })
      .limit(200);
    if(error || waId !== abierto) return; // ya se abrió otro chat
    pintarMensajes(data.slice().reverse());
  }

  function pintarAbierto(){
    const c = chats.find(function(x){ return x.wa_id === abierto; });
    vista.hidden = !c;
    vacio.hidden = !!c;
    layout.classList.toggle("open", !!c);
    if(!c) return;
    pintarCabecera(c);
    pintarRetomas();
  }

  function abrir(waId){
    abierto = waId;
    firmaMensajes = "";
    mensajes.textContent = "";
    caja.value = borradores[waId] || "";
    pintarLista();
    pintarAbierto();
    cargarMensajes();
  }
  function cerrar(){
    abierto = null;
    pintarLista();
    pintarAbierto();
  }

  /* ---------- Avisos ---------- */
  function avisarNuevos(){
    const actuales = new Set();
    chats.forEach(function(c){
      if(c.pendiente) actuales.add(c.wa_id + ":" + c.pendiente);
    });
    cotizaciones.forEach(function(q){ actuales.add("retoma:" + q.id); });

    const total = chats.filter(requiereAtencion).length;
    if(badge){ badge.textContent = total; badge.hidden = !total; }
    document.title = (total ? "(" + total + ") " : "") + tituloBase;

    const hayNuevo = conocidos && Array.from(actuales).some(function(k){ return !conocidos.has(k); });
    conocidos = actuales;
    if(hayNuevo && "Notification" in window && Notification.permission === "granted"){
      try{ new Notification("Te Compro Tu Auto", { body: "Hay un chat de WhatsApp esperándote.", tag: "chats" }); }
      catch(err){ /* algunos navegadores de celular no lo permiten */ }
    }
  }

  /* ---------- Carga ---------- */
  let cargando = null;
  function refrescar(){
    // Si ya hay una carga en curso, se hace otra al terminar (lo que se pidió después puede no venir en ella).
    if(cargando) return cargando.then(function(){ return refrescar(); });
    cargando = cargar().finally(function(){ cargando = null; });
    return cargando;
  }
  async function cargar(){
    try{
      const [conv, retom] = await Promise.all([
        db.from("whatsapp_conversations")
          .select("wa_id,nombre,modo,pendiente,motivo,ultimo_cliente_at,updated_at")
          .not("ultimo_cliente_at", "is", null) // solo chats donde el cliente ha escrito desde que está el bot
          .order("updated_at", { ascending: false })
          .limit(200),
        db.from("retoma_cotizaciones")
          .select("id,wa_id,marca,linea,version,modelo,kilometraje,observaciones,precio_nuevo,valor_retoma,rango_desde,rango_hasta")
          .eq("estado", "pendiente")
          .order("id", { ascending: true })
          .limit(200)
      ]);
      const error = conv.error || retom.error;
      if(error){
        estado.textContent = "No se pudieron cargar los chats. Si es la primera vez, falta correr supabase-chats.sql. (" + error.message + ")";
        return;
      }
      chats = conv.data;
      cotizaciones = retom.data;
      estado.textContent = "Se actualiza solo. Los avisos solo llegan mientras tengas el panel abierto.";
      avisarNuevos();
      pintarLista();
      pintarAbierto();
      await cargarMensajes();
    }catch(err){
      estado.textContent = "Sin conexión. Reintentando…";
    }
  }

  pintarAvisos();
  refrescar();
  setInterval(refrescar, REFRESCO);
  return { refrescar: refrescar };
}
