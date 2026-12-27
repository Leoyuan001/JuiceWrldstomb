# JuiceWrldstomb

一座完全非商业的 Juice WRLD 粉丝纪念页。

访问流程：开场动画 → 墓碑前 → 拾起地上的碎片拼回四张专辑 → 解锁各专辑代表曲 → 点话筒观看官媒纪念短片 → 全部完成后亲手点亮墓碑，进入天灯与暗夜地球终局。

页面提供英语、简体中文、繁体中文、法语、俄语、西班牙语、葡萄牙语、印地语和德语。音乐与纪念视频都在本页播放。

全球国家点亮使用已部署的 Cloudflare Worker：`https://juicewrldstomb-api.leoyuan001.workers.dev`。

## 本地预览

```bash
npm ci
npm run dev
```

浏览器打开 `http://127.0.0.1:4173/JuiceWrldstomb/`。

本地调试可用：

- `?skipIntro=1` 跳过开场
- `?unlockAll=1` 直接进入拼图完成后的墓碑状态
- `?nolight=1` 终局只读取排名，不向线上接口点亮，也不领取守夜编号
- `?api=http://127.0.0.1:8787` 仅在 localhost 把接口指到本地 Worker，便于核对守夜编号

守夜票根的全球顺序需要先更新 Worker 和 D1。步骤见 `worker/DEPLOY.md`。在 Worker 更新之前，票根显示未知编号，不会把每位访客都写成第 1 名。

`skipIntro` 和 `unlockAll` 只在 localhost 生效。`nolight` 在预览地址上也会生效，避免写入线上计数。

## 构建

```bash
npm run build
npm run preview
```

GitHub Pages 的 base 路径是 `/JuiceWrldstomb/`。
