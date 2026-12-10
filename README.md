# RifaFugaz

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-Backend-3FCF8E?logo=supabase&logoColor=white)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-black?logo=vercel&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-blue.svg)

**Gestión de rifas simple, centralizada y pensada para usar desde el celular.**

RifaFugaz ayuda a organizadores de rifas personales a administrar en un solo lugar sus sorteos, números, participantes y pagos. Permite generar flyers listos para compartir en PNG vertical de **1080 × 1920**, y resolver ganadores mediante un bolillero con aleatoriedad criptográfica o con los resultados oficiales de la Quiniela de Entre Ríos.

## Características

- **Grilla interactiva mobile-first** para consultar números disponibles, reservados, pagados y libres.
- **Carga rápida por texto** para asignar varios números a un participante en una sola acción.
- **Relación participante–números 1:N**: una persona puede tener varios números y cada boleta conserva su propio estado de pago.
- **Seguimiento de cobros** con totales recaudados, pendientes y números libres.
- **Flyers en el navegador**: exportación client-side con HTML5 Canvas, sin depender de un servicio de generación de imágenes.
- **Resolución flexible**: bolillero usando `crypto.getRandomValues()` o carga manual de resultados de la Quiniela de Entre Ríos.
- **Resolución en cascada para Quiniela**: los números vacantes pasan al siguiente puesto; un número que vuelve a salir puede adjudicar el premio siguiente.
- **Modo demo aislado** con límite de un sorteo activo y 50 números, sin carga de comprobantes y con reinicio diario de sus datos.

## Arquitectura y modelo de datos

La aplicación es una SPA de React estática alojada en Vercel. El navegador se conecta directamente a Supabase usando la clave pública `anon`; PostgreSQL aplica las políticas RLS para separar los datos de cada organizador.

```text
┌────────────────────────┐        ┌───────────────────────────────┐
│ Navegador              │        │ Supabase                      │
│                        │  API   │                               │
│ React + Vite +         ├───────↔│ Auth · PostgreSQL · Storage   │
│ Tailwind CSS v4        │        │       (RLS)                    │
└───────────▲────────────┘        └───────────────────────────────┘
            │ despliegue
            │
      ┌─────┴─────┐
      │  Vercel   │
      │ hosting   │
      └───────────┘
```

Entidades principales:

```text
auth.users (organizador)
    │ 1
    └── N sorteos
            ├── 1 ── N premios
            ├── 1 ── N participantes ── 1 ── N números_asignados
            └── 1 ── N números_asignados
```

Cada sorteo pertenece a un organizador y agrupa premios, participantes y números asignados. Cada número asignado referencia tanto a su sorteo como a un participante; su estado de pago se registra individualmente. El detalle versionado de tablas, índices, RLS, Storage y reinicio demo está en [`supabase/schema.sql`](supabase/schema.sql).

## Instalación y desarrollo local

### Requisitos

- Node.js compatible con Vite 8.
- Un proyecto Supabase con Auth habilitado.
- npm.

### Pasos

1. Cloná el repositorio e instalá las dependencias:

   ```bash
   git clone https://github.com/JuanCollazoFiorotto/RF-RifaFugaz.git
   cd RF-RifaFugaz
   npm install
   ```

2. Creá tu archivo local de variables de entorno y completá las credenciales públicas del proyecto Supabase:

   ```bash
   cp .env.example .env.local
   ```

   ```dotenv
   VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
   VITE_SUPABASE_ANON_KEY=tu-clave-publica-anon
   ```

   `.env.local` está excluido de Git. No agregues claves `service_role` ni otros secretos al cliente.

3. En el **SQL Editor** del proyecto Supabase, ejecutá [`supabase/schema.sql`](supabase/schema.sql) para crear las tablas, políticas y el bucket. El script configura el reinicio demo diario; el proyecto debe permitir la extensión `pg_cron`.

4. Iniciá Vite:

   ```bash
   npm run dev
   ```

   Para validar la compilación de producción: `npm run build`.

## Acceso de demostración

El inicio de sesión es privado y **no hay registro público desde la aplicación**. Para probar el modo demo, usá la cuenta habilitada por el equipo:

| Campo | Acceso |
| --- | --- |
| Usuario | `demo` |
| Contraseña | Solicitar al responsable de la demo |

El modo demo permite como máximo **un sorteo activo de hasta 50 números**. No permite clonar sorteos ni subir comprobantes, y sus sorteos se eliminan diariamente. No uses datos personales o información de pagos reales en esta cuenta.

## Despliegue en Vercel

Importá el repositorio en Vercel, configurá `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` en las variables de entorno de los entornos que vayas a publicar y desplegá. El comando de build es `npm run build` y el directorio de salida de Vite es `dist`.

## Capturas

La carpeta [`docs/screenshots/`](docs/screenshots/) queda disponible para agregar capturas de la aplicación.
