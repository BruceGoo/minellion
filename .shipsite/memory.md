# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
- 2026-12-11 · Minellion 答案数据的来源与更新方式：站长每天自己玩一局 Daily（7 题约 3 分钟）记下每题答案，并与 Reddit 的 r/Krillion、当日 YouTube 视频对照；不搬别人的题库，不爬游戏代码；页面标注「非官方粉丝站，与 Mojang / Microsoft 无关」。 — owner's words: "**答案怎么拿**：每天自己玩一次 Daily，7 题 3 分钟，记下每题答案；再去 Reddit 的 r/Krillion 和当日 YouTube 视频里对照。不要搬别人的题库，也不要爬它的游戏代码——页面标「非官方粉丝站，与 Mojang / Microsoft 无关」。" — why: 站长对答案数据管道的明确要求，之后每天更新答案的运行都要照此办理：答案可靠、站点独立，不侵权、不抓取游戏代码。 (from dijiang:turn_fa9d052694794d94ba76)

## Never do
_(none yet)_

## Product decisions
- 2026-12-11 · Minellion 游戏真实存在：是「Minecraft 版的 Krillion」，每天 7 道开放题、每题 25 秒、打字作答（方块、生物、生物群系、工具）；Daily 按 UTC 日期全站同一套，Unlimited 可重复再给 7 题。官网自述没有当日答案存档。美国 Google 首页共 7 条结果：minellion.org、minellion.io、Reddit、wordleverse.net、beebom.com、craftm — why: 站长在 2026-12-11 提供了竞品调研，补上了此前调研缺失的「游戏是否存在」这一决定性事实；答案数据由站长每天自己玩一次 Daily 记录并与社区对照，不搬别人题库、不爬游戏代码。 (from dijiang:turn_fa9d052694794d94ba76)
- 2026-12-11 · Minellion 每日答案查询站的三块核心功能：① 首页放当天 7 道题的答案，默认折叠、点开才看；② 按日期的历史答案存档（每天 7 题及答案，长期积累可被搜索）；③ 每题标注稀有度档位，六档为 One in a Minellion=30、Mythic=20~25、Legendary=16~19、Rare=12~15、Uncommon=8~11、Basic=5~7 块，照官方首页规则。明确不做：自己开发题库、计时器、多人房间。 — why: Owner's own definition of the site's scope and differentiation: none of the top 7 competitors has an answers page (official homepage states no daily answer archive), the archive is the edge over the two month-old competitor sites, and the rarity ladder comes f (from dijiang:turn_4a325bc866f848669b90)

## Open issues
- 2026-12-12 · The events record needs a D1 database bound as DB; the owner's Cloudflare account is at its D1 limit, so none could be created for this site and events still live in the R2 bucket (events/ objects). — why: `wrangler d1 create` answered "You have reached the maximum number of D1 databases for your account" on 2026-12-12; a database has to be freed by the owner before one can be made for this site. (from run_044b83bb-08d)
- 2026-12-11 · "no unlimited claims" (all routes) survived two rounds of relabelling the /unlimited/ and /infinite/ link texts: after that no visible word "unlimited/infinite" is left on the other pages, only the link URL /unlimited/ i — why: Blocked 5 QA rounds; relabelling changed nothing, and renaming the routes would break the owner's page list. (from run_abfed441-d65)
- 2026-12-11 · QA keeps finding: route-1:no unlimited claims — why: it blocked 4 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 4×] (from run_b7c93022-32c-infra-qa)
- 2026-12-11 · "no unlimited claims" (14 routes) is most plausibly triggered by chrome text shared by every route: the footer links that said "About the game's Unlimited mode" / "About the game's Infinite mode". Fixed by keeping the li — why: It blocked 3 QA rounds; those labels were the only "unlimited/infinite" wording on all 14 routes. If it comes back, ask QA for the exact words judged before touching the /unlimited/ page or pricing copy. (from run_b7c93022-32c)
- 2026-12-11 · "no unlimited claims" (14 routes) has no runnable QA script on the repair runner; relabelling the footer links (/unlimited/, /infinite/) and pricing's "no stated monthly usage cap" did not prove the cause. — why: It blocked 3 QA rounds; the only unlimited/infinite wording on every route is the footer links to the game's modes. If QA finds it again, ask for the finding's detail (the words and page text it judged) before changing copy. (from run_3bced517-429)
- 2026-12-11 · shipsite_events still cannot live in D1: the owner's Cloudflare account is at its D1 database limit (third run hitting it), so events stay in the R2 bucket under events/ and Shipsite cannot read them. Unblocked when the  — why: wrangler d1 create answered "maximum number of D1 databases" again on the events repair; no database in the list belongs to this site, and another site's is never deleted. (from run_3841ab50-3b0)
- 2026-12-11 · QA's post-launch check looks for contact messages in the D1 table shipsite_contact_messages, but this account is at its D1 limit, so the Worker stores them in the R2 bucket under contact/ (verified readable); QA's check  — why: wrangler d1 create answered "maximum number of D1 databases" again on the repair run; the form answers {"sent":true} and the object was read back. (from run_3096b557-b8e)
- 2026-12-11 · The account is at its D1 limit, so shipsite_events (like contact messages) is stored in the R2 CONTACT_STORE under events/ until a D1 slot frees; then bind DB in wrangler.toml and apply migrations/0002. — why: wrangler d1 create answered "maximum number of D1 databases" again on this run; the route answers 200 through the bucket. (from run_fc3bb97f-512)
- 2026-12-11 · The owner's Cloudflare account is at its D1 database limit, so the Worker stores contact messages in the R2 CONTACT_STORE bucket instead; when a D1 slot frees, bind minellion-preview / minellion-production in wrangler.to — why: wrangler d1 create answered "maximum number of D1 databases" and KV answered an authentication error, so the R2 fallback keeps /api/_site/contact answering 200 rather than 503. (from run_ae40529b-da8)
- 2026-12-11 · The owner's Cloudflare account is at its free D1 limit (10 databases) and the token cannot create KV, so the Worker has no DB binding; contact messages are stored as objects in the R2 bucket CONTACT_STORE (minellion-prev — why: QA's contact check needs a stored message; without any store the form answered 503 store_unavailable. R2 works within the free tier and needs nothing from the owner. (from run_ae40529b-da8)
- 2026-12-11 · 首页首屏渲染本轮没跑成：站长的 Cloudflare 浏览器当日额度用尽。设计文档与首页草稿已通过 check_design，但首屏没有截图验证。 — why: 下一次运行要先用 render_draft 看一眼首屏（三态：ready、revealed、not-out），再交给构建；本轮只能做源码自查。 (from run_5c94b62e-755-design)

## Lessons
- 2026-12-12 · The code admission's jsx_unclosed check on HomePage.tsx is tripped by a standalone conditional JSX block (`{x ? (<Comp … />) : null}`) after the FAQ, not by unclosed tags; render the closing section through the section l — why: Two build checks failed on "main has no matching </main>" while tsc was clean and the file was well-formed; folding the closing section into the mapped sections list cleared it and the check passed. (from run_d73f64b2-3d8)
- 2026-12-11 · 机器契约要写成多行、逐键换行的 JSON，不要挤成一行超长 JSON；上一轮因括号多一个导致整份契约读不出来。 — why: 单行超长契约一旦出错很难定位，校验器直接报「缺全部键」，白花一次检查。 (from run_5c94b62e-755-design)
