# What the workers need on Cloudflare before Wrangler can deploy them: for now, the store of signed-up phones.
# Set up Cloudflare runs it. Nothing is kept between runs: each run looks for the store by name, takes it over if it is there,
# and makes it only if it is not, so running this twice is safe and so is running it on an empty account.
terraform {
  required_version = "~> 1.17.0"
  required_providers {
    cloudflare = {
      source  = "cloudflare/cloudflare"
      version = "5.30.0"
    }
  }
}

# signs in with CLOUDFLARE_API_TOKEN
provider "cloudflare" {}

variable "account_id" {
  type = string
}

locals {
  stores = toset(["casino-trainer-subs"])
}

data "cloudflare_workers_kv_namespaces" "live" {
  account_id = var.account_id
}

import {
  for_each = { for s in data.cloudflare_workers_kv_namespaces.live.result : s.title => s.id if contains(local.stores, s.title) }
  to       = cloudflare_workers_kv_namespace.store[each.key]
  id       = "${var.account_id}/${each.value}"
}

resource "cloudflare_workers_kv_namespace" "store" {
  for_each   = local.stores
  account_id = var.account_id
  title      = each.key

  lifecycle {
    prevent_destroy = true
  }
}

output "subs_id" {
  value = cloudflare_workers_kv_namespace.store["casino-trainer-subs"].id
}
