/* global hexo */

import theme_env from '../../package.json'
import { htmlTag, url_for, stripHTML } from 'hexo-util'
import { getAssetVersion, getVendorLink } from '../utils'
import { resolveVendor } from '../../lib/vendors.cjs'

hexo.extend.helper.register('_safedump', (source) => {
  return JSON.stringify(source)
})

hexo.extend.helper.register('hexo_env', function (type) {
  return this.env[type]
})

hexo.extend.helper.register('theme_env', function (type) {
  return theme_env[type]
})

hexo.extend.helper.register('_vendor_font', () => {
  const config = hexo.theme.config.font

  if (!config || !config.enable) return ''

  const fontDisplay = '&display=swap'
  const fontSubset = '&subset=latin,latin-ext'
  const fontStyles = ':400,400italic,700,700italic'
  const fontHost = 'https://fonts.googleapis.com'

  // Get a font list from config
  let fontFamilies = ['global', 'logo', 'title', 'headings', 'posts', 'codes'].map(item => {
    if (config[item] && config[item].family && config[item].external) {
      return config[item].family + fontStyles
    }
    return ''
  })

  fontFamilies = fontFamilies.filter(item => item !== '')
  // @ts-ignore
  fontFamilies = [...new Set(fontFamilies)]
  // @ts-ignore
  fontFamilies = fontFamilies.join('|')

  // Merge extra parameters to the final processed font string
  return fontFamilies
    ? htmlTag('link', {
      rel: 'stylesheet',
      href: resolveVendor(hexo.theme.config.vendors, 'fonts.stylesheet', `${fontHost}/css?family=${fontFamilies.concat(fontDisplay, fontSubset)}`, { root: hexo.config.root, resource: hexo.theme.config.resource }),
      media: 'none',
      onload: "this.media='all'"
    })
    : ''
})

hexo.extend.helper.register('_css', function (...urls) {
  const { statics, css, waline } = hexo.theme.config

  return urls.map(url => htmlTag('link', {
    rel: 'stylesheet',
    href: url_for.call(this, `${statics}${css}/${url}?v=${getAssetVersion(waline)}`)
  }), '').join('')
})

hexo.extend.helper.register('_js', function (...urls) {
  const { statics, js, waline } = hexo.theme.config

  return urls.map(url => htmlTag('script', { src: url_for.call(this, `${statics}${js}/${url}?v=${getAssetVersion(waline)}`), type: 'module', fetchpriority: 'high', defer: true }, '')).join('')
})

type vendorSource = {
  source: string
  url: string
  sri?: string
}

hexo.extend.helper.register('vendor_js', function (vendor: string) {
  const res = getVendorLink(hexo, hexo.theme.config.vendors.js[vendor])
  return htmlTag('script', { src: res.url, integrity: res.sri, crossorigin: 'anonymous', fetchpriority: 'high'}, '')
})

hexo.extend.helper.register('_striptags', function (data) {
  return stripHTML(data)
})

hexo.extend.helper.register('_truncate', function (data, end) {
  return data.substring(0, end)
})
