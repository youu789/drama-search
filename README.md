# 映迹 · 影视情节检索

基于 drama-scene-indexer 的只读影视情节检索网站。支持作品、集数、人物、标签和关键词组合查询，详情包含时间、判断依据及复核状态。网页不实时调用模型。

## 当前展示范围

包含《跃动青春》第一季1—12集共197条真实素材抽样索引草稿，全部质量状态按已有结果保留。没有用模拟情节替代真实分析，未完成连续全片精审，不代表完整无遗漏。示例未提供影视截图及视频；可浏览检索及证据，截图显示占位，视频显示不可用。

## 本地运行

需要 Node.js 22+，无第三方运行依赖。

```sh
npm start
```

访问 http://127.0.0.1:18767 。首次运行从demo/store.json恢复只读展示数据。

## Render部署

源码推送GitHub后，在Render新建Web Service并连接仓库。Runtime选择Node，Build填写npm install，Start填写npm start，环境变量HOST=0.0.0.0、DATA_DIR=./data，PORT由平台设置。仓库根目录已有render.yaml，也可以通过Blueprint导入。

免费服务的运行时磁盘为临时存储，展示数据随源码保存在demo/store.json，每次新实例首次启动时恢复。数据更新请修改展示文件并提交重新部署；不要依靠运行时写入持久保存。私有或可编辑数据需改用持久卷/外部数据库。实际公网部署尚未验证。

## Skill与网站分工

真实本地素材→Skill检查、真实画面分析、结构化索引→本地CLI导入→网站检索、证据展示与定位播放。未修改已有Skill；网站适配层为lib.mjs。

完整Skill结果可用node scripts/import.mjs /path/to/index.json导入，默认不开媒体。素材获准分享后才使用--media，并在服务器重新登记实际路径。视频和截图保存在服务端已登记目录，按ID访问；禁止把整个磁盘设为静态目录。Range请求由server.mjs处理，媒体时间使用原集秒数，片段通过offset换算。GitHub不保存大型视频、私有素材、密钥或本机登记表。

## 验证与限制

运行npm test检查真实展示数据、多条件筛选、空结果、路径隐藏、片段偏移计算、首页与API、缺失媒体及只读限制。浏览器播放、截图展示及实际片段需配置媒体后另行验收，不能据此宣称本公开包已经验证播放。

## 2分钟演示

搜索“学校”→选择人物与集数→查看详情的证据和时间→说明当前草稿复核状态→展示媒体缺失提示。若在已登记合法媒体的本地环境演示，则继续展示截图、提前3秒定位及结束暂停。

## 参考与许可

复用用户既有drama-scene-indexer数据规范，参考 https://github.com/wdkns/wdkns-skills 的媒体工作流。网站代码独立实现，按MIT许可（LICENSE）提供；软件许可不授予影视作品、字幕或截图的传播权。

## GitHub Pages 静态展示

公开地址：https://youu789.github.io/drama-search/ 。静态文件在docs/，使用相对路径支持仓库子目录。GitHub Settings → Pages → Deploy from a branch → main /docs → Save。更新数据后运行npm run build:pages，再提交docs/目录。检索在浏览器完成，没有Node后端、账户或付费调用。当前不提供影视截图与视频；详情保留分析限制及复核状态。数据随Git仓库版本保存，不依赖临时磁盘。

## 共享密码部署

默认npm start运行服务端密码保护版。Render需Web Service，HOST=0.0.0.0，SITE_PASSWORD设为至少16字符的共享密码（仅填环境变量，不提交Git）。未配置时返回503，防止误公开。会话8小时，HttpOnly/SameSite Cookie，生产环境Secure，密码尝试限流。重启清除会话；换密码并重启可撤销访问。/healthz仅作存活检查。所有索引、页面文件、截图和视频Range接口均在验证之后提供。

旧Render Static Site和GitHub Pages不受本服务保护，必须停用；已发布的公共GitHub索引历史无法靠密码收回，应将仓库设私有并通过GitHub授权连接Render。密码仅控制今后的服务访问，不能阻止有权限访客复制内容。
