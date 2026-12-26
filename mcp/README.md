# ProjectFlow MCP server

Lets Claude and other AI apps answer questions about ProjectFlow, such as "Which tasks are overdue?" It can only **read** data, never change it.

> Anyone with the address and the shared key can read **everything**: all projects, names and emails. There are no per-user roles.

```
AI app → https://mcp.example.com/mcp → Caddy (HTTPS) → MCP server (port 8080) → MySQL
```

| I want to… | Go to |
|---|---|
| Set it up on a Linux server | Steps [1](#1-requirements) to [6](#6-connect-an-ai-app) |
| Try it without a domain | Steps 1 to 4, then [Test with a tunnel](#test-with-a-tunnel) |
| Start, stop or update it | [Everyday commands](#everyday-commands) |
| Fix a problem | [Troubleshooting](#troubleshooting) |

The commands are for Ubuntu and Debian. They assume the project is in `/opt/projectflow` and are run from that folder; change the path if yours is different.

## 1. Requirements

- **Node.js 20.11 or newer.** Check with `node --version`. The version in Ubuntu's own packages can be too old; see [nodejs.org/en/download](https://nodejs.org/en/download).
- **MySQL**, running on the **same server**. ProjectFlow was tested with version 8.4. Ubuntu 24.04 installs 8.0 by default, which hasn't been tested; [MySQL's own packages](https://dev.mysql.com/downloads/repo/apt/) include 8.4.
- **The ProjectFlow database**, already created with scripts `001` to `005` in `database/mysql/`, with at least one administrator account.
- **ProjectFlow's `.env` file.** The MCP server also uses its `DB_HOST`, `DB_PORT` and `DB_NAME`.

> The `database/` folder is not in git, so copy it to the server yourself, for example from your own computer:
> `scp -r database user@your-server:/opt/projectflow/`

Then install the packages:

```bash
cd /opt/projectflow
npm ci
```

## 2. Add the settings

This adds the MCP settings to `.env`, with a random database password and a random shared key. **Run it only once.**

```bash
cat >> .env <<EOF

MCP_DB_USER=projectflow_mcp
MCP_DB_PASSWORD=$(openssl rand -hex 32)
MCP_API_KEY=$(openssl rand -hex 32)
MCP_PORT=8080
EOF
chmod 600 .env
```

## 3. Create the read-only MySQL login

This takes the password from `.env`, so you don't have to type it:

```bash
MCP_PW=$(grep '^MCP_DB_PASSWORD=' .env | cut -d= -f2- | tr -d '\r')
sudo mysql -e "SET @mcp_password='$MCP_PW'; SOURCE database/mysql/006_mcp_access.sql;"
```

If your MySQL root account has a password, use `mysql -u root -p` instead of `sudo mysql`.

Check what the login may do. Every line should say `SELECT` or `USAGE`:

```bash
sudo mysql -e "SHOW GRANTS FOR 'projectflow_mcp'@'localhost';"
```

## 4. Run the MCP server

**Try it first:**

```bash
npm run mcp
```

It should show `ProjectFlow MCP server: http://localhost:8080/mcp`. Press Ctrl+C to stop it.

**Then run it as a service**, so it keeps running after you log out and starts again after a reboot. Create `/etc/systemd/system/projectflow-mcp.service`:

```ini
[Unit]
Description=ProjectFlow MCP server
After=network.target mysql.service

[Service]
User=projectflow
WorkingDirectory=/opt/projectflow
ExecStart=/usr/bin/npm run mcp
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

- **`User`:** the Linux user that owns the project folder and `.env`. Don't use root.
- **`ExecStart`:** use the path that `which npm` prints. If Node was installed with nvm, the service can't find it; install Node for the whole system instead.

Start it:

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now projectflow-mcp
```

**Check it:**

```bash
curl -i http://127.0.0.1:8080/mcp
```

`401` with "Missing or wrong API key" means it works.

## 5. Give it a public HTTPS address

Claude's connectors come from the internet and need a public `https://` address. The MCP server only accepts connections from its own machine, so a web server passes requests on to it. Caddy does this, and also gets and renews the HTTPS certificate for you.

**1. Point a domain**, for example `mcp.example.com`, to the server's IP address.

**2. Open the web ports.** If you use `ufw`:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

Many cloud providers have their own firewall too; open 80 and 443 there as well. **Don't open 3306 (MySQL) or 8080.**

**3. [Install Caddy](https://caddyserver.com/docs/install)**, then add this to `/etc/caddy/Caddyfile`:

```
mcp.example.com {
	reverse_proxy /mcp 127.0.0.1:8080
}
```

**4. Load it:**

```bash
sudo systemctl reload caddy
```

**Check it:** open `https://mcp.example.com/mcp` in a browser. "Missing or wrong API key" means it works.

Already using nginx? Instead of Caddy, add this to a site that has HTTPS:

```nginx
location = /mcp {
    proxy_pass http://127.0.0.1:8080;
}
```

### Test with a tunnel

No domain yet? A Cloudflare quick tunnel gives you a temporary address, free and without an account. Use it for testing only.

Install `cloudflared` (once):

```bash
sudo mkdir -p --mode=0755 /usr/share/keyrings
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg | sudo tee /usr/share/keyrings/cloudflare-main.gpg >/dev/null
echo 'deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared any main' | sudo tee /etc/apt/sources.list.d/cloudflared.list
sudo apt-get update && sudo apt-get install cloudflared
```

Open the tunnel and leave the terminal open:

```bash
cloudflared tunnel --url http://127.0.0.1:8080
```

It prints an address like `https://some-random-words.trycloudflare.com`. In step 6, use it instead of your domain, with `/mcp` at the end. **The address changes every time** you restart the tunnel, so the connector then has to be added again.

## 6. Connect an AI app

Every app needs the same two things:

- **Address:** `https://mcp.example.com/mcp` (don't forget `/mcp`)
- **Key:** the `MCP_API_KEY` value. This shows it on the screen:

```bash
grep '^MCP_API_KEY=' .env | cut -d= -f2-
```

### Claude (web, desktop and mobile)

1. Go to **Connectors → Add → Add custom connector**. On Team and Enterprise plans, an owner does this under **Organization settings → Connectors**, then each member clicks **Connect**.
2. Enter the address and click **Continue**.
3. For the sign-in method, choose **API key**. Paste the key and send it as **Authorization: Bearer**.
4. Click **Add**.
5. In a new chat, ask "List all my ProjectFlow projects".

Other Claude accounts repeat these steps with the same address and key. Free accounts can have only one custom connector.

### Claude Code

```bash
claude mcp add --transport http --scope user projectflow https://mcp.example.com/mcp --header "Authorization: Bearer <key>"
```

To disconnect: `claude mcp remove projectflow -s user`.

### Other AI apps

Any app works if it supports remote MCP servers (Streamable HTTP) and lets you set a header. Many use a config like this; check the app's own documentation for the exact format:

```json
{
  "mcpServers": {
    "projectflow": {
      "url": "https://mcp.example.com/mcp",
      "headers": { "Authorization": "Bearer <key>" }
    }
  }
}
```

The key can also be sent as `X-API-Key: <key>`. Never commit a config file that contains it.

## Everyday commands

| Task | Command |
|---|---|
| Is it running? | `systemctl status projectflow-mcp` |
| See the log | `sudo journalctl -u projectflow-mcp -n 50` |
| Restart, for example after changing `.env` | `sudo systemctl restart projectflow-mcp` |
| Stop | `sudo systemctl stop projectflow-mcp` |
| Update after getting new code | `npm ci`, then restart |
| Is MySQL running? | `systemctl status mysql` |

## What you can ask

| Tool | Answers |
|---|---|
| `list_projects` | Which projects are there? |
| `get_project_overview` | How far along is a project? |
| `list_jobs`, `get_job` | What jobs, deliverables and tasks does it have? |
| `get_gantt` | What is the schedule? |
| `get_team` | Who is on the project, and how busy are they? |
| `list_tasks` | Who is working on what? What is overdue? (all projects) |
| `get_work_log` | What work was claimed, and how long did it take? (all projects) |
| `list_validations` | What is waiting for review? (all projects) |
| `get_change_log` | Who changed what in a project, and why? |
| `list_users` | Who are the users, and what is their workload? |

## Security

- The database login can only read, and can't see password hashes or login sessions.
- Uploaded files appear as name, type and size, never their contents.
- **Treat the key like a password.** To replace it, change `MCP_API_KEY`, restart the service, and update every connector.
- Everything the tools return is sent to the AI provider.
- One shared key can't tell people apart. Before using real data with people who shouldn't see everything, add a sign-in per user.
- The example accounts from `004_seed_users.sql` share a known password. Change those passwords before putting the ProjectFlow website online.

## Troubleshooting

Start with the log: `sudo journalctl -u projectflow-mcp -n 50`

| Problem | Fix |
|---|---|
| "Claude can't reach private addresses" | You entered a `localhost` or private address. Use the public `https://` one |
| "Missing or wrong API key" (401) | Paste the key again. If you changed it in `.env`, restart the service |
| "Not found" (404) | Check the end of the address: it must be exactly `/mcp` |
| 502 error page | The MCP server isn't running: `sudo systemctl restart projectflow-mcp` |
| The address doesn't open, or shows a certificate error | Check that the domain points to this server and that ports 80 and 443 are open, then see `sudo journalctl -u caddy -n 50` |
| "database is not reachable" | Start MySQL: `sudo systemctl start mysql` |
| "ProjectFlow could not read this data", and the log says "Access denied" | `MCP_DB_PASSWORD` doesn't match the MySQL login. Repeat step 3 |
| Still "Access denied" after step 3 | MySQL may have `skip_name_resolve` on, so it doesn't treat `127.0.0.1` as `localhost`. Run `sudo mysql -e "RENAME USER 'projectflow_mcp'@'localhost' TO 'projectflow_mcp'@'127.0.0.1';"` |
| "could not start on port 8080" | Something else uses the port; see `sudo ss -ltnp 'sport = :8080'`. You can set another `MCP_PORT`, then change it in the Caddyfile too |
| "… is missing from .env" | Repeat step 2 |
| "no administrator account" | The server reads through an administrator's view, so ProjectFlow needs at least one |
| The service stops right after starting | Check `User`, `WorkingDirectory` and the `npm` path in the service file |

**MySQL on another server?** This doesn't work as is: the login is only valid on the same machine, and the connection isn't encrypted. Set up TLS in `backend/db/mysql.ts` first.

## For developers

- `index.ts` starts the server and checks the key, `project.ts` loads a project, and `tools/` holds the tools.
- A new table needs its own `GRANT SELECT` in `006_mcp_access.sql` before a tool can read it.
