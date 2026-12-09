/* =========================================================
   Te Compro Tu Auto — acceso a los datos (Supabase)
   Reemplaza los arreglos estáticos VEHICLES/TEAM/HAPPY_CLIENTS
   de data.js: ahora el inventario, el equipo y los clientes
   felices se leen (y se administran desde panel.html) en Supabase.
   ========================================================= */

/* Convierte una fila de la tabla "vehicles" (+ sus vehicle_photos)
   al mismo formato de objeto que usaban catalog.js y vehiculo.js
   cuando los vehículos vivían en el arreglo VEHICLES. */
function normalizeVehicle(row){
  const fotos = (row.vehicle_photos || [])
    .slice()
    .sort(function(a, b){ return a.posicion - b.posicion; })
    .map(function(p){ return p.url; });
  return {
    id: row.id,
    marca: row.marca,
    linea: row.linea,
    version: row.version,
    modelo: row.modelo,
    precio: row.precio,
    precioAnterior: row.precio_anterior,
    km: row.km,
    combustible: row.combustible,
    color: row.color,
    cilindraje: row.cilindraje,
    transmision: row.transmision || "",
    descripcion: row.descripcion || "",
    placa: row.placa,
    soatVence: row.soat_vence,
    tecnoVence: row.tecno_vence,
    destacado: row.destacado,
    oportunidad: row.oportunidad,
    fechaIngreso: row.fecha_ingreso,
    fotos: fotos
  };
}

/* El inventario se pide una sola vez por carga de página (el inicio lo
   usa en varias secciones). El panel pasa force=true para ver cambios. */
let vehiclesPromise = null;
function fetchVehicles(force){
  if(!vehiclesPromise || force){
    vehiclesPromise = (async function(){
      const { data, error } = await supabaseClient
        .from("vehicles")
        .select("*, vehicle_photos(url, posicion)")
        .order("fecha_ingreso", { ascending: false });
      if(error){
        console.error("Error cargando el inventario:", error);
        return [];
      }
      return data.map(normalizeVehicle);
    })();
  }
  return vehiclesPromise;
}

async function fetchVehicleById(id){
  const { data, error } = await supabaseClient
    .from("vehicles")
    .select("*, vehicle_photos(url, posicion)")
    .eq("id", id)
    .maybeSingle();
  if(error || !data){
    if(error) console.error("Error cargando el vehículo:", error);
    return null;
  }
  return normalizeVehicle(data);
}

async function fetchTeam(){
  const { data, error } = await supabaseClient
    .from("team")
    .select("*")
    .order("orden", { ascending: true });
  if(error){
    console.error("Error cargando el equipo:", error);
    return [];
  }
  return data;
}

async function fetchHappyClients(){
  const { data, error } = await supabaseClient
    .from("happy_clients")
    .select("*")
    .order("orden", { ascending: true });
  if(error){
    console.error("Error cargando clientes felices:", error);
    return [];
  }
  return data.map(function(c){ return { foto: c.foto }; });
}

async function fetchGallery(){
  const { data, error } = await supabaseClient
    .from("gallery")
    .select("*")
    .order("orden", { ascending: true });
  if(error){
    console.error("Error cargando la galería:", error);
    return [];
  }
  return data;
}

/* ---------- Inmuebles (casas, apartamentos, lotes, locales, fincas) ---------- */
function normalizeProperty(row){
  const fotos = (row.property_photos || [])
    .slice()
    .sort(function(a, b){ return a.posicion - b.posicion; })
    .map(function(p){ return p.url; });
  return {
    id: row.id,
    tipo: row.tipo,
    operacion: row.operacion,
    titulo: row.titulo,
    descripcion: row.descripcion,
    ciudad: row.ciudad,
    barrio: row.barrio,
    direccion: row.direccion,
    precio: row.precio,
    administracion: row.administracion,
    area: row.area_m2 === null ? null : Number(row.area_m2),
    areaConstruida: row.area_construida_m2 === null ? null : Number(row.area_construida_m2),
    habitaciones: row.habitaciones,
    banos: row.banos,
    parqueaderos: row.parqueaderos,
    estrato: row.estrato,
    destacado: row.destacado,
    fechaPublicacion: row.fecha_publicacion,
    fotos: fotos
  };
}

let propertiesPromise = null;
function fetchProperties(force){
  if(!propertiesPromise || force){
    propertiesPromise = (async function(){
      const { data, error } = await supabaseClient
        .from("properties")
        .select("*, property_photos(url, posicion)")
        .order("fecha_publicacion", { ascending: false });
      if(error){
        console.error("Error cargando los inmuebles:", error);
        return [];
      }
      return data.map(normalizeProperty);
    })();
  }
  return propertiesPromise;
}

async function fetchPropertyById(id){
  const { data, error } = await supabaseClient
    .from("properties")
    .select("*, property_photos(url, posicion)")
    .eq("id", id)
    .maybeSingle();
  if(error || !data){
    if(error) console.error("Error cargando el inmueble:", error);
    return null;
  }
  return normalizeProperty(data);
}
