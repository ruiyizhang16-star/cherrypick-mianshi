# 自动出片流水线

输入：一条你读完整集台词的竖屏视频（你的脸和声音，真人自拍或数字人生成都行）。
输出：带字幕、花字、角色标签、音效、配乐、推镜/抖动/定格、进度条、AI合成标注的 9:16 成片，外加 3:4 封面图。

## 用法
    ./setup.sh                                   # 新环境跑一次
    python3 lines.py episodes/ep01.json          # 打印要读的台词
    python3 render.py episodes/ep01.json face.mp4 -o out/ep01

可选：`--clips DIR` 用 DIR/03.mp4 之类的单独片段替换第 3 个镜头（heygen.py 生成的逐句片段就用这个方式接入，此时不需要 face.mp4）；`--noise -28` 嘈杂环境下调高静音阈值。

## 台词视频怎么录
- 按 lines.py 的顺序读，每句之间停 1.5 秒（流水线按停顿切句）。
- 所有角色都由你读：AI 外教、教授、我妈等会自动加机器人声、低沉声、电话声等变声和标签。
- 一镜到底即可，读错了停 2 秒重读整句，再告诉我删哪段（或者重录）。

## 剧本格式（episodes/*.json）
shot.type: face（你的口播）/ card（转场字卡）/ chat（聊天界面，可带画外音）
shot.voice: robot / deep / chipmunk / phone / echo
shot.fx: zoom(punch|push), shake, tint(ai|bw|warm|red), flash, speed, freeze(秒)
shot.pops: 花字 [{text, at, dur, color(red|white), sfx}]
shot.sfx: ding pop whoosh boing buzzer scratch badumtss fail tick typing dun sparkle
episode.bgm: lofi / bouncy / tense（代码合成，无版权问题）
音效和配乐都由 lib/synth.py 用代码生成，可替换成剪映/小红书曲库里的正版音乐。

## 手动切句（可选）
自动按停顿切句偶尔会错位（比如蝉镜 1.2 倍速时，句间停顿会被压短）。可以在剧本 json 里加
`"cuts": [[开始秒, 结束秒], ...]`，每句台词一组，数量要和有台词的镜头一致，渲染时就会直接用这些时间点。

## v2 剪辑风格（2026-12-14，第 6 集起）
- 剧本加 `"style": "v2"`：顶部标题条 `title_bar`、双语字幕（shot 里写 `cn`）、彩色角色名牌、`notes` 知识卡、`cta` 结尾引导条；花字移到画面中间，不挡标题。
- 多角色多来源：`"sources": {"me": [...], "clerk": [...], "ai": [...]}`，每个 shot 用 `"src"` 指定；命令行 `--src clerk=店员.mp4 --src ai=外教.mp4`。`"cuts": {"clerk": [[起,止],...]}` 可手动切。
- 修复：每段音频补齐到画面长度，结尾不再没声音、口型不再越来越错位。
- 例：`python3 render.py episodes/ep06_v2.json --src me=我.mp4 --src clerk=店员.mp4 --src ai=外教.mp4 --src cta=结尾.mp4 -o out/ep06`
