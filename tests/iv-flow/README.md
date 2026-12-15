# 面试站作答流程回归测试

本地复现并检查三种情况：空转写、转写报错、评分返回 `score: 0` 但缺 `fix`，以及同一题打字提交能出完整报告。
不需要真实的 Gemini key：`mock_gemini.js` 是一个假 AI，`start.sh` 把打包后的 worker 里的 Gemini 地址换成它。

需要：Node 18+、Python 3、Chrome、`npm i -g playwright`。

```bash
cd tests/iv-flow
node mock_gemini.js &                         # 假 AI，端口 9999
./run_all.sh ../../coach-worker /tmp/shots    # 起本地 worker（8787），建测试码，跑 repro.js，截图存到 /tmp/shots
cat /tmp/repro.out
```

每一步会打印：当前页面、`hist`/`runs`（前端记的历史和完成次数）、`srvRuns`/`srvHist`（服务器记的）、提示文字、输入框内容。
期望：A / A2 / B / B2 全部停在作答页，四个计数都是 0，回答还在输入框里；C 出完整报告，计数变成 1。
