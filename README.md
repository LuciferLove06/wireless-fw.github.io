# Wireless-FW

[wireless-fw.com](https://wireless-fw.com) 的原始碼。用繁體中文記錄無線韌體的實作與除錯。

使用 [Astro Starlight](https://starlight.astro.build/) 建置，推上 `main` 後由 GitHub Actions 部署到 GitHub Pages。

## 在自己電腦上看

需要 Node.js 22.12 以上。

```sh
npm install
npm run dev      # 開 http://localhost:4321，草稿也看得到
npm test         # 封包解析器的測試
npm run build    # 產生正式版，不含草稿
```

## 新增文章

在 `src/content/docs/debug/` 放一個 `.md` 檔，開頭寫：

```md
---
title: 文章標題
description: 一句話說明
draft: true
---
```

拿掉 `draft: true` 再推上去就會發布，側邊欄和首頁會自動列出。這個 repo 是公開的，草稿的原始檔別人也看得到。

## 檔案位置

| 位置 | 內容 |
|---|---|
| `src/content/docs/` | 所有頁面 |
| `src/components/HomeHero.astro` | 首頁開頭 |
| `src/components/HomeSections.astro` | 首頁的專案和預告 |
| `src/lib/adv.ts` | 封包解析邏輯 |
| `src/styles/site.css` | 顏色和版面 |
| `src/assets/logo-*.svg` | 網站標題的 LOGO |
| `public/favicon.svg` | 分頁圖示（為小尺寸加粗過） |
| `brand/` | LOGO 原始檔和 GitHub 頭像，不會發布到網站 |
