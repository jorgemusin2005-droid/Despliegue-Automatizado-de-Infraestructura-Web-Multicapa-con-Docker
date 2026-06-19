# Troubleshooting

This guide covers the most common local operations for the Dockerized Task Manager stack.

## Start The Environment

From the repository root:

```powershell
docker compose up --build -d
```

Or using the helper script:

```powershell
.\infrastructure\scripts\manage.ps1 up
```

If Windows blocks PowerShell scripts because of the local execution policy, run the helper with:

```powershell
powershell -ExecutionPolicy Bypass -File .\infrastructure\scripts\manage.ps1 up
```

## Check Container Status

```powershell
docker compose ps -a
```

Using the helper script:

```powershell
.\infrastructure\scripts\manage.ps1 ps
```

Expected healthy services:

- `database`: healthy
- `cache`: healthy
- `backend-api`: running or healthy
- `frontend`: running or healthy
- `reverse-proxy`: running and publishing port `80`

## View Logs

Follow all service logs:

```powershell
docker compose logs -f --tail=100
```

Follow specific services:

```powershell
docker compose logs -f --tail=100 reverse-proxy
docker compose logs -f --tail=100 backend-api
docker compose logs -f --tail=100 frontend
docker compose logs -f --tail=100 database
docker compose logs -f --tail=100 cache
```

Using the helper script:

```powershell
.\infrastructure\scripts\manage.ps1 logs
.\infrastructure\scripts\manage.ps1 logs backend-api
.\infrastructure\scripts\manage.ps1 logs reverse-proxy frontend
```

## Test The Application Through Nginx

The frontend should be accessed through the reverse proxy:

```powershell
curl.exe -i http://localhost/
```

The API should also be tested through the reverse proxy:

```powershell
curl.exe -i http://localhost/api/tasks
```

Expected API response:

- HTTP status: `200 OK`
- Content type: `application/json`
- Body includes `source` and `data`

Example:

```json
{
  "source": "postgres",
  "data": []
}
```

On the second request, `source` may become `redis` because the backend caches task data for a short time.

## Browser Checks

Open:

```text
http://localhost/
```

If the page does not render, open DevTools with `F12` and check:

- `Console`: JavaScript errors, failed fetches, or MIME type errors.
- `Network`: `GET /`, `GET /assets/...js`, and `GET /api/tasks`.

Expected network results:

- `/`: `200`, `text/html`
- `/assets/...js`: `200`, `application/javascript`
- `/api/tasks`: `200`, `application/json`

## Nginx Read-Only Config Warning

You may see this log line in `reverse-proxy`:

```text
can not modify /etc/nginx/conf.d/default.conf (read-only file system?)
```

This is expected. The Compose file mounts `infrastructure/nginx/default.conf` with `:ro` so the container cannot modify the proxy configuration at runtime. This is intentional and does not affect operability as long as Nginx continues with:

```text
Configuration complete; ready for start up
```

## Common Failure Patterns

### `502 Bad Gateway` On `/api/tasks`

Nginx can reach the frontend, but cannot reach `backend-api:3000`.

Check:

```powershell
docker compose ps -a
docker compose logs -f --tail=100 backend-api reverse-proxy
```

### API Returns `500`

The backend is running, but it failed while reading PostgreSQL or Redis.

Check:

```powershell
docker compose logs -f --tail=100 backend-api database cache
```

### Browser Shows HTML Instead Of JSON For `/api/tasks`

The request is being routed to the frontend instead of the backend.

Check:

```powershell
docker compose config
Get-Content .\infrastructure\nginx\default.conf
```

The Nginx config must include:

```nginx
location /api/ {
    proxy_pass http://backend_upstream;
}
```

### Reset Local Data

This removes containers and named volumes, including PostgreSQL data:

```powershell
docker compose down --volumes --remove-orphans
```

Using the helper script:

```powershell
.\infrastructure\scripts\manage.ps1 clean
```

The database seed script will run again the next time the database volume is created.
