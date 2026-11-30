# WaffleKraken.github.io

Source for [wafflekraken.dev](https://wafflekraken.dev).

It's plain HTML and CSS with no build step. The site is self-hosted on a home server (Ubuntu Server, Caddy, Cloudflare Tunnel) and is password-protected.

## Updating the site

1. Edit `index.html` and push to `main`.
2. Pull the change onto the server:

   ```bash
   ssh pavilion 'cd /var/www/wafflekraken.dev && git pull'
   ```

`CNAME` holds the custom domain from when the site ran on GitHub Pages. The server hides it, along with this README and the `.git` folder.
