# OctaSmile Web

OctaSmile（在线地址：https://www.octasmile.com）的 Web 前端源码。

本项目是基于开源项目 **New API**（https://github.com/QuantumNous/new-api）修改的版本，
依据 GNU Affero General Public License v3.0（AGPL-3.0）授权并分发。

- 许可证全文：[LICENSE](./LICENSE)
- 署名与修改声明：[NOTICE](./NOTICE)
- 第三方依赖声明：[THIRD-PARTY-LICENSES.md](./THIRD-PARTY-LICENSES.md)

## 相对上游的修改

- 品牌改名为 OctaSmile
- 首页改版（浅色科技风）
- 界面多语言（i18n）
- 支付网关集成
- 若干缺陷修复

本分发不是 New API 原项目，也不表示获得了其作者的认可。

## 构建

```bash
npm install
npx vite build --mode production
```

构建产物输出到 `dist/`。

## 说明

本仓库仅包含 Web 前端（对应完整项目中的 `web/classic` 目录）。
完整项目还包含 Go 后端等其他部分，见 New API 上游仓库。
