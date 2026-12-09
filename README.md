# Task Manager Multicapa con Docker

[![DevSecOps](https://github.com/jorgemusin2005-droid/Despliegue-Automatizado-de-Infraestructura-Web-Multicapa-con-Docker/actions/workflows/devsecops.yml/badge.svg)](https://github.com/jorgemusin2005-droid/Despliegue-Automatizado-de-Infraestructura-Web-Multicapa-con-Docker/actions/workflows/devsecops.yml)

![Docker](https://img.shields.io/badge/Docker-Compose-blue)
![License](https://img.shields.io/badge/License-MIT-lightgrey)

Proyecto DevOps de referencia que despliega un **Task Manager multicapa** con React, Node.js, PostgreSQL, Redis y Nginx sobre Docker Compose.  
El objetivo es demostrar habilidades reales en contenerizacion, redes TCP/IP, hardening basico, automatizacion local y validacion CI/CD.

## Arquitectura Del Sistema

```mermaid
flowchart LR
    user[Usuario / Navegador]

    subgraph public_net[public_net]
        nginx[Nginx Reverse Proxy<br/>Puerto expuesto: 80]
    end

    subgraph app_net[app_net]
        frontend[Frontend<br/>React + Vite + Nginx interno]
        backend[Backend API<br/>Node.js + Express<br/>Puerto interno: 3000]
    end

    subgraph data_net[data_net - internal]
        redis[(Redis<br/>Cache)]
        postgres[(PostgreSQL<br/>Volumen persistente)]
    end

    user -->|HTTP :80| nginx
    nginx -->|/| frontend
    nginx -->|/api/*| backend
    backend -->|TCP 6379| redis
    backend -->|TCP 5432| postgres
```

La unica entrada publica es Nginx. El frontend y el backend viven en la red de aplicacion, mientras que PostgreSQL y Redis quedan aislados en una red interna sin puertos publicados al host.

## Tech Stack

- **Frontend:** React, Vite, Nginx Alpine
- **Backend:** Node.js, Express, PostgreSQL client `pg`, Redis client
- **Data layer:** PostgreSQL, Redis
- **Reverse proxy:** Nginx
- **Orquestacion:** Docker Compose
- **Automatizacion:** PowerShell helper script
- **CI/CD:** GitHub Actions

## Decisiones Tecnicas Y DevOps

### Aislamiento De Redes Y Puertos

El proyecto separa la comunicacion en tres redes Docker:

- `public_net`: expone solo el reverse proxy hacia el host.
- `app_net`: conecta Nginx con frontend y backend.
- `data_net`: red interna para PostgreSQL y Redis.

PostgreSQL y Redis no publican puertos al host. Solo el backend puede acceder a la capa de datos, reduciendo la superficie de ataque y reflejando una arquitectura multicapa real.

### Imagenes Optimizadas Y Usuarios Sin Privilegios

El frontend usa un build multi-stage: Node.js compila la aplicacion y Nginx Alpine sirve unicamente los assets estaticos generados.  
El backend se ejecuta con el usuario no privilegiado `node`, evitando correr la aplicacion como `root` dentro del contenedor.

### Healthchecks Y Arranque Condicional

Los servicios criticos incluyen healthchecks:

- PostgreSQL: `pg_isready`
- Redis: `redis-cli ping`
- Backend: endpoint `/health`
- Frontend: prueba HTTP contra el Nginx interno

El backend usa `depends_on` con `condition: service_healthy` para esperar a que PostgreSQL y Redis esten listos antes de arrancar.

### Persistencia Y Configuracion Segura

PostgreSQL usa un volumen nombrado para preservar datos entre reinicios.  
La configuracion de Nginx se monta como solo lectura (`:ro`), evitando cambios accidentales dentro del contenedor. El aviso de Nginx sobre no poder modificar `default.conf` es esperado y esta documentado en [docs/troubleshooting.md](docs/troubleshooting.md).

## Quickstart

### 1. Clonar El Repositorio

```powershell
git clone <URL_DEL_REPOSITORIO>
cd Despliegue-Automatizado-de-Infraestructura-Web-Multicapa-con-Docker
```

### 2. Crear El Archivo De Entorno

```powershell
Copy-Item .env.example .env
```

En Linux/macOS:

```bash
cp .env.example .env
```

### 3. Levantar El Entorno Con El Helper De PowerShell

```powershell
powershell -ExecutionPolicy Bypass -File .\infrastructure\scripts\manage.ps1 up
```

Configura `POSTGRES_PASSWORD` en `.env` antes de iniciar el stack.

### 4. Alternativa Con Docker Compose

```powershell
docker compose up --build -d
```

### 5. Verificar El Estado

```powershell
docker compose ps -a
```

Esperado:

- `database`: healthy
- `cache`: healthy
- `backend-api`: healthy
- `frontend`: healthy
- `reverse-proxy`: running

### 6. Probar La Aplicacion

Frontend:

```text
http://localhost/
```

API via Nginx:

```powershell
curl.exe -i http://localhost/api/tasks
```

Respuesta esperada:

```json
{
  "source": "postgres",
  "data": [
    {
      "id": 1,
      "title": "Prepare Docker infrastructure",
      "status": "in_progress",
      "username": "jdoe"
    }
  ]
}
```

En llamadas posteriores, `source` puede cambiar a `redis` porque el backend cachea temporalmente las tareas.

## Comandos Utiles

Con PowerShell:

```powershell
powershell -ExecutionPolicy Bypass -File .\infrastructure\scripts\manage.ps1 ps
powershell -ExecutionPolicy Bypass -File .\infrastructure\scripts\manage.ps1 logs
powershell -ExecutionPolicy Bypass -File .\infrastructure\scripts\manage.ps1 down
powershell -ExecutionPolicy Bypass -File .\infrastructure\scripts\manage.ps1 clean
```

Con Docker Compose:

```powershell
docker compose logs -f --tail=100
docker compose logs -f --tail=100 backend-api reverse-proxy
docker compose down
docker compose down --volumes --remove-orphans
```

## CI/CD

El workflow [ci.yml](.github/workflows/ci.yml) se ejecuta en `push` y `pull_request` hacia `main`.

El pipeline:

1. Valida la sintaxis de Docker Compose con `docker compose config`.
2. Construye la imagen del backend.
3. Construye la imagen del frontend.

No publica imagenes en registros externos; actua como validacion de integracion y build.

## Estructura Del Proyecto

```text
.
|-- apps/
|   |-- backend/
|   |   |-- Dockerfile
|   |   |-- package.json
|   |   `-- src/
|   |       |-- db/
|   |       |-- services/
|   |       `-- server.js
|   `-- frontend/
|       |-- Dockerfile
|       |-- package.json
|       |-- vite.config.js
|       `-- src/
|           |-- App.jsx
|           `-- main.jsx
|-- infrastructure/
|   |-- nginx/
|   |   `-- default.conf
|   |-- postgres/
|   |   `-- init.sql
|   `-- scripts/
|       `-- manage.ps1
|-- docs/
|   `-- troubleshooting.md
|-- .github/
|   `-- workflows/
|       `-- ci.yml
|-- .env.example
|-- docker-compose.yml
`-- README.md
```

## Documentacion Operativa

Para diagnostico local, logs, pruebas HTTP y errores comunes, revisa:

- [docs/troubleshooting.md](docs/troubleshooting.md)


## Security Considerations

Completa `POSTGRES_PASSWORD` con un valor único. Cambiar la variable no rota una contraseña en un volumen PostgreSQL ya inicializado. Adminer escucha sólo en loopback. El proxy publica HTTP para la demostración y necesita TLS y control de acceso antes de exponer la API de tareas.
