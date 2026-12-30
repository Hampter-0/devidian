# Putting Devidian on a server

You need a Linux server with [Docker](https://docs.docker.com/engine/install/) and a domain. One server can run more than one Devidian, such as one for your team and one to try new versions.

## 1. Devidian

Every Devidian gets a folder of its own with two files:

```sh
sudo mkdir -p /srv/devidian && sudo chown "$USER" /srv/devidian && cd /srv/devidian
curl -fLO https://raw.githubusercontent.com/Hampter-0/devidian/main/docker-compose.prod.yml
cat > .env <<EOF
COMPOSE_FILE=docker-compose.prod.yml
COMPOSE_PROJECT_NAME=devidian
DEVIDIAN_IMAGE=ghcr.io/hampter-0/devidian:latest
DEVIDIAN_BIND=127.0.0.1
DEVIDIAN_PORT=3000
APP_URL=https://app.example.com
POSTGRES_PASSWORD=$(openssl rand -hex 16)
AUTH_SECRET=$(openssl rand -base64 32)
EOF
chmod 600 .env
docker compose pull && docker compose up -d
```

`DEVIDIAN_IMAGE` says which version runs:

| Tag      | What you get                                  |
| -------- | --------------------------------------------- |
| `latest` | The newest release                            |
| `1.2`    | The newest release of 1.2                     |
| `1.2.3`  | Exactly that release                          |
| `main`   | Every change right away, to try things out on |

For a second Devidian, use another folder, `COMPOSE_PROJECT_NAME`, `DEVIDIAN_PORT` and `APP_URL`. Each one has its own database, files and secrets.

## 2. The domain and HTTPS

Point the domain at the server with an `A` record (and `AAAA` for IPv6), and let ports 80 and 443 through the firewall. [`deploy/`](../deploy) has a setup with [Caddy](https://caddyserver.com):

```sh
sudo mkdir -p /srv/proxy/certs && sudo chown -R "$USER" /srv/proxy && cd /srv/proxy
curl -fLO https://raw.githubusercontent.com/Hampter-0/devidian/main/deploy/docker-compose.yml
curl -fLO https://raw.githubusercontent.com/Hampter-0/devidian/main/deploy/Caddyfile
```

Put your own domains in `Caddyfile`, remove the block you don't need, and run `docker compose up -d`. After a later change: `docker compose exec caddy caddy reload --config /etc/caddy/Caddyfile`.

Another reverse proxy works too. It has to pass on WebSockets for `/api/live` and allow uploads as big as `MAX_UPLOAD_MB`.

### Behind Cloudflare

With the orange cloud on, visitors reach Cloudflare and Cloudflare reaches your server:

1. In Cloudflare, go to **SSL/TLS > Origin Server**, create a certificate and save it as `certs/origin.pem` and `certs/origin.key` in `/srv/proxy`. Run `chmod 600 certs/origin.key`.
2. Set **SSL/TLS > Overview** to **Full (strict)**.
3. Use the second block of the `Caddyfile`.
4. Let only [the addresses of Cloudflare](https://www.cloudflare.com/ips/) reach ports 80 and 443. Otherwise someone can go around it and pretend to have another IP address.

Cloudflare has a limit of its own for uploads, 100 MB on the free plan.

## 3. The first start

Open your domain and follow the setup. It asks for the code in `docker compose logs devidian`. The [README](../README.md#running-with-docker) has the other settings, such as email and backups.

## Updating

**Settings > Updates** shows admins the installed and the newest version, what is new, and this command:

```sh
cd /srv/devidian && docker compose pull && docker compose up -d --wait
```

The database is brought up to date at the start. Going back to an older version needs [a backup](../README.md#backups) from before the update.

## Staging that follows main

The `Staging` workflow publishes the `main` image on every change. It also updates a server when the repository has these secrets under **Settings > Secrets and variables > Actions**:

| Secret                    | Value                                                         |
| ------------------------- | ------------------------------------------------------------- |
| `STAGING_SSH_HOST`        | Address of the server                                         |
| `STAGING_SSH_USER`        | A user that may run Docker                                    |
| `STAGING_SSH_KEY`         | Private key of that user, made only for this                  |
| `STAGING_SSH_KNOWN_HOSTS` | What `ssh-keyscan <server>` prints, after you checked the key |

It expects that Devidian in `/srv/devidian-staging`, with `DEVIDIAN_IMAGE=ghcr.io/hampter-0/devidian:main`.
