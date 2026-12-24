# Research — 技術與知識的深度拆解

一個人的技術研究筆記：把論文、技術部落格、工具逐檔讀過、查證過，整理成讀得下去的繁體中文解說頁——不抄行銷話術，附上反面數據。

**線上閱讀：<https://tzchia.github.io/research/>**

## 奇想實驗室 · Curiosity Lab

- [奇想實驗室首頁](https://tzchia.github.io/research/curiosity/)：把奇想變成可操作、可檢驗的互動模型。
- [地球自轉與月球潮汐](https://tzchia.github.io/research/curiosity/physics/earth-moon-tides/)：切換地球停轉、正常自轉與同步情境，觀察月球軌道的變化方向。
- [實驗方法、科學假設及目錄](curiosity/README.md)

## 目錄

頁面分三種類型，讀法不同：

- **書**：跟著原書一章一章讀的伴讀頁。
- **主題**：從一個問題出發的頁面：多篇來源對讀的綜整，以及上方的奇想實驗室。
- **單篇**：一篇論文或文章讀透的速覽頁。

### 書

| 分類 | 頁面 | 一句話 |
|---|---|---|
| Book · Hofstadter 1979 | [GEB 伴讀：哥德爾、艾雪、巴哈（Part I：導論～第三章）](https://tzchia.github.io/research/geb/) | 英文導讀＋按需繁中；171 個雙關逐一拆解、15 個互動圖解（MU 謎題、pq 系統、無限上升卡農、圖形與背景），每段對應原書頁碼 |

### 主題

| 分類 | 頁面 | 一句話 |
|---|---|---|
| Robotics · 專案圖解 · Papers × 4 | [FlexiTac 圖解：開源的低成本觸覺感測器，從一張薄膜到機器人學習](https://tzchia.github.io/research/flexitac/) | 十九段可逐步播放的動畫：觸覺點分壓、行列掃描與讀取板、成本、FlexiTac-Gen 設計工具、除錯與社群，以及 3D-ViTac、Touch in the Wild、VT-Refine 三篇論文；論文、文件與程式碼不一致處逐項並列 |
| Robotics · 概念圖解 | [機器人模型圖解：policy、ACT、diffusion、flow matching、VLA](https://tzchia.github.io/research/robot-models/) | 九段可逐步播放的動畫：model vs policy、回歸取平均的坑、ACT、diffusion、flow matching（附公式與利弊）、動作 token、VLA、world model、強化學習的 Q，最後一張總表 |
| Robotics · Papers × 20 | [從人類示範到上機：20 篇論文對讀](https://tzchia.github.io/research/human-demo-to-deploy/) | 人類影片、模擬評估、免遙操作蒐集、部署後改進、顆粒食材五個問題對讀；6 個可操作動畫（單眼深度、畫面一致性、相關係數與排名、IK 可行性、誤差滾雪球、模擬加實機共同訓練），每個數字附原文行號，附九條查證筆記 |
| Robotics · Papers × 8 | [讓機器看懂「煮到哪了」](https://tzchia.github.io/research/state-detection/) | 食材狀態偵測選型指南：CLIP 相似度 vs VLM 問答 vs 自訓 TCN，附三階段行動方案 |
| Video · Papers × 3 | [機器怎麼看懂「做事」的影片？](https://tzchia.github.io/research/procedural-video/) | 程序性影片理解三篇對讀：方法、資料集、survey 同軸比較 |
| AI Infra · 術語圖解 | [Cache Miss 才是帳單：50 倍價差世界的成本工程](https://tzchia.github.io/research/cache-economics/) | KV cache、hit/miss rate、MLA/DSA/CSA/HCA 逐一圖解：hit rate 90%→99% 帳單差 4 倍，prefix 穩定性是工程師自己的功課 |

### 單篇

| 分類 | 頁面 | 一句話 |
|---|---|---|
| Robotics · Paper | [Ego2Contact：從第一人稱影片「猜」出觸覺](https://tzchia.github.io/research/ego2contact/) | arXiv 2026：人手影片＋觸覺手套訓練觸覺預測器（DINOv2 場景＋WiLoR 手部、交叉注意力、條件流匹配），以 21×21、16 區共用格子對應手套與機器人手。模擬 RL 44.4% → 48.5%、真機後訓練 27.5% → 45.0%；本站重算 Clopper–Pearson／Fisher／分層檢定與檢定力，並指出「12 區」計數、部署時仍讀手套等限制。九段互動動畫。 |
| Robotics · Paper | [ExTra：「只靠相機」教 VLA 用力](https://tzchia.github.io/research/extra-vla/) | arXiv 2026（Camera is All You Need）：柔順手臂上「指令 − 到達」的偏移記著接觸力；VLA 只學到達位置，小殘差讀估計外力矩補回偏移，不讀專用力感測器。iiwa 四任務 π0.5 40% → 85%；本站重算 Fisher／CMH／Holm，22 個單一任務比較 7 個未校正顯著、校正後剩 2 個；正文 H = 50 與附錄 20 步不一致的核對。九段互動動畫。 |
| Robotics · Paper | [SensorPerch：讓機器人把感測器「放」到需要的地方](https://tzchia.github.io/research/sensorperch/) | RA-L 2026：機器人自己裝卸的無線感測器平台（真空吸盤＋磁吸、兩軸雲台），重建場景後三輪抽樣（共 200 個候選）、以 VLM 或 DINOv2 最大 cos 打分選位置。8 個任務各 20 次，和人工最佳位置沒有顯著差異；本站重算 Fisher 檢定，指出圖 6 四處星號不一致與 n = 20 的檢定力限制。九段互動動畫。 |
| Robotics · Paper | [GRITS：會怕灑的 diffusion policy](https://tzchia.github.io/research/grits/) | ICRA 2026：模擬訓練的灑出預測器在去雜訊後段以梯度引導舀食物軌跡，policy 不重訓；10 種未見食物成功 82%、灑出 4%（DP 48%／45%），舀空 10→14%；7 段互動動畫＋Algorithm 1 逐行解說；查證論文內 8% vs 17% 矛盾 |
| Robotics · Survey | [機器人怎麼「知道」自己在做什麼？本體論與可靠的自主機器人](https://tzchia.github.io/research/ontology-robot-autonomy/) | Aguado 等（Front. Robot. AI 2024）系統性綜述：20 個用本體論支援自主機器人的框架，依八種能力比較（推理 20/20、學習 3/20）；本站補上本體論入門、應變模式比較、CORA／SUMO 定義料理感知 benchmark 的示範與查證筆記 |
| Paleobiology · Article | [動物是怎麼出現的？從微生物席到寒武紀大爆發](https://tzchia.github.io/research/animal-origins/) | Smithsonian NMNH〈Early Life on Earth – Animal Origins〉中文解說（改寫非翻譯）：疊層石、大氧化事件、真核細胞、海綿、埃迪卡拉生物群、寒武紀大爆發與伯吉斯頁岩圖鑑；原文逐條查證（4 處錯誤、1 處高估、2 處過時），8 張自繪圖＋26 張 CC0／CC 化石照 |
| Evolution · Review | [光合作用從哪裡來？從「細胞拿到什麼好處」倒推回去](https://tzchia.github.io/research/photosynthesis-origin/) | Martin × Bryant × Beatty（FEMS Microbiol Rev 2018）：光合作用的第一個好處是多一種電子來源（H₂ → H₂S → H₂O）；鋅原紫質起步、深海熱液微光、RC1 先、H₂S 先、RC1 複製出 RC2；GOE 前以光合硫營養為主；兩型 RC 源自原藍綠菌再水平轉移給其他門（輸出假說）。2017 年後：同譜系複製獲支持、藍綠菌外銷被修正 |
| Robotics · Paper | [AW-0：讓世界動作模型邊想像未來、邊寫程式](https://tzchia.github.io/research/agentic-wam/) | UC Berkeley × NVIDIA：code、未來影片、動作三流在 MoT 裡聯合去噪，程式預設不執行、只當計畫條件；Gemini＋Claude Code 標註 2,913 h 影片並提煉 50 個技能。真機 8 任務 71.1 vs 46.0、拿掉 code 專家剩 32.9、改文字子目標 63.6；負結果：RoboTwin 隨機化 20.6 輸 π0.5 的 27.7，混合執行在乾淨場景 35/50 任務變差 |
| Robotics · MIT Essay | [Robot-Use Agents：LLM 把機器人當工具用，新的是擴散速度](https://tzchia.github.io/research/robot-use-agents/) | Isola：Claude 當木偶師、機器人只需暴露 API；本站校準：只在 10 Hz 以上那層（83 Hz vs 0.3 Hz）、入碗 5→40→95% 但拼圖卡 10%、12 腳註逐條查證 |
| Robotics · Paper | [生成一百個世界，別讓 VLA 在單一場景過擬合](https://tzchia.github.io/research/sim2real-gen3d/) | Horizon Robotics：EmbodiedGen 文字生成 100 個互動 3D 世界＋PPOFlow 平行微調 π0，模擬 9.7→79.8%、真機 21.7→75.0%；場景 1→50 換 OOD +24.7pp；負結果：手工 3 景 96.7%、換生成場景剩 36.0% |
| Robotics · Paper | [LaST-R1：先在潛空間想一想，再出手](https://tzchia.github.io/research/last-r1/) | 北大 × 港中文：DINOv3 錨定的連續 latent 推理＋LAPO 高斯替身算 PPO ratio，「想多久」也交給 RL；LIBERO 每任務 1 條示範 warm-up 99.9%、真機 52.5→93.75%；RL 後推理多塌到 2–4 token；負結果：早退點全開反而掉分 |
| Computer Vision · Paper | [ActiveSAM：先點名、再切圖——SAM 3 的免訓練加速](https://tzchia.github.io/research/activesam/) | MBZUAI VILA Lab：凍結 SAM 3 的 presence head 從解碼後過濾器改當解碼前路由器，只解碼入選類別；8 基準平均 mIoU 65.3 vs SegEarth-OV3 63.9、大詞彙最高快 5.5×；負結果：剪枝精度貢獻 0.0、V≤40 自動旁路、加速為零 |
| Engineering · Blog | [AI 時代怎麼面試工程師？Coinbase 重建一年實錄](https://tzchia.github.io/research/coinbase-ai-interviews/) | AI 產碼 5.7%→50%+、兩輪面試 84% 相關的冗餘；重建成三訊號＋不加輪鐵律＋題目半衰期季度汰換，附查證：數字全自報 |
| Robotics · CVPR 2026 | [RC-NF：給 VLA 請一個 100 ms 反應的「監工」](https://tzchia.github.io/research/rc-nf/) | 復旦：只用成功示範訓練的即時異常偵測，平均 AUC 0.931 vs GPT-5 0.850；空間錯位 VLM 近乎亂猜、RC-NF 0.968；86.7 ms 接管 π0 rollback/replan |
| Multi-Agent RL · ICML 2026 | [CooT：把「隊友」當成 in-context 的題目來解](https://tzchia.github.io/research/coot/) | NTU 孫紹華實驗室：適應陌生隊友 = in-context learning，測試時零參數更新；Overall BR-prox 0.57 vs 0.44，真人實驗 50% 選它當最愛 |
| Robotics · Blog | [機器人部署資料到底值多少錢？](https://tzchia.github.io/research/robot-deployment-data/) | Chris Paxton 部署飛輪懷疑論：高成功率靠限縮問題，限縮掉的正是資料的新穎性 |
| Robotics · Tech Blog × 2 | [KinetIQ 兩篇導讀](https://tzchia.github.io/research/kinetiq/) | Humanoid 的 System 0–3 分層架構＋生產級 VLA 真機 RL（78→99%，3–5 天機器時間） |
| Robotics · Benchmark | [Claude 玩機器人](https://tzchia.github.io/research/claude-robotics/) | Anthropic 紅隊 Embody：12 模型 × 5 身體 × 4 介面，「怎麼接」和模型是誰一樣重要 |
| Robotics · Paper | [LC-IL：用「語言批評」直接當 loss](https://tzchia.github.io/research/lc-il/) | 別把回饋壓成一個分數——三段式語言標籤蒸餾成可微分評論員 |
| Robotics · Paper | [ASPIRE：會自己寫程式、越修越強的機器人系統](https://tzchia.github.io/research/aspire/) | NVIDIA GEAR：coding agent 寫機器人程式、從多模態 trace 除錯、修好存成技能庫 |
| AI Agent · Tooling | [Ponytail 詳解](https://tzchia.github.io/research/ponytail-illustrated.html) ·（[簡報版](https://tzchia.github.io/research/ponytail-deck.html)） | 讓 coding agent 像最懶的資深工程師那樣思考：六階梯、兩條紅線、誠實實測 |

## 每類頁面的固定配方

共通：純靜態 HTML，無框架；查證優先，數字與說法對回原文。

### 書（伴讀）

- **導讀為主、中文隨叫隨到**：預設讀英文導讀，每段可按「求救」展開繁中，也能整頁切雙語／中文。
- **對應頁碼**：每段標原書（或 PDF）頁碼，方便對照原書閱讀。
- **雙關與文字遊戲逐一拆解**，卡關點、自我測驗、術語表。
- **不轉載原文**：內容是自己寫的摘要與解說；有版權的圖只標頁碼並連到介紹頁，公有領域的圖才放進頁面，改用自製互動圖解幫助理解。
- 頁內自帶閱讀導覽（進度條＋章節 TOC＋scrollspy）。

### 主題（問題發想）

- **從問題出發**：先寫清楚要回答的問題，再把多篇來源放在一起對讀，或做成可操作、可檢驗的互動模型（奇想實驗室另有[方法與假設說明](curiosity/README.md)）。
- **結論先行**：選型比較、方案取捨、行動建議；正反結果並列。
- 原圖全收、閱讀導覽同「單篇」。

### 單篇（論文與文章）

- **繁中速覽**：30 秒關鍵數字卡 → 逐節解析 → 「重點筆記」讀後觀點（標明是本站觀點、不是原文）。
- **原圖全收**：直接取自論文 LaTeX source / 原文附圖，標明出處與版權歸屬。
- **查證優先**：所有數字對回原文；正結果與負結果一起放。
- 閱讀導覽由 `assets/readnav.js` 在瀏覽器端自動生成。

---

作者 [tzchia](https://github.com/tzchia)
