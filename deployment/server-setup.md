# IONOS Ubuntu VPS setup

Target: 2 vCPU, 2 GB RAM, 90 GB NVMe. Only Caddy and the app stay running.
PostgreSQL remains hosted and Redis is not used.

## 1. Secure the server

Log in once as root, create a deployment user, and add your public SSH key:

```bash
adduser deploy
usermod -aG sudo deploy
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
nano /home/deploy/.ssh/authorized_keys
chown deploy:deploy /home/deploy/.ssh/authorized_keys
chmod 600 /home/deploy/.ssh/authorized_keys
```

Open a second terminal and confirm key login works before changing SSH. Then set:

```text
# /etc/ssh/sshd_config.d/99-hardening.conf
PasswordAuthentication no
PermitRootLogin no
PubkeyAuthentication yes
```

Validate and reload:

```bash
sudo sshd -t
sudo systemctl reload ssh
sudo apt update && sudo apt upgrade -y
sudo apt install -y ufw ca-certificates curl
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 443/udp
sudo ufw --force enable
```

Do not open PostgreSQL, Redis, or port 3000.

## 2. Add 2 GB swap

Check first:

```bash
swapon --show
free -h
```

If there is no existing swap, create it:

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
printf 'vm.swappiness=10\nvm.vfs_cache_pressure=50\n' | sudo tee /etc/sysctl.d/99-talablink.conf
sudo sysctl --system
```

Verify with `swapon --show`. Swap prevents build-time out-of-memory failures; it is not
a substitute for monitoring sustained RAM pressure.

## 3. Install Docker

Use Docker's official Ubuntu repository:

```bash
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker deploy
```

Log out and back in, then verify `docker compose version`.

## 4. Deploy

Take an IONOS snapshot before major changes. Then:

```bash
git clone YOUR_REPOSITORY_URL talablink
cd talablink
cp deployment/.env.production.example deployment/.env.production
nano deployment/.env.production
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production run --rm schema-tool
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production up -d --build
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production ps
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production logs --tail=100 app caddy
```

The schema command is explicit and never runs on app startup. Do not run `db:seed` in
production because it creates known demo credentials.

Test `https://YOUR_DOMAIN`, seller/rep/admin login, an upload, and a public catalog.
Run `sh deployment/backup-db.sh` after the first successful deployment and before every
schema change.
