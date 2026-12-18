// ===== Presentation 陪练（口语站）=====
// /api/pres/prep   讲稿或 PPT 文字 → 分页口语版 + 难读词 + Q&A 预测 + 开场/结尾
// /api/pres/score  某一页讲完 → 打分 + 2 条建议 + 可能读不清的词
// /api/pres/qa     模拟 Q&A 回答 → 打分 + 建议 + 参考回答
// 讲稿不存数据库，只存在学员自己的浏览器里。所有接口都用逐行文本格式（中文比 JSON 模式稳）。
const presLines = (t) => { const o = {}; for (const l of String(t).split(/\r?\n/)) { const m = l.match(/^[\s*#-]*([A-Z]+\d*)\**\s*[:：]\s*(.*)$/); if (m && !(m[1] in o)) o[m[1]] = m[2].replace(/\*+$/, "").trim(); } return o; };
const presZh = (x, n) => s(x, n).replace(/\\u(?![0-9a-fA-F]{4})/g, "").replace(/[�•]+/g, "");
const PRES_TODO = "评分暂未完成，可重试。你的回答已保留。";

async function presAI(env, prompt, file, fmime) {
  if (file) return await gemParts(env, [{ inline_data: { mime_type: fmime, data: file } }, { text: prompt }], 0.3);
  return (await ai(env, [{ role: "user", content: prompt }], 0.3, IV_MODEL, true)).text;
}

async function handlePres(env, path, p, code, q) {
  if (path === "/api/pres/prep") {
    const title = s(p.title, 120).trim(), text = s(p.text, 14000).trim(), aud = s(p.aud, 80).trim() || "a university class (professor and classmates)";
    const mins = Math.max(1, Math.min(20, Math.round(+p.mins || 5)));
    const file = String(p.file || ""), fmime = String(p.fmime || "").toLowerCase();
    if (file.length > 7e6) return err("文件太大了（上限约 5MB），可以改成粘贴文字");
    const hasFile = file.length > 100 && /^(application\/pdf|image\/(jpeg|png|webp))$/.test(fmime);
    if (file.length > 100 && !hasFile) return err("只支持 PDF、图片或 PPTX（PPTX 会在你的手机上先读出文字），其他格式请复制文字粘贴");
    if (!hasFile && text.length < 80) return err("讲稿太短了：请粘贴至少几句话的讲稿或 PPT 文字，或上传 PDF / PPTX");
    const prompt =
`You coach a Chinese international student who must give an English presentation${title ? ` titled "${title}"` : ""}.
Audience: ${aud}. Target length: about ${mins} minutes.
${hasFile ? "Their slides or script are attached." : `Their script or slide text (slides may be marked "--- Slide n"):\n"""\n${text}\n"""`}

Tasks:
1. Split it into pages: one per slide if slides are marked, otherwise 3 to 10 logical sections. At most 12 pages.
2. For each page write the SPOKEN version: exactly what they should say out loud. Natural spoken English that a non-native speaker can say comfortably: short sentences (at most about 18 words), signposting ("First,", "Let me show you", "So what does this mean?"), plain words except key terms. Keep every fact and number. Never add facts that are not in the material.
3. For each page, up to 4 words or terms that Chinese speakers often mispronounce or mis-stress (key terms, long words, names). Give a simple stress hint in capitals (e.g. an-AL-y-sis) and the Chinese meaning.
4. For each page, one short Chinese line on what you changed and why.
5. Six questions a professor or classmates would likely ask in the Q&A after THIS talk, English | natural Simplified Chinese.
6. An OPENING (2-3 spoken sentences with a hook) and a CLOSING (2 sentences: one-line summary, then invite questions).
Write Chinese as normal Simplified Chinese characters. Reply in EXACTLY this line format, one item per line, nothing else (no JSON, no markdown):
TITLE: <short title>
P1: <spoken text of page 1, all on one line>
W1: <word> | <hint> | <中文>; <word> | <hint> | <中文>
N1: <中文>
P2: ...
W2: ...
N2: ...
(continue for every page)
QA1: <question> | <中文>
(QA1 to QA6)
OPEN: <opening>
CLOSE: <closing>`;
    const o = presLines(await presAI(env, prompt, hasFile ? file : "", fmime));
    const pages = [];
    for (let i = 1; i <= 12; i++) {
      const say = s(o["P" + i], 2400).trim();
      if (say.length < 20) continue;
      const words = String(o["W" + i] || "").split(/;|；/).map((x) => x.split("|").map((y) => y.trim())).filter((x) => x[0] && x[0] !== "-")
        .slice(0, 4).map(([w, tip, z]) => ({ w: s(w, 40), tip: s(tip, 40), zh: presZh(z, 30) }));
      pages.push({ say, words, note: presZh(o["N" + i], 160) });
    }
    const qa = [1, 2, 3, 4, 5, 6].map((i) => String(o["QA" + i] || "").split("|").map((y) => y.trim())).filter((x) => x[0] && x[0].length > 8).map(([en, z]) => ({ en: s(en, 300), zh: presZh(z, 200) }));
    const open = s(o.OPEN, 600).trim(), close = s(o.CLOSE, 600).trim();
    if (!pages.length || qa.length < 3 || !open || !close) return err("讲稿整理暂未完成，可重试。也可以只粘贴讲稿正文再试一次。", 502);
    await addTurn(env, code);
    return json({ deck: { title: s(o.TITLE, 120) || title || "My presentation", mins, aud, pages, qa, open, close }, left: q.left - 1 });
  }

  if (path === "/api/pres/score") {
    const say = s(p.say, 2400).trim(), answer = s(p.answer, 3000).trim(), secs = Math.max(1, Math.round(+p.secs || 0)), target = Math.max(10, Math.round(+p.target || 60));
    const words = answer.split(/\s+/).filter(Boolean).length;
    if (!say) return err("这一页没有讲稿");
    if (words < 4) return err("讲得太短了（不到 4 个英文单词），没法评分，这次不计次数。请重新录音或打字后再提交。");
    const missed = (Array.isArray(p.missed) ? p.missed : []).slice(0, 10).map((x) => s(x, 30)).join(", ");
    const r = await ai(env, [{ role: "user", content:
`You coach a Chinese international student rehearsing ONE page of an English class presentation.
The page script they planned to say: "${say}"
What they actually said (speech recognition, so ignore punctuation and small glitches): "${answer}"
They took ${secs} seconds; the target was about ${target} seconds.
${missed ? `Script words the recognizer did not hear (may be skipped, or mispronounced): ${missed}.` : ""}
Score the delivery 0-10 (integer): covered the key points of the script, clear and natural spoken English, sensible length. 0-3 mostly missing or hard to follow; 4-5 main idea but broken or incomplete; 6-7 clear with some gaps; 8-10 clear, complete, natural.
Write GOOD and TIPs in normal Simplified Chinese. Keep English examples in English.
Reply in EXACTLY this line format, nothing else:
SCORE: <0-10>
GOOD: <one short sentence on what worked>
TIP1: <the most useful concrete fix for the next run, with a short English example if helpful>
TIP2: <a second concrete fix>
PRON: <up to 3 words from the list above that are most likely mispronounced> | <stress hint>; ... (or -)
LINE: <one better English sentence for the weakest part of what they said>` }], 0.2, IV_MODEL, true);
    const o = presLines(r.text);
    if (!/\d/.test(o.SCORE || "") || !o.TIP1) return err(PRES_TODO, 502);
    const pron = String(o.PRON || "").split(/;|；/).map((x) => x.split("|").map((y) => y.trim())).filter((x) => x[0] && x[0] !== "-").slice(0, 3).map(([w, tip]) => ({ w: s(w, 40), tip: s(tip, 40) }));
    await addTurn(env, code);
    return json({ score: Math.max(0, Math.min(10, parseInt(o.SCORE.match(/\d+/)[0]))), good: presZh(o.GOOD, 200), tips: [presZh(o.TIP1, 260), presZh(o.TIP2, 260)].filter(Boolean), pron, line: s(o.LINE, 400), left: q.left - 1 });
  }

  if (path === "/api/pres/qa") {
    const topic = s(p.topic, 1500).trim(), question = s(p.question, 300).trim(), answer = s(p.answer, 3000).trim();
    const words = answer.split(/\s+/).filter(Boolean).length;
    if (!question) return err("没有问题");
    if (words < 4) return err("回答太短了（不到 4 个英文单词），没法评分，这次不计次数。请重新录音或打字后再提交。");
    const r = await ai(env, [{ role: "user", content:
`You are a friendly professor coaching a Chinese international student through the Q&A after their English class presentation.
What the talk was about: "${topic}"
Question asked: "${question}"
Their spoken answer (speech recognition, ignore small glitches): "${answer}"
Score the Q&A answer 0-10 (integer): answers the actual question, gives a reason or example, clear and polite spoken English, reasonable length (20-60 seconds).
If they did not know, a good answer admits it politely and offers what they do know or how they would find out.
Write GOOD and TIP in normal Simplified Chinese. BETTER is in English: a natural 2-4 sentence spoken answer using only what they said and what the talk covers; write (add: ...) where a fact is missing. Never invent data.
Reply in EXACTLY this line format, nothing else:
SCORE: <0-10>
GOOD: <one short sentence>
TIP: <the most useful concrete fix>
BETTER: <better spoken answer, one line>` }], 0.2, IV_MODEL, true);
    const o = presLines(r.text);
    if (!/\d/.test(o.SCORE || "") || !o.TIP || !o.BETTER) return err(PRES_TODO, 502);
    await addTurn(env, code);
    return json({ score: Math.max(0, Math.min(10, parseInt(o.SCORE.match(/\d+/)[0]))), good: presZh(o.GOOD, 200), tip: presZh(o.TIP, 260), better: s(o.BETTER, 800), left: q.left - 1 });
  }
  return err("not found", 404);
}
