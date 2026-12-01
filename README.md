# Web — Control de Laboratorios UTR

Interfaz React + Vite para consumir la API compartida del sistema.

## Instalación

```bash
npm ci
npm run dev
```

Ejecuta los comandos desde la raíz de este repositorio. Si `.env` todavía no existe, créalo copiando `.env.example`; después configura `VITE_API_URL` y `VITE_API_APP_TOKEN`. Para el proyecto C2, usa el token del archivo `seed-output-equipo-c2.json`; no lo agregues al repositorio. La app inicia en modo API (`VITE_DEMO_AUTH=false`).

## Build de producción

```bash
npm run build
npm run preview
```

La aplicación incluye login, registro, laboratorio con asignación modal, sesión activa, liberación de equipo y panel administrativo protegido por rol.
