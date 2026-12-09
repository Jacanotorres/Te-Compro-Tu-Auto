-- Te Compro Tu Auto — campos nuevos de vehículos y del formulario "Vende tu carro" (2026-11)
-- Ejecutar UNA vez: Supabase -> SQL Editor -> New query -> pegar todo -> Run.
-- Debe decir "Success. No rows returned".
-- (En la dirección del navegador debe aparecer dwtfuvnlogpzvrcgvbpe, el proyecto de Te Compro Tu Auto.)

-- 1. Vehículos: transmisión y accesorios/descripción.
--    El SOAT y la tecnomecánica ya existían; ahora el panel los guarda como fecha
--    "AAAA-MM-DD" (los datos viejos con "AAAA/MM/DD", "VENCIDO" o "N/A" siguen funcionando).
alter table public.vehicles
  add column if not exists transmision text,
  add column if not exists descripcion text;

-- 2. Formulario "Vende tu carro": transmisión y color.
alter table public.vende_tu_carro
  add column if not exists transmision text,
  add column if not exists color text;
