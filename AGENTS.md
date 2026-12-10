# AGENTS.md — Contexto de Arquitectura (RifaFugaz)

- **Stack:** React + Vite (JSX), Tailwind CSS v4 (`@tailwindcss/vite`), Supabase (PostgreSQL, Auth, Storage), desplegado en Vercel.
- **Autenticación:** Registro público deshabilitado. El login normaliza el nombre de usuario a minúsculas y concatena `@rifafugaz.com` si no contiene `@`.
- **Modo Demo (`demo@rifafugaz.com`):** Máximo 1 sorteo activo de hasta 50 números, clonación oculta, subida de imágenes a `comprobantes-loteria` bloqueada en frontend y RLS. La base se reinicia diariamente a las 04:00 UTC vía `pg_cron` (`public.reset_entorno_demo()`).
- **Base de Datos (`public`):** `sorteos`, `premios`, `participantes`, `numeros_asignados` (solo se persisten números ocupados; los libres se calculan entre `numero_inicio` y `numero_fin`).
- **Reglas de Sorteo:**
  - *Bolillero:* Aleatoriedad criptográfica (`crypto.getRandomValues()`), sin repetición de boleta.
  - *Quiniela Entre Ríos:* Evaluación puesto por puesto. Si el número extraído está libre/impago se salta al siguiente puesto; si un número vendido vuelve a salir en un puesto inferior, gana también el siguiente premio.
- **Flyers:** Renderizados 100% client-side en HTML5 Canvas (1080×1920 PNG) sin mostrar nombres de compradores.
