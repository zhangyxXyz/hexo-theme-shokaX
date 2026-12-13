import type Hexo from 'hexo'
import { resolveResource } from '../lib/vendors.cjs'
import theme from '../package.json'
import walineRelease from '../vendor/waline@seiun/version.json'

// The entry script imports content-hashed chunks. Invalidate the entry itself
// when a new Waline release replaces those chunks without a theme version bump.
export function getAssetVersion(waline?: { enable: boolean; client: string }): string {
  return waline?.enable && waline.client === 'seiun'
    ? `${theme.version}-${walineRelease.commit.slice(0, 12)}`
    : theme.version
}

export interface VendorsConfig {
  [group: string]: Record<string, any>
  cdns: {
    [index:string]: string
  }
  css: {
    [index:string]: string
  }
  async_css: {
    [index:string]: string
  }
  js: {
    [index:string]: string
  }
  async_js: {
    [index:string]: string
  }
}

type vendorSource = {
  source: string
  url: string
  sri?: string
}

type vendorUrl = {
  url: string
  local: boolean
  sri?: string
}

export function getVendorLink (hexo: Hexo, source:vendorSource):vendorUrl {
  const vendorsCfg = (hexo.theme.config as any).vendors as VendorsConfig
  if (source.source === "local") {
    return {
      url: source.url,
      local: true,
      sri: ''
    }
  } else {
    return {
        url: resolveResource(source, vendorsCfg, { root: hexo.config.root, resource: (hexo.theme.config as any).resource }),
        local: false,
        sri: source.sri
    }
  }
}
