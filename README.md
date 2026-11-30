# WaffleKraken.github.io

Source for [wafflekraken.dev](https://wafflekraken.dev).

It's plain HTML and CSS with no build step. Pavilion serves the public landing page from `public/index.html` and the password-protected site from `index.html`.

## Updating the site

Push to `main` to publish. Pavilion checks GitHub every minute and fast-forwards the site checkout when it is clean.

Check the latest deployment with `ssh pavilion 'journalctl --user -u wafflekraken-site-deploy.service -n 20'`.

`CNAME` holds the custom domain from when the site ran on GitHub Pages. The server hides it, along with this README and the `.git` folder.
