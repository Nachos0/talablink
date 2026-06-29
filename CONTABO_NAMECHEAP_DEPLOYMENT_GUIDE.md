# Deploy TalabLink on a Contabo VPS with a Namecheap domain

This guide deploys this exact repository to an Ubuntu VPS. It is written for a
beginner and starts before the server is purchased.

At the end:

- `https://yourdomain.com` serves the site.
- `https://www.yourdomain.com` redirects to the main domain.
- Caddy obtains and renews HTTPS certificates automatically.
- Supabase hosts PostgreSQL.
- Cloudflare R2 stores uploaded images.
- Docker runs only the app and Caddy on the VPS.

Do not install PostgreSQL, Node.js, Nginx, or Redis on the VPS. Docker provides
everything the app needs.

## 0. Understand the setup

```text
Visitor
   |
   v
Namecheap DNS
   |
   v
Contabo VPS :80/:443
   |
   v
Caddy (HTTPS) ---> Next.js app ---> Supabase PostgreSQL
                              \---> private Cloudflare R2 bucket
```

The minimum practical VPS is 2 vCPU and 2 GB RAM. A 4 GB RAM VPS is more
comfortable for Docker builds. This guide adds 2 GB swap either way.

You need:

- A Contabo account and Ubuntu VPS
- A domain registered at Namecheap
- A Supabase project
- A Cloudflare account with an R2 bucket
- This project in a Git repository, normally GitHub
- A computer with PowerShell and an internet connection

Whenever this guide shows a value such as `YOUR_SERVER_IP`, replace the complete
value, including the capital letters. Do not type the angle brackets sometimes
shown by hosting dashboards.

## 1. Put the project on GitHub

Skip this section if the latest project is already in a GitHub repository.

### 1.1 Create an empty repository

1. Sign in to GitHub.
2. Select **New repository**.
3. Name it `talablink`.
4. Choose **Private**.
5. Do not add a README, `.gitignore`, or license because this project already
   contains its own files.
6. Select **Create repository**.

### 1.2 Push this project

Open PowerShell in the project directory:

```powershell
cd C:\Users\Administrator\Projects\3days_only
git status
```

Confirm that secret files are ignored:

```powershell
git check-ignore deployment/.env.production
```

It should print `deployment/.env.production` if that file exists. Never commit
`.env`, `.env.production`, database dumps, API keys, or passwords.

If this folder is not yet a Git repository:

```powershell
git init
git add .
git commit -m "Prepare production deployment"
git branch -M main
git remote add origin https://github.com/YOUR_GITHUB_USER/talablink.git
git push -u origin main
```

If it already has a Git remote:

```powershell
git add .
git commit -m "Prepare production deployment"
git push
```

If Git says there is nothing to commit, that is fine. If GitHub asks for a
password, use a GitHub personal access token, not the GitHub account password.

## 2. Prepare Supabase PostgreSQL

Skip project creation if the current Supabase database already contains the
site's real data.

1. Sign in to Supabase and create or open the project.
2. Save the database password in a password manager.
3. In the project dashboard, select **Connect**.
4. Copy the **Transaction pooler** connection string on port `6543`.
5. Copy the **Direct connection** string on port `5432`.

Use them later as follows:

```dotenv
DATABASE_URL="postgresql://...pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1"
DIRECT_URL="postgresql://...:5432/postgres"
```

Important:

- `DATABASE_URL` is used by the running app. It must use the transaction pooler
  and include `pgbouncer=true&connection_limit=1`.
- `DIRECT_URL` is used for schema changes and backups.
- Supabase direct connections may require IPv6. If the VPS cannot reach the
  direct address, use Supabase's **Session pooler** URL on port `5432` as
  `DIRECT_URL`.
- Copy the full URLs from Supabase. Do not guess the host or manually paste an
  unescaped password into a URL.
- Never expose database ports on the VPS.

Supabase documents the available connection methods in
[Connect to your database](https://supabase.com/docs/guides/database/connecting-to-postgres)
and its [Prisma guide](https://supabase.com/docs/guides/database/prisma).

## 3. Prepare the private Cloudflare R2 bucket

Skip bucket creation if the app's existing R2 bucket and credentials are ready.

### 3.1 Create the bucket

1. Sign in to Cloudflare.
2. Open **R2 Object Storage**.
3. Create a bucket named `talablink`.
4. Keep the bucket private. Do not enable the `r2.dev` public URL.

### 3.2 Create restricted credentials

1. On the R2 overview, find **API Tokens** and select **Manage**.
2. Create an R2 API token.
3. Give it **Object Read & Write** permission.
4. Restrict it to only the `talablink` bucket.
5. Save these values immediately:
   - Account ID
   - Access Key ID
   - Secret Access Key

Cloudflare only shows the secret once. See the official
[R2 authentication guide](https://developers.cloudflare.com/r2/api/tokens/).

### 3.3 Set the bucket CORS policy

In the bucket's **Settings** / **CORS Policy**, add this policy after replacing
the domain:

```json
[
  {
    "AllowedOrigins": ["https://yourdomain.com"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

Use only the final `https://` domain. Do not use `*` for `AllowedOrigins` in
production. The app requires browser `PUT` uploads but serves reads itself.

Cloudflare's current reference is
[Configure R2 CORS](https://developers.cloudflare.com/r2/buckets/cors/).

## 4. Buy and create the Contabo VPS

1. Sign in to Contabo and order a VPS with at least:
   - 2 vCPU
   - 2 GB RAM
   - 40 GB storage
2. Select **Ubuntu 24.04 LTS (64-bit)**.
3. Choose a strong initial root password and save it in a password manager.
4. Complete the order and wait for the server to be provisioned.
5. In the Contabo Customer Control Panel, record the server's public IPv4
   address. This guide calls it `YOUR_SERVER_IP`.
6. If your plan supports snapshots, create a clean baseline snapshot.

Contabo sends the server details in its login email and also displays them in
the Customer Control Panel. See Contabo's
[first connection guide](https://help.contabo.com/en/support/solutions/articles/103000271271-how-do-i-connect-to-my-contabo-server-for-the-first-time-)
and [snapshot guide](https://help.contabo.com/en/support/solutions/articles/103000270385-how-do-i-create-a-snapshot-of-my-server-).

If Contabo shows a separate network firewall, allow:

| Protocol | Port | Purpose |
|---|---:|---|
| TCP | 22 | SSH administration |
| TCP | 80 | HTTP and certificate validation |
| TCP | 443 | HTTPS |
| UDP | 443 | HTTP/3 |

Do not open ports `3000`, `5432`, `6543`, or `6379`.

## 5. Create an SSH key on the Windows computer

An SSH key is safer than repeatedly using the root password.

In PowerShell:

```powershell
ssh-keygen -t ed25519 -C "talablink-contabo"
```

Press Enter to accept the default location. Add a passphrase when prompted.
Then display the public key:

```powershell
Get-Content $env:USERPROFILE\.ssh\id_ed25519.pub
```

Copy the complete single line beginning with `ssh-ed25519`. The `.pub` file is
safe to copy to the server. Never share the private file named `id_ed25519`.

## 6. First server login and security setup

### 6.1 Log in as root once

In PowerShell:

```powershell
ssh root@YOUR_SERVER_IP
```

Type `yes` if asked to trust the new host, then enter the Contabo root password.
Linux does not display password characters while typing; this is normal.

### 6.2 Create the deployment user

Run on the VPS:

```bash
adduser deploy
usermod -aG sudo deploy
install -d -m 700 -o deploy -g deploy /home/deploy/.ssh
nano /home/deploy/.ssh/authorized_keys
```

Paste the `ssh-ed25519` public-key line copied earlier. In Nano:

1. Press `Ctrl+O`, then Enter to save.
2. Press `Ctrl+X` to exit.

Set the correct owner and permissions:

```bash
chown deploy:deploy /home/deploy/.ssh/authorized_keys
chmod 600 /home/deploy/.ssh/authorized_keys
```

### 6.3 Test the new account before disabling root login

Keep the root window open. Open a second PowerShell window and run:

```powershell
ssh deploy@YOUR_SERVER_IP
```

Continue only after this login works and this command succeeds:

```bash
sudo whoami
```

The output must be `root`.

### 6.4 Disable password and root SSH login

In the `deploy` session:

```bash
sudo nano /etc/ssh/sshd_config.d/99-talablink-hardening.conf
```

Paste:

```text
PasswordAuthentication no
PermitRootLogin no
PubkeyAuthentication yes
```

Save, validate, and reload SSH:

```bash
sudo sshd -t
sudo systemctl reload ssh
```

Do not close the current session until a fresh `ssh deploy@YOUR_SERVER_IP`
login works. If it does not work, remove or correct the new hardening file from
the still-open session.

### 6.5 Update Ubuntu and enable the firewall

```bash
sudo apt update
sudo apt upgrade -y
sudo apt install -y ca-certificates curl git ufw unattended-upgrades
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw allow 443/udp
sudo ufw --force enable
sudo ufw status
```

The status must show only SSH, HTTP, and HTTPS rules.

## 7. Add swap

Check whether swap already exists:

```bash
swapon --show
free -h
```

If `swapon --show` displays a swap device, skip the rest of this section.
Otherwise run:

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
printf 'vm.swappiness=10\nvm.vfs_cache_pressure=50\n' | sudo tee /etc/sysctl.d/99-talablink.conf
sudo sysctl --system
swapon --show
```

Swap helps prevent a Docker image build from being killed when RAM is briefly
full. It does not replace sufficient RAM for sustained traffic.

## 8. Install Docker Engine and Docker Compose

Run the following official-repository installation on the VPS:

```bash
sudo install -m 0755 -d /etc/apt/keyrings
sudo curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
sudo chmod a+r /etc/apt/keyrings/docker.asc
echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu $(. /etc/os-release && echo "$VERSION_CODENAME") stable" | sudo tee /etc/apt/sources.list.d/docker.list
sudo apt update
sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo systemctl enable --now docker
sudo usermod -aG docker deploy
```

Log out and reconnect so the new Docker group applies:

```bash
exit
```

From PowerShell:

```powershell
ssh deploy@YOUR_SERVER_IP
```

Verify Docker:

```bash
docker --version
docker compose version
docker run --rm hello-world
```

Use Docker's current
[Ubuntu installation documentation](https://docs.docker.com/engine/install/ubuntu/)
if a repository command changes in the future.

## 9. Point the Namecheap domain to Contabo

Do this before starting Caddy so it can obtain the HTTPS certificate.

1. Sign in to Namecheap.
2. Open **Domain List**.
3. Select **Manage** beside the domain.
4. Under **Nameservers**, select **Namecheap BasicDNS** and save.
5. Open **Advanced DNS**.
6. In **Host Records**, remove conflicting parking or redirect records for `@`
   and `www`.
7. Add these records:

| Type | Host | Value | TTL |
|---|---|---|---|
| A Record | `@` | `YOUR_SERVER_IP` | Automatic |
| A Record | `www` | `YOUR_SERVER_IP` | Automatic |

Do not put `https://`, the domain name, or a port in the Value field. It accepts
only the server IPv4 address.

Remove an old `AAAA` record for `@` or `www` unless it points to this VPS and
IPv6 has been deliberately configured. A stale AAAA record can send some
visitors to the wrong server.

Namecheap documents this flow in
[How to connect a domain to a server](https://www.namecheap.com/support/knowledgebase/article.aspx/9837/46/how-to-connect-a-domain-to-a-server-or-hosting/)
and [How to set up an A record](https://www.namecheap.com/support/knowledgebase/article.aspx/319/2237/how-can-i-set-up-an-a-address-record-for-my-domain/).

### 9.1 Wait for DNS

On the Windows computer:

```powershell
nslookup yourdomain.com
nslookup www.yourdomain.com
```

Both must show `YOUR_SERVER_IP`. Namecheap says new A records commonly take
about 30 minutes, but cached changes can take longer.

## 10. Clone the project onto the VPS

In the `deploy` SSH session:

```bash
cd /home/deploy
git clone https://github.com/YOUR_GITHUB_USER/talablink.git
cd talablink
```

For a private repository, GitHub asks for:

- Username: your GitHub username
- Password: a GitHub personal access token with read access to this repository

The token is not the GitHub account password. Do not place the token directly
inside the clone URL because that can save it in shell history.

Confirm the deployment files exist:

```bash
ls Dockerfile deployment/docker-compose.yml deployment/Caddyfile
```

## 11. Create the production environment file

Copy the safe template:

```bash
cp deployment/.env.production.example deployment/.env.production
nano deployment/.env.production
```

Replace every example below with a real value:

```dotenv
DOMAIN=yourdomain.com
ACME_EMAIL=you@yourdomain.com
NODE_ENV=production
PORT=3000
DATABASE_URL="COPY_THE_SUPABASE_6543_TRANSACTION_POOLER_URL_HERE?pgbouncer=true&connection_limit=1"
DIRECT_URL="COPY_THE_SUPABASE_DIRECT_OR_5432_SESSION_POOLER_URL_HERE"
SESSION_SECRET="GENERATE_A_RANDOM_SECRET"
ADMIN_USERNAME="CHOOSE_A_PRIVATE_ADMIN_USERNAME"
ADMIN_PASSWORD="CHOOSE_A_LONG_UNIQUE_ADMIN_PASSWORD"
NEXT_PUBLIC_APP_URL=https://yourdomain.com
R2_ACCOUNT_ID="COPY_FROM_CLOUDFLARE"
R2_ACCESS_KEY_ID="COPY_FROM_CLOUDFLARE"
R2_SECRET_ACCESS_KEY="COPY_FROM_CLOUDFLARE"
R2_BUCKET_NAME=talablink
PAYMENT_INSTRUCTIONS_AR="PUT_THE_REAL_ARABIC_PAYMENT_INSTRUCTIONS_HERE"
```

Generate `SESSION_SECRET` in another SSH window:

```bash
openssl rand -base64 48
```

Paste its output as the `SESSION_SECRET`. Requirements:

- `SESSION_SECRET` must be at least 32 characters.
- `ADMIN_PASSWORD` must be at least 12 characters.
- The admin password must not contain obvious words such as `password`,
  `example`, `replace`, or `change-me`.
- `DOMAIN` contains no `https://` and no trailing slash.
- `NEXT_PUBLIC_APP_URL` includes `https://` and has no trailing slash.
- `ACME_EMAIL` should be a real email address used for certificate notices.

Save the file, then protect it:

```bash
chmod 600 deployment/.env.production
git check-ignore deployment/.env.production
```

The final command must print `deployment/.env.production`.

## 12. Validate configuration without exposing secrets

Run from `/home/deploy/talablink`:

```bash
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production config --services
```

Expected services:

```text
app
caddy
schema-tool
db-tool
```

The last two are one-shot tools and will not stay running.

## 13. Initialize the database schema

Take a Supabase backup first if the database already contains real data. Then:

```bash
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production run --rm schema-tool
```

This runs Prisma `db push`. Wait for a successful completion before continuing.

Never run this in production:

```text
npm run db:seed
```

The seed command creates known demo credentials and is for local development
only.

If the schema command cannot reach a Supabase direct IPv6 URL, replace only
`DIRECT_URL` with the Supabase Session pooler URL on port `5432`, then retry.

## 14. Build and start the site

```bash
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production up -d --build
```

The first build can take several minutes. Check the containers:

```bash
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production ps
```

Expected result:

- `app` is `Up` and becomes `healthy`.
- `caddy` is `Up`.
- Ports `80` and `443` belong to Caddy.

Read the first logs:

```bash
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production logs --tail=200 app caddy
```

Caddy obtains and renews the public certificate automatically when DNS points
to the VPS and ports 80/443 are reachable. A paid Namecheap SSL certificate is
not needed. See [Caddy Automatic HTTPS](https://caddyserver.com/docs/automatic-https).

## 15. Verify the live deployment

From the VPS:

```bash
curl -I https://yourdomain.com
curl -I https://www.yourdomain.com
```

The main domain should return a successful or redirect response. The `www`
domain should permanently redirect to the main domain.

In a private/incognito browser window:

1. Open `https://yourdomain.com`.
2. Confirm the browser shows a trusted HTTPS connection.
3. Open the admin login and sign in with `ADMIN_USERNAME` and
   `ADMIN_PASSWORD`.
4. Test seller login.
5. Test representative login.
6. Upload one JPG, PNG, WebP, or AVIF image smaller than 5 MB.
7. Open a public seller catalog.
8. Confirm the uploaded image still displays after refreshing.
9. Confirm `https://www.yourdomain.com` redirects to the main domain.
10. Test on a phone using mobile data, not only the home Wi-Fi.

Check server resources:

```bash
free -h
swapon --show
df -h
docker stats --no-stream
```

## 16. Create the first database backup

From the repository root:

```bash
sh deployment/backup-db.sh
ls -lh deployment/backups
```

The new `.dump` file must have a non-zero size. A backup stored only on the same
VPS is not enough. Copy it to the Windows computer:

```powershell
scp deploy@YOUR_SERVER_IP:/home/deploy/talablink/deployment/backups/talablink-YYYYMMDDTHHMMSSZ.dump .
```

Replace the filename with the actual file shown by `ls`.

Before every schema change:

1. Run `sh deployment/backup-db.sh`.
2. Copy the dump off the VPS.
3. Create a Contabo snapshot if the plan supports it.

Restore is destructive. Follow `deployment/restore-db.md` and rehearse against a
separate empty database before restoring production.

## 17. Deploy future updates

Push the tested update to GitHub first. Then SSH into the VPS:

```powershell
ssh deploy@YOUR_SERVER_IP
```

From the repository:

```bash
cd /home/deploy/talablink
sh deployment/backup-db.sh
git pull --ff-only
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production build app
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production run --rm schema-tool
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production up -d
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production ps
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production logs --tail=100 app caddy
```

If an update contains no database schema change, the `schema-tool` command is
harmless but optional. Never edit application source directly on the VPS; edit
locally, test, commit, push, and pull.

## 18. Roll back a bad application update

List recent commits:

```bash
cd /home/deploy/talablink
git log --oneline -10
```

Check out the last known-good commit and rebuild:

```bash
git checkout GOOD_COMMIT_ID
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production up -d --build
```

After the problem is fixed and pushed:

```bash
git switch main
git pull --ff-only
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production up -d --build
```

An application rollback does not reverse a database schema change. Database
restore is a separate, destructive operation.

## 19. Routine maintenance

### Weekly

```bash
cd /home/deploy/talablink
sh deployment/backup-db.sh
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production ps
df -h
```

Copy the new database dump off the VPS.

### Monthly

```bash
sudo apt update
sudo apt upgrade -y
docker compose -f /home/deploy/talablink/deployment/docker-compose.yml --env-file /home/deploy/talablink/deployment/.env.production pull caddy
docker compose -f /home/deploy/talablink/deployment/docker-compose.yml --env-file /home/deploy/talablink/deployment/.env.production up -d
docker image prune -f
```

Reboot if Ubuntu says a reboot is required:

```bash
test -f /var/run/reboot-required && sudo reboot
```

Wait a minute, reconnect, and verify the containers restarted:

```bash
docker compose -f /home/deploy/talablink/deployment/docker-compose.yml --env-file /home/deploy/talablink/deployment/.env.production ps
```

## 20. Troubleshooting

### The domain still opens a Namecheap parking page

1. Confirm Namecheap uses **BasicDNS**.
2. Delete parking, URL Redirect, and conflicting A/CNAME records for `@` and
   `www`.
3. Confirm both A records contain the Contabo IPv4.
4. Run:

```powershell
nslookup yourdomain.com
nslookup www.yourdomain.com
```

Wait until both return the VPS IP.

### HTTPS certificate is not issued

Check:

```bash
sudo ufw status
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production logs --tail=200 caddy
```

Confirm:

- DNS resolves to this VPS.
- TCP ports 80 and 443 are allowed by UFW and any Contabo firewall.
- No stale AAAA record points elsewhere.
- `DOMAIN` contains only the domain.
- `ACME_EMAIL` is valid.

Do not repeatedly restart Caddy while DNS is wrong; certificate authorities
apply request rate limits.

### Browser shows 502 or 503

Inspect the app:

```bash
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production ps
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production logs --tail=200 app
```

The startup check names missing, weak, placeholder, localhost, or non-HTTPS
environment values. Correct `deployment/.env.production`, then rebuild:

```bash
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production up -d --build
```

### Database connection fails

1. Recopy both URLs from Supabase **Connect**.
2. Confirm `DATABASE_URL` uses port `6543` and includes
   `pgbouncer=true&connection_limit=1`.
3. If the direct URL is IPv6-only and unreachable, use the port `5432` Session
   pooler URL for `DIRECT_URL`.
4. Confirm the Supabase project is active and the database password has not
   changed.
5. Do not open a database port in UFW.

### Image upload fails

1. Confirm the four `R2_...` values match the same Cloudflare account and
   bucket.
2. Confirm the token has Object Read & Write access to `talablink`.
3. Confirm the CORS origin exactly equals `https://yourdomain.com`.
4. Use a supported image under 5 MB.
5. Inspect app logs:

```bash
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production logs --tail=200 app
```

### Build is killed or reports out of memory

```bash
free -h
swapon --show
docker stats --no-stream
```

Confirm the 2 GB swap exists. If builds still fail on a 2 GB server, stop the
running app temporarily, build, and restart:

```bash
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production stop app
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production build app
docker compose -f deployment/docker-compose.yml --env-file deployment/.env.production up -d
```

### Port 80 or 443 is already in use

```bash
sudo ss -lntup | grep -E ':(80|443)\b'
```

This project expects Docker/Caddy to own those ports. Remove an accidentally
installed Nginx or Apache only after confirming it is not used by another site.

### SSH no longer connects

Use the Contabo web console or rescue system. Check:

- The server is running.
- Port 22 is allowed in Contabo's firewall.
- UFW still allows `OpenSSH`.
- `/home/deploy/.ssh/authorized_keys` contains the correct public key.
- The `.ssh` directory mode is `700` and `authorized_keys` mode is `600`.

## 21. Final security checklist

- [ ] Root SSH login is disabled.
- [ ] SSH password login is disabled.
- [ ] The `deploy` key login works.
- [ ] UFW allows only 22, 80, 443 TCP and 443 UDP.
- [ ] Ports 3000, 5432, 6543, and 6379 are not public.
- [ ] `deployment/.env.production` has mode `600` and is ignored by Git.
- [ ] Every placeholder in the environment file was replaced.
- [ ] The admin password is unique and stored in a password manager.
- [ ] The R2 token is restricted to one bucket.
- [ ] R2 CORS allows only the production HTTPS domain.
- [ ] The R2 bucket remains private.
- [ ] Production seed data was never run.
- [ ] HTTPS is trusted on both desktop and phone.
- [ ] Seller, rep, admin, upload, and public catalog flows were tested.
- [ ] A non-empty database backup was copied off the VPS.
- [ ] A Contabo snapshot exists before major changes, when supported.

Deployment is complete only when the live tests and this checklist pass.
