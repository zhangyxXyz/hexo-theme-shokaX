import env from '../../package.json'
import fs from 'node:fs/promises'
import { build } from 'esbuild'
import { getAssetVersion, getVendorLink } from '../utils'
import { htmlTag, url_for } from 'hexo-util'
import { walineTimePlugin } from '../utils/waline-time'
import { musicPlayerPlugin } from '../utils/music-player'
import path from 'node:path'
import yaml from 'js-yaml'

hexo.extend.generator.register('script', async function (locals) {
  const config = hexo.config
  const theme = hexo.theme.config
  const friendBadge = theme.waline.friendBadge
  let friendUrls: string[] = []
  if (theme.waline.enable && friendBadge?.enable === true) {
    const rows = yaml.load(await fs.readFile(path.resolve(hexo.source_dir, friendBadge.source || 'friend-links/_data.yml'), 'utf8'))
    if (!Array.isArray(rows)) throw new Error('waline.friendBadge.source must contain a YAML list')
    friendUrls = rows.filter(row => row && typeof row.url === 'string').map(row => row.url)
  }

  const siteConfig = {
    version: env.version,
    hostname: config.url,
    visitor: {
      enable: theme.visitor?.enable === true,
      baiduAnalytics: theme.visitor?.baiduAnalytics || false,
      baiduSpa: theme.visitor?.baiduSpa || 'manual',
      type: theme.visitor?.type || 'busuanzi',
      page: theme.visitor?.page !== false,
      site: theme.visitor?.site !== false,
      readOnly: theme.visitor?.readOnly === true
    },
    root: config.root,
    resource: theme.resource,
    vendors: theme.vendors,
    hitokoto: theme.hitokoto,
    statics: theme.statics,
    favicon: {
      normal: theme.assets + '/favicon.ico',
      hidden: theme.assets + '/failure.ico'
    },
    darkmode: theme.darkmode,
    palette: {
      primary: typeof theme.palette?.primary === 'string' ? theme.palette.primary : null,
      secondary: typeof theme.palette?.secondary === 'string' ? theme.palette.secondary : null
    },
    reading_settings: { enable: theme.reading_settings?.enable === true },
    theme_transition: theme.theme_transition ?? 'sunrise',
    mermaid: {
      look: theme.mermaid?.look === 'handDrawn' ? 'handDrawn' : 'classic',
      fontFamily: typeof theme.mermaid?.font_family === 'string' ? theme.mermaid.font_family : ''
    },
    auto_dark: theme.auto_dark,
    auto_scroll: theme.auto_scroll,
    css: {
      katex: getVendorLink(hexo, theme.vendors.css.katex),
      mermaid: {
        url: theme.css + '/mermaid.css',
        local: true,
        sri: ''
      }
    },
    loader: theme.loader,
    search: null,
    outime: {
      enable: theme.outime.enable,
      days: theme.outime.days
    },
    playerAPI: theme.playerAPI,
    ...(config.configuration_mode === 'local' && theme.playerAPIKey ? { playerAPIKey: theme.playerAPIKey } : {}),
    experiments: {
      copyrightLength: theme.experiments.copyrightLength,
    },
    audio: undefined,
    fireworks: (theme.fireworks && theme.fireworks.enable && theme.fireworks.options)
      ? theme.fireworks.options
      : undefined,
    waline: {
      relativeTimeDays: theme.waline.relativeTimeDays ?? 60,
      hideAdminLevel: theme.waline.hideAdminLevel ?? false,
      levelColors: theme.waline.levelColors || {},
      labelColors: theme.waline.labelColors || {},
      friendUrls,
      readOnly: theme.waline.readOnly === true,
      login: theme.waline.login ?? 'enable',
      serverURL: theme.waline.serverURL,
      lang: theme.waline.lang,
      locale: theme.waline.locale,
      emoji: theme.waline.emoji,
      meta: theme.waline.meta,
      requiredMeta: theme.waline.requiredMeta,
      wordLimit: theme.waline.wordLimit,
      pageSize: theme.waline.pageSize,
      pageview: theme.visitor?.enable ? false : theme.waline.pageview,
      recaptchaV3Key: theme.waline.recaptchaV3Key,
      turnstileKey: theme.waline.turnstileKey
    },
    twikoo: {
      envId: theme.twikoo.envId,
      region: theme.twikoo.region
    }
  }

  if (config?.algolia) {
    siteConfig.search = {
      appID: config.algolia.appId,
      apiKey: config.algolia.apiKey,
      indexName: config.algolia.indexName,
      hits: theme.search.hits
    }
  }

  if (theme?.audio) {
    siteConfig.audio = theme.audio
  }

  const preferenceBootstrap = await build({
    entryPoints: [path.resolve(hexo.theme_dir, 'source/js/_app/components/reading-preferences/bootstrap.ts')],
    bundle: true, write: false, platform: 'browser', format: 'iife', target: ['es2022'], minify: true,
    define: {
      shokax_READING_DEFAULTS: JSON.stringify({
        enabled: siteConfig.reading_settings.enable, darkmode: siteConfig.darkmode, auto_dark: siteConfig.auto_dark,
        palette: siteConfig.palette
      })
    }
  })
  hexo.extend.helper.register('reading_preferences_bootstrap', function () {
    return htmlTag('script', {}, preferenceBootstrap.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'), false)
  })

  let enterPoint: string, patchDir: string
  try {
    await fs.readFile('themes/shokaX/source/js/_app/pjax/siteInit.ts', 'utf-8')
    enterPoint = 'themes/shokaX/source/js/_app/pjax/siteInit.ts'
    patchDir = 'themes/shokaX/source/js/_app/components/cloudflare.ts'
  } catch (e) {
    enterPoint = 'node_modules/hexo-theme-shokax/source/js/_app/pjax/siteInit.ts'
    patchDir = 'node_modules/hexo-theme-shokax/source/js/_app/components/cloudflare.ts'
  }
  const resultApp = await build({
    plugins: [
      ...(theme.waline.enable ? [walineTimePlugin(theme.waline.relativeTimeDays,
        theme.waline.client === 'seiun' ? path.resolve(hexo.theme_dir, 'vendor/waline@seiun') : undefined)] : []),
      ...(theme.modules.player ? [musicPlayerPlugin(path.resolve(hexo.theme_dir, 'source/js/_app/components/music-source.ts'))] : [])
    ],
    write: false,
    entryPoints: [enterPoint],
    bundle: true,
    outdir: 'shokaxTemp',
    tsconfigRaw: {
      compilerOptions: {
        target: 'ES2022',
        esModuleInterop: true,
        module: 'ESNext',
        moduleResolution: 'Node',
        skipLibCheck: true
      }
    },
    platform: 'browser',
    format: 'esm',
    target: ['es2022'],
    minify: !theme.modules.debug,
    legalComments: 'linked',
    mainFields: ['module', 'browser', 'main'],
    splitting: true,
    define: {
      __shokax_player__: theme.modules.player ? 'true' : 'false',
      __shokax_pjax__: theme.modules.pjax ? 'true' : 'false',
      __shokax_VL__: theme.modules.visibilityListener ? 'true' : 'false',
      __shokax_fireworks__: (theme.fireworks && theme.fireworks.enable && theme.fireworks.options && theme.modules.fireworks) ? 'true' : 'false',
      __shokax_algolia_search__: config?.algolia ? 'true' : 'false',
      __shokax_pagefind_search__: theme.pagefind?.enable ? 'true' : 'false',
      __shokax_outime__: theme.outime.enable ? 'true' : 'false',
      __shokax_tabs__: theme.modules.tabs ? 'true' : 'false',
      __shokax_quiz__: theme.modules.quiz ? 'true' : 'false',
      __shokax_waline__: theme.waline.enable ? 'true' : 'false',
      __shokax_twikoo__: theme.twikoo.enable ? 'true' : 'false',
      __shokax_antiFakeWebsite__: theme.experiments.antiFakeWebsite ? 'true' : 'false',
      shokax_CONFIG: JSON.stringify(siteConfig),
      shokax_siteURL: "'" + config.url + "'"
    }
  })
  const res:{
    path: string
    data: Buffer | Uint8Array | string
  }[] = [];

  resultApp.outputFiles.forEach((file) => {
    let fileName = ''
    if (file.path.split("\\").length > 1) {
      fileName = file.path.split("\\").pop()
    } else {
      fileName = file.path.split("/").pop()
    }
    if (file.path.endsWith(".js")) {
      res.push({
        path: theme.js + "/" + fileName,
        data: file.text
      });
    } else if (file.path.endsWith(".css")) {
      res.push({
        path: theme.css + "/" + fileName,
        data: file.text
      });
    } else {
      res.push({
        path: theme.statics + "/" + fileName,
        data: file.text
      });
    }
  })

  hexo.extend.helper.register('preloadjs', function () {
    let resultHtml = ''
    res.forEach((file) => {
      if (file.path.endsWith('.js')) {
        const href = file.path.endsWith('/siteInit.js') ? `${file.path}?v=${getAssetVersion(theme.waline)}` : file.path
        resultHtml += htmlTag('link', { rel: 'modulepreload', href: url_for.call(this, href) }, '')
      }
    })
    return resultHtml
  })

  hexo.extend.helper.register('load_async_css', function (){
    let resultHtml = ''
    res.forEach((file) => {
      if (file.path.endsWith('.css')) {
        resultHtml += htmlTag('link', { rel: 'stylesheet', href: url_for.call(this, file.path), media: 'none', onload: "this.media='all'" }, '')
      }
    })
    return resultHtml
  })

  if (theme.modules.cloudflarePatch) {
    const resultCF = await build({
      write: false,
      entryPoints: [patchDir],
      bundle: true,
      platform: "browser",
      format: "iife",
      tsconfigRaw: {
        compilerOptions: {
          target: 'ES2022',
          esModuleInterop: true,
          module: 'ESNext',
          moduleResolution: 'Node',
          skipLibCheck: true
        }
      },
      target: ['es2022'],
      minify: !theme.modules.debug,
      outfile: 'cf-patch.js'
    })
    res.push({
      path: theme.js + '/cf-patch.js',
      data: resultCF.outputFiles[0].text
    })
  }
  return res
})
