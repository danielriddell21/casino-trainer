# Setting up Cloudflare

Everything the two Workers need on Cloudflare is written down here, so it can all be made again from this repository.

| What | Written in | Made by |
|---|---|---|
| The store of signed-up phones (KV, `casino-trainer-subs`) | `main.tf` | Terraform |
| The reminders Worker, with its timer, public key and link to the store | [`workers/push/wrangler.jsonc`](../push/wrangler.jsonc) | Wrangler |
| The table server, with its Durable Object and rate limit | [`workers/tables/wrangler.jsonc`](../tables/wrangler.jsonc) | Wrangler |

**Set up Cloudflare** (GitHub, Actions) makes whichever are missing. A Worker that is live is left exactly as it is, code and settings too. If the reminders are missing but their store isn't, they get the same store back: Terraform looks for it by name, and makes it only if it isn't there. Its state isn't kept, and it never deletes anything. **Deploy push** and **Deploy tables** only update a Worker that is there, and never run Terraform.

## The secrets

In GitHub: Settings → Secrets and variables → Actions. Both tokens are account-owned ones, and [Cloudflare's page on roles](https://developers.cloudflare.com/workers/authorization/) says what each role can do.

- `CLOUDFLARE_ACCOUNT_ID`
- `CLOUDFLARE_API_TOKEN`: for everyday deploys, with Workers Editor and nothing else. It can't make or delete a Worker, or open the store directly.
- `CLOUDFLARE_SETUP_TOKEN`: for Set up Cloudflare, with Workers Admin and Workers KV Storage Edit. Add it for a rebuild and delete it afterwards.
- `VAPID_PRIVATE`: the private half of the reminders key. Cloudflare never shows it again, so without this copy a rebuild needs a new key. It is only sent if Cloudflare has none; otherwise a deploy keeps the one there.

## If it is all deleted

1. If the Cloudflare account went too: make a new one, open Workers & Pages once to choose its `workers.dev` name, and put the new `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in GitHub.
2. Make the `CLOUDFLARE_SETUP_TOKEN` and add it to GitHub.
3. On GitHub, open Actions → Set up Cloudflare → Run workflow. Then delete the setup token.
4. If the `workers.dev` name changed, put the new addresses in `PUSHCFG` (`apps/shell/daily.ts`) and `SRV` (`apps/shell/friends/friends.ts`).

The list of phones can't be brought back, but it fills itself: each phone signs up again the next time its player opens the app, as long as the key is the same.

If the private key is lost, make a new pair with `npx web-push generate-vapid-keys`. Put the public half in `workers/push/wrangler.jsonc` and `PUSHCFG`, and the private half in GitHub. Players then have to turn reminders off and on again.
