# 星潮：零时反击 · ZERO TIDE

[**开始游戏**](https://htmlpreview.github.io/?https://github.com/ottodeng/zero-tide/blob/main/index.html)　·　[看一场能接管的绝境战](https://htmlpreview.github.io/?https://github.com/ottodeng/zero-tide/blob/main/index.html#demo)　·　[训练场](https://htmlpreview.github.io/?https://github.com/ottodeng/zero-tide/blob/main/index.html#practice)

![星港的三位领航员：潮羽、炽岩和夜绫](media/combat.webp)

一场 3D 星港首领战。迎着玄鳐的星雨极闪，时间慢到 5%，再按一下普攻，把整片弹幕送回去。**每局只有一次大招。** 现在用它打掉双卫，还是等到最后一滴血？也可以保留到通关，拿到「零大招通关」结算。

上方试玩入口通过第三方 HTML Preview 直接加载本仓库的 `index.html`，适用于手机和电脑。离线时下载整个项目，打开根目录 `index.html` 即可。需要支持 WebGL 2 的浏览器，不需要账号、服务端或联网加载的素材。音乐和音效由 Web Audio 实时生成，首次点击或按键后开启。设置和独立通关纪录只保存在当前浏览器中。

## 选谁出战

点选首页的头像可以预览角色。进入战斗后不能换人或借用别人的招式。

| 角色 | 普攻 | 唯一大招 |
| --- | --- | --- |
| 潮羽 · 兔 | 四段回旋，末段扫掉近身星雨 | 星鲸破海：小满跃出海面，清弹并回复 25 生命 |
| 炽岩 · 熊 | 三段重拳，末段减伤 60%，更易破势 | 赤曜坠天：全场打断，重创两名翼卫 |
| 夜绫 · 狐 | 五段交错快攻，突进远、收招快 | 千隙瞬斩：十一段穿闪后引爆裂隙，集中打击一个目标 |

## 第一局

1. **普攻。** 点一下打一段，长按自动接下一段。离得太远会落空；接近目标再出手。靠命中和极闪从 0 攒到 100 星能。不要一直站在红圈里。
2. **极闪。** 闪身键上方的菱形都亮起时，等地面预警变金再闪身。此时敌人和弹幕减速，你仍能移动。松开普攻再按一下，星雨就会反弹；若场上没有弹幕则返还六片碎光。一次反击只计一次连击。
3. **再打一轮。** 潮羽、炽岩、夜绫分别需要普攻命中 4、3、5 次才能再触发子弹时间。菱形没充满时仍可普通闪身，随时取消普攻。
4. **挑时机。** 星能满后大招不会自动发动。金环收拢时再按一次普攻可追加瞬爆。用过大招后，攒能槽会关闭到下一局，普攻和极闪照常可用。

| 键鼠 | 触屏 / 作用 |
| --- | --- |
| WASD / 方向键 | 拖动左侧移动 |
| J / 鼠标左键 | 普攻；极闪后反击；金环时瞬爆 |
| 空格 / Shift / 鼠标右键 | 闪身，可指定方向 |
| L | 释放本角色的大招，每局限一次 |
| Q / Tab | 切换锁定，也可点选敌人 |
| Esc / P，H，M，F | 暂停、隐藏界面、声音、全屏（设备支持时） |
| T | 训练场开关对练 |

## 模式

- [强袭](https://htmlpreview.github.io/?https://github.com/ottodeng/zero-tide/blob/main/index.html#start)：三阶段，没有倒计时。先击破双翼卫解除首领减伤，金色韧性条打满后趁破势追击，最后留在收缩的安全区内。
- [绝境](https://htmlpreview.github.io/?https://github.com/ottodeng/zero-tide/blob/main/index.html#hard)：90 秒，极闪窗口由 235 ms 缩到 153 ms。最后阶段有两道时锁，需要两次极闪接反击，不能用大招绕过。
- 训练场：不掉血，攒能速度翻倍。也遵守一次大招的限制，点「重置训练」重新试招。
- 实战演示：每名角色都有一套独立的 60 Hz 绝境操作记录。按战斗键、移动或点「接管」即可接着打。没有额外伤害或资源，演示与接管局不写入最佳纪录。

画面有闪光、震动和快速切镜，可在设置中开启「降低闪光」、关闭「镜头震动」或切换至「流畅」画质。切出页面时战斗自动暂停。

## 修改与构建

```sh
npm ci
npm test
npm run build
```

构建将代码、样式、着色器、天空贴图和运行时许可打包到根目录的 `index.html`。请编辑 `src/` 而非压缩后的页面。部署静态页只需要 `index.html`。重新生成天空是可选步骤，`sh art/render-sky.sh` 使用 C++17、Python 和 Pillow 做数学绘图。

| 入口 | 内容 |
| --- | --- |
| `src/rules.js`、`test/rules.test.js` | 角色、节奏、充能、独占大招、碰撞判定与测试 |
| `src/game.js`、`src/actions.js` | 战斗时钟、普攻与闪身取消、反击和专属大招 |
| `src/enemy.js`、`src/storm.js` | 三阶段、地面预警、弹幕与反向轨迹 |
| `src/actors.js`、`src/geom.js`、`src/rigs.js` | 程序化角色几何、关节、表情与动画 |
| `src/port.js`、`src/deck.js`、`src/render.js` | 星港、倒影与后处理 |
| `src/lens.js`、`src/spectacle.js`、`src/fx.js` | 镜头、残影和特效 |
| `src/ui.js`、`src/portraits.js`、`src/input.js`、`src/index.html`、`src/style.css` | 界面、头像及键鼠与触控输入 |
| `src/music.js` | 实时器乐及音效 |
| `src/replay.js` | 三套按键记录。修改战斗时序后应重新验证演示 |

## 许可

原创代码、程序化美术和内附截图使用 [MIT 许可](LICENSE)。运行时包含 [Three.js](licenses/three.txt)，构建工具为 [esbuild](licenses/esbuild.txt)。本仓库不包含宣传视频或工作室片尾。
